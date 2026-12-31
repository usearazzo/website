---
title: 'Running Arazzo Workflows: @usearazzo/runner'
description: 'How @usearazzo/runner runs an Arazzo workflow: execute options, input defaults and validation, the result, control flow, sub-workflows, and cancellation.'
permalink: /docs/runner/workflows/
nav_title: Running workflows
order: 2
date: 2026-10-25
last_modified_at: 2026-12-31
package:
  name: '@usearazzo/runner'
  npm: https://www.npmjs.com/package/@usearazzo/runner
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/runner
answer:
  query: "How does @usearazzo/runner run an Arazzo workflow?"
  text: "`execute` runs a workflow's steps in order, evaluates each step's success criteria, and follows its `goto`, `retry`, and `end` actions; it also runs `dependsOn` workflows, sub-workflows, and workflows in other Arazzo documents. Inputs can be checked against the workflow's `inputs` schema, and a run can be cancelled with an AbortSignal. The result's `status` is `completed`, `ended`, `failed`, or `transferred`."
  related:
    - /docs/runner/
    - /docs/runner/errors/
    - /docs/runner/observability/
toc:
- id: workflow-executor
  title: WorkflowExecutor
  children:
  - id: workflow-executor-options
    title: Constructor options
  - id: execute-options
    title: Execute options
  - id: input-defaults
    title: Input defaults
  - id: input-validation
    title: Input validation
  - id: result
    title: The result
- id: step-executor
  title: StepExecutor
  children:
  - id: request-body
    title: Request body payloads
- id: control-flow
  title: Control flow
  children:
  - id: retry
    title: Retries
  - id: transfer
    title: Transfer to another workflow
  - id: action-parameters
    title: Action parameters
  - id: settled-status
    title: settledStatus
  - id: budgets
    title: Budgets
- id: composing
  title: Composing workflows
  children:
  - id: sub-workflows
    title: Sub-workflow steps
  - id: depends-on
    title: dependsOn
  - id: cross-document
    title: Other Arazzo documents
- id: inheritance
  title: What steps inherit
- id: cancellation
  title: Cancellation
---

[`runner.execute`](/docs/runner/#arazzo-runner) is [`WorkflowExecutor.execute`](#workflow-executor), so everything on this page applies to it. The examples call it on a runner from `ArazzoRunner.load`. Where one says `executor.execute`, read it as the same call on a `WorkflowExecutor` you built from the [four building blocks](/docs/runner/#architecture). Start with [Execute options](#execute-options) and [The result](#result). The rest matters once a workflow retries, calls other workflows, depends on them, or has to stop early.

## WorkflowExecutor {#workflow-executor}

```ts
new WorkflowExecutor(options: WorkflowExecutorOptions)
executor.execute(workflowId: string, options?: WorkflowExecuteOptions): Promise<WorkflowExecutionResult>
```

Runs a whole workflow. You give it the entry document, the registry, and a step executor once. Then you call `execute` once per run, with a `workflowId` and its inputs.

All run state is local to one `execute` call, so concurrent runs on one executor do not interfere. The result is read-only.

### Constructor options {#workflow-executor-options}

| Option | Default | Meaning |
|---|---|---|
| `document` | required | The entry Arazzo document. |
| `registry` | required | The `DocumentRegistry` the document came from. |
| `stepExecutor` | required | The `StepExecutor` every step goes to. |
| `maxSteps` | `1000` | The most step attempts one run may make. See [Budgets](#budgets). |
| `maxWorkflowDepth` | `32` | How deeply workflows may nest, counting the one you called. |
| `sleep` | a real timer | `(ms, signal) => Promise<void>`, awaited between retry attempts. Pass a no-op in tests. |
| `now` | `performance.now` | The clock behind every `durationMs` and event `timestamp`. |
| `observer` | none | Receives the workflow events. See [Observing a run](/docs/runner/observability/#observability). |
| `inputsValidator` | none | A `SchemaValidator` that checks the inputs of every workflow the run enters against its `inputs` schema. Without one, inputs are not validated. See [Input validation](#input-validation). |
| `workflowNormalizer` | a new `ArazzoWorkflowNormalizer` | Dereferences a workflow before it runs. Pass one built with `resolve` options when external references need them. See [Document retrieval](/docs/runner/#document-retrieval). |

### Execute options {#execute-options}

| Option | Meaning |
|---|---|
| `inputs` | The workflow's inputs, read through `$inputs`. An input left out takes its `default`. See [Input defaults](#input-defaults). |
| `validateInputs` | Validate the inputs of every workflow the run enters, with the `inputsValidator`. Defaults to `true`; changes nothing without a validator. See [Input validation](#input-validation). |
| `executeOptions` | Options for the APIs the workflow calls, keyed by source description name. See [Options per API](/docs/runner/connecting-to-apis/#source-options). |
| `dependencyInputs` | Inputs for the workflows run to satisfy `dependsOn`, keyed by the entry as written. See [dependsOn](#depends-on). |
| `runDependencies` | Run the `dependsOn` workflows first. Defaults to `true`. |
| `signal` | An `AbortSignal` that cancels the run. See [Cancellation](#cancellation). |

### Input defaults {#input-defaults}

An input that is not given takes the `default` its name has in the workflow's `inputs` schema:

```yaml
- workflowId: findPets
  inputs:
    type: object
    properties:
      status: { type: string, default: available }
      limit: { type: integer, default: 10 }
```

```js
const result = await runner.execute('findPets', { inputs: { limit: 25 } });
// the workflow reads $inputs.status as 'available' and $inputs.limit as 25

result.inputDefaults; // { status: 'available' }
```

The same holds for every workflow a run enters: a `dependsOn` prerequisite, a step that calls a workflow, a `goto` transfer target and a retry reference.

**When a default applies.** When the input has no value at the moment the workflow starts:

| How the workflow was entered | The input has… | Default applies |
|---|---|---|
| `execute()` | not been passed, or been passed as `undefined` | yes |
| A step or an action | not been mapped | yes |
| A step or an action | been mapped, and the expression resolves to nothing | yes |
| `dependsOn` | no `dependencyInputs` entry | yes |
| Any | a value, including `false`, `0` and `""` | no |
| Any | `null`, passed or mapped | no |

So a step that passes its own optional input on (`value: $inputs.status`) keeps the called workflow's default when the caller left that input out. To run a called workflow with no value on purpose, map `null`.

**Where a default is found.**

- **Under `properties`,** for the input of that name, through `allOf` and behind references.
- **Precedence.** The schema's own `default` wins over the ones its `allOf` members declare, and an earlier member wins over a later one.
- **Objects.** An object that was given gets the defaults of its own missing members. One that was not given is not created to hold them. An object `default` is used as written.
- **Not applied.** A `default` under `oneOf`, `anyOf`, `if`, `then`, `else` or `not`: which branch holds depends on the value. A `default` on the `inputs` schema itself is not applied either; declare defaults on the individual inputs.

**What a run reports.** `inputDefaults` on a workflow result holds the inputs that came from a default, in the shape of the inputs (`{ paging: { offset: 0 } }` for a default filled into an object that was given). It is present only when a default was filled in, and each nested result carries its own. The inputs a workflow was given are not reported: they are yours, and may hold credentials.

A misspelled expression, such as `$inputs.staus`, resolves to nothing, so the called workflow runs on its default. Nothing in the run flags it.

### Input validation {#input-validation}

Given an `inputsValidator`, the runner checks the inputs of every workflow it enters against that workflow's `inputs` schema, defaults included. That covers the workflow you run, a step that calls a workflow, a `dependsOn` prerequisite, a `goto` transfer target and a retry reference. The check comes before the entered workflow's prerequisites and steps, so failing inputs send none of its requests. A workflow entered from a step is checked when the run reaches that step, after the requests of the steps before it. A workflow without an `inputs` schema is not checked. With no validator, nothing is.

The runner brings no JSON Schema validator of its own. `@usearazzo/runner/schema-validation/hyperjump` provides one, built on two libraries the application installs itself (both optional peer dependencies of the runner):

```sh
npm install @hyperjump/json-schema @hyperjump/json-schema-errors
```

```js
import * as hyperjump from '@hyperjump/json-schema/draft-2020-12';
import * as hyperjumpErrors from '@hyperjump/json-schema-errors';
import { ArazzoRunner } from '@usearazzo/runner';
import { HyperjumpSchemaValidator } from '@usearazzo/runner/schema-validation/hyperjump';

const runner = await ArazzoRunner.load(uri, {
  inputsValidator: new HyperjumpSchemaValidator(hyperjump, hyperjumpErrors),
});
```

Both libraries are ES modules. A CommonJS module loads them with `await import(...)`.

The validator works on every supported Node.js version. Saying that a value has the wrong type needs Node.js 22 or newer. On an older version, inputs with a wrong type are still rejected, with a general message in place of the reasons.

**Inputs that fail.** The run throws `InvalidInputsError` before the workflow's first request. `workflowId` names the workflow whose inputs failed, which may be one the run entered, and `violations` lists every way they fail:

```yaml
- workflowId: findPets
  inputs:
    type: object
    properties:
      limit: { type: integer }
```

```js
import { InvalidInputsError } from '@usearazzo/runner';

try {
  await runner.execute('findPets', { inputs: { limit: 'many' } });
} catch (error) {
  if (error instanceof InvalidInputsError) {
    error.workflowId; // 'findPets'
    error.violations;
    // [{ instanceLocation: '/limit', schemaLocations: ['#/properties/limit/type'], message: 'Expected an integer' }]
    error.message; // 'the inputs of workflow "findPets" fail its "inputs" schema: "/limit": Expected an integer'
  }
  throw error;
}
```

| Field | Meaning |
|---|---|
| `instanceLocation` | Where in the inputs, as a JSON Pointer: `''` for the inputs themselves, `/paging/limit` for a member. |
| `schemaLocations` | The keywords or schemas the value fails there, relative to the schema that was validated against, such as `#/properties/limit/type`. |
| `message` | What the schema asks for. |
| `alternatives` | For a failed `anyOf` or `oneOf`: why each alternative fails, when the validator says. |

Neither a message nor the error's own message includes the input value, which may be a credential.

**A schema the validator cannot use.** An `inputs` schema that is not a valid schema, or holds a reference the validator cannot resolve, throws `ExecutionError` with `reason` `ExecutionError.InvalidInputsSchema` (`invalid-inputs-schema`), the validator's `InvalidSchemaError` on `cause`. Any other failure of the validator is rethrown as it is: that is the validator failing, not the schema.

**Turning it off for one run.** Pass `validateInputs: false` to `execute`. It defaults to `true`. Use it to run a document whose `inputs` schema cannot be used, or to send inputs you know are wrong and test the API's own validation. Defaults are filled in either way.

```js
await runner.execute('findPets', { inputs: { limit: 'many' }, validateInputs: false });
```

**What the validator is shown.** A JSON Schema describes JSON, and inputs may hold more than that. The validator is shown the JSON form of the inputs: what `JSON.stringify` writes, so a `Date` is its ISO string and an input that resolves to nothing is left out. There are two exceptions:

- Binary data (a `Blob`, a `File`, an `ArrayBuffer` or a view of one, a `Buffer`) is shown as the string `[binary]`, without being read.
- A `bigint` is shown as a number.

The workflow itself runs with the inputs as you gave them. For a binary input only `type` is meaningful: a string keyword such as `pattern` or `minLength` is checked against the placeholder.

**`format`.** The bundled validator follows how the application set up the library. By default `format` is not enforced, as JSON Schema 2020-12 has it: `format` is an annotation.

**Your own validator.** Implement `SchemaValidator`. `validate` gets the schema as a plain, dereferenced value (an object, or `true` or `false`), the JSON form of the inputs, and the dialect to read the schema under when it declares no `$schema`. It resolves with the violations, none when the value passes, and throws `InvalidSchemaError` for a schema it cannot use:

```ts
import {
  InvalidSchemaError,
  SchemaDialect,
  type SchemaValidationOptions,
  type SchemaValidator,
  type SchemaViolation,
} from '@usearazzo/runner';

class MySchemaValidator implements SchemaValidator {
  async validate(
    schema: unknown,
    value: unknown,
    { dialect }: SchemaValidationOptions,
  ): Promise<readonly SchemaViolation[]> {
    // dialect is SchemaDialect.JSONSchema202012 for workflow inputs
    let check;
    try {
      check = compile(schema, dialect); // your JSON Schema library
    } catch (cause) {
      throw new InvalidSchemaError('The schema cannot be used to validate', { cause });
    }
    return check(value).map((failure) => ({
      instanceLocation: failure.instanceLocation,
      schemaLocations: [failure.keywordLocation],
      message: failure.message,
    }));
  }
}
```

**Known limits.** The schema the validator sees is the `inputs` schema after the runner dereferences it, which is not always the schema as written ([toolkit#406](https://github.com/usearazzo/arazzo-toolkit/issues/406)):

- A schema that refers back into itself is checked down to where it repeats, and not below.
- A schema referenced from an OpenAPI 3.0 or 2.0 document is read as JSON Schema 2020-12. `nullable` is not understood, so `null` fails a `type: string` that allows it, and a boolean `exclusiveMinimum` or `exclusiveMaximum` makes the schema unusable.
- With the bundled validator, a reference left in the schema relative to an absolute `$id` in it is retrieved by the hyperjump library itself, outside the runner's [retrieval options](/docs/runner/#document-retrieval).

### The result {#result}

`execute` resolves with a `WorkflowExecutionResult`:

| Field | Meaning |
|---|---|
| `workflowId` | The workflow that was called. |
| `status` | `'completed'`, `'ended'`, `'failed'`, or `'transferred'`. |
| `settledStatus` | `'completed'`, `'ended'`, or `'failed'`: where the run actually landed. See [settledStatus](#settled-status). |
| `inputDefaults` | The inputs the workflow took from the defaults of its `inputs` schema. Present only when there were any. See [Input defaults](#input-defaults). |
| `outputs` | The workflow's `outputs`, resolved against the final state. Always `{}` on a transferred run. |
| `steps` | One `StepRunRecord` per step that ran, in run order. |
| `durationMs` | How long the run took, including dependencies, sub-workflows, and retry waits. |
| `dependencies` | The `dependsOn` runs, in declaration order. Present only when there were any. |
| `transferredTo` | The result of the workflow control was handed to. Present only when `status` is `'transferred'`. |

The four statuses mean:

- **`completed`**: the steps ran to the end of the list.
- **`ended`**: an `end` action stopped the run early.
- **`failed`**: a step failed and no `onFailure` action redirected it, or a `dependsOn` workflow failed.
- **`transferred`**: a `goto` handed control to another workflow for good.

Each `StepRunRecord` in `steps` carries:

| Field | Meaning |
|---|---|
| `stepId` | The step. |
| `location` | Where the step is written. See [Document locations](/docs/runner/observability/#locations). |
| `successful` | Whether the step succeeded on the last attempt. See [Steps without `successCriteria`](#steps-without-success-criteria). |
| `action` | The `onSuccess` or `onFailure` action that was selected, or `undefined` when none matched. |
| `attempts` | How many times the step ran: `1`, or more after retries. |
| `durationMs` | Time across every attempt and the waits between them. |
| `successCriteria` | One record per entry of the step's `successCriteria`, on the last attempt, in order. |
| `actionCriteria` | One record per criterion of the actions the last attempt considered: its `onSuccess` actions when it succeeded, its `onFailure` actions otherwise. |
| `subWorkflows` | One result per attempt, on a step that calls a workflow. |
| `retryReferences` | One record per [retry reference](#retry) that fired. |

Each criterion record is a `CriterionEvaluationRecord`:

- `condition`, as written, and whether it was `met`;
- `values`: every runtime expression the evaluation read, as written, with the value it resolved to, so you see what the criterion saw;
- `location`: where the criterion is written (see [Document locations](/docs/runner/observability/#locations));
- `actionName`, for an action criterion;
- `diagnostic`, when the condition could not be evaluated: a machine-readable `code` (a [`CriterionError` reason](/docs/runner/errors/#criterion-error-reasons), or `RuntimeExpressionError.UnavailableExpression`, `'unavailable-expression'`) and a human-readable `message`.

```js
result.steps[0].successCriteria;
// [
//   {
//     condition: '$statusCode == 200',
//     met: false,
//     values: { '$statusCode': 404 },
//     location: {
//       uri: '/home/you/criteria.arazzo.yaml',
//       jsonPointer: '/workflows/0/steps/0/successCriteria/0'
//     }
//   },
//   {
//     condition: '^(200',
//     met: false,
//     values: { '$statusCode': 404 },
//     location: {
//       uri: '/home/you/criteria.arazzo.yaml',
//       jsonPointer: '/workflows/0/steps/0/successCriteria/1'
//     },
//     diagnostic: {
//       code: 'invalid-regex',
//       message: 'Invalid regex criterion condition "^(200": Invalid regular expression: /^(200/: Unterminated group'
//     }
//   }
// ]
```

A whole body read by a criterion (`$response.body`, `$request.body`) is recorded as the placeholder `[body]`, so a record never holds a body. A value read from inside one, such as `$response.body#/token`, is recorded as it is, and so is an input such as `$inputs.password`. The `criterion:evaluated` event carries the same record, and [`Redactor`](/docs/runner/observability/#redactor) masks such values by the name the expression reads.

Every criterion in a list is evaluated, not only up to the first unmet one, so a single run shows every reason a step failed. The regex and JSONPath messages include the engine's explanation; XPath messages name the condition only, because a query can put values from the response into its own error.

A step that fails its criteria is not an error. It makes a `failed` result, which you read like any other. Only a broken document, a failed transport, or a cancelled run throws (see [Errors](/docs/runner/errors/#errors)).

#### Steps without `successCriteria` {#steps-without-success-criteria}

A step succeeds when every one of its `successCriteria` is met. A step that calls a workflow also needs that workflow's run not to settle as `failed`.

A step without `successCriteria` asserts nothing:

- **A step that calls an operation** is successful on any received response, whatever its status code. A `404` or a `500` takes the step's `onSuccess` path.
- **A step that calls a workflow** is successful unless that workflow's run settled as `failed`.

Its `successCriteria` records are then empty, which is how you tell a step that asserted nothing from one whose criteria passed. To fail a step on an error response, write the criterion, for example `$statusCode == 200`.

## StepExecutor {#step-executor}

```ts
new StepExecutor(options: { document: ArazzoDocument; registry: DocumentRegistry; operationExecutor: OpenAPIOperationExecutor })
stepExecutor.execute(step, state, executeOptions?: StepExecuteOptions, workflowId?): Promise<StepExecutionResult>
```

Runs one step that calls an OpenAPI operation. It does four things in order:

1. finds the step's operation (`operationId` or `operationPath`);
2. resolves the step's `parameters` and `requestBody` against `$inputs`, `$steps.*.outputs`, and the rest of the state;
3. sends the operation through the `OpenAPIOperationExecutor`;
4. evaluates `successCriteria`, resolves `outputs`, and selects the `onSuccess` or `onFailure` action against the response.

`WorkflowExecutor` calls it for you. You call it directly to run one step on its own.

Here `executeOptions` is not keyed by source description. It is one bag of [operation execute options](/docs/runner/connecting-to-apis/#operation-executor), or a function `(locator, step) => bag` that returns the bag for the operation the step was located to. `step` is `{ stepId, workflowId }`, the step it is called for:

```js
import {
  DocumentRegistry,
  ArazzoWorkflowExtractor,
  ArazzoStepExtractor,
  WorkflowExecutionState,
  OpenAPIOperationExecutor,
  StepExecutor,
} from '@usearazzo/runner';

const registry = new DocumentRegistry();
const document = await registry.acquireEntryDocument(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
);

const workflow = new ArazzoWorkflowExtractor().extract(document, 'authenticateAndOrderPet');
const step = new ArazzoStepExtractor().extract(workflow, 'findAvailablePets');

const stepExecutor = new StepExecutor({
  document,
  registry,
  operationExecutor: new OpenAPIOperationExecutor(),
});
const state = new WorkflowExecutionState({ inputs: { preferredPetStatus: 'available' } });

const outcome = await stepExecutor.execute(step, state, { server: 'http://localhost:8080/api/v3' });

outcome.successful; // true when every successCriterion passed, or when the step has none
outcome.outputs; // the step's outputs, by name
outcome.action; // the selected onSuccess / onFailure action, or undefined
outcome.successCriteria; // one CriterionEvaluationRecord per successCriterion
outcome.actionCriteria; // one per criterion of the actions considered
outcome.actionContext; // the context the step's actions are taken in
outcome.response; // the response, with the request as sent

// record the outputs so a later step can read $steps.findAvailablePets.outputs
state.setStepOutputs(outcome.stepId, outcome.outputs);
```

`StepExecutor` changes nothing in the state. It returns the outputs and the action for the caller to record and act on. `matchedActions` lists every action that matched, in order; `action` is the first.

A step whose criteria go unmet is a normal outcome, `successful: false`, not a throw. So is a criterion whose condition cannot be evaluated: an invalid regex, JSONPath, XPath or simple condition, or non-XML data under an `xpath` query, counts as unmet, as Arazzo 1.1.0 requires. In an action's `criteria` it makes the action not match. Every criterion is evaluated, so one that is malformed throws even after an earlier criterion was unmet. These throw:

- a step with no operation (`missing-operation`), more than one target (`ambiguous-target`), or an operation that cannot be found (`operation-not-found`, or another reason from [Errors](/docs/runner/errors/#errors) when the reference itself is wrong): `ExecutionError`;
- an `outputs` value that is not a runtime expression: `ResolverError` with `reason: 'invalid-expression'`. `$response.body.id` is not Arazzo syntax; `$response.body#/id` is;
- a criterion `context` that is not a runtime expression, whatever the criterion `type`: `CriterionError` with `reason: 'invalid-context'`;
- a `successCriteria` that is not a list of Criterion Objects: `ResolverError` with `reason: 'malformed-criteria'` when it is not a list, or `'malformed-criterion'` when an entry is not a Criterion Object. It throws before the request, rather than skipping the entry and letting the step pass on less than the author asserted.

Pass `workflowId`, the id of the workflow the step belongs to, and every error the step raises carries it next to `stepId`: step ids are only unique within a workflow. `WorkflowExecutor` always passes it.

A `jsonpath` criterion is an RFC 9535 query, and its `match()` and `search()` functions take I-Regexp patterns, as the RFC requires. `^` and `$` match themselves, and `match()` already matches the whole string, so `match(@, 'ab.*')` does what `search(@, '^ab')` meant. A pattern outside I-Regexp, such as `\d` or `(?:a)`, matches nothing; write `[0-9]` and plain groups instead.

Parameter and payload values may be literals, since the specification types them `Any`. A parameter's `value` that starts with `$` and a letter must be a valid runtime expression, though. A typo such as `$steps.placeOrder.output.orderId` (it should be `outputs`) throws `ResolverError` with `reason: 'invalid-expression'` instead of being sent as text. A value such as `$100` is a literal. The same goes for the parameters of a step that calls a workflow and of an [action](#action-parameters).

A step that calls a workflow is not an operation step, and `execute` throws on it. `WorkflowExecutor` runs those itself, through `evaluateCriteria`, `selectActions` and `actionContext`, which are public for that reason. `evaluateCriteria` resolves to the `successCriteria` records; `selectActions` resolves to `{ matchedActions, actionCriteria }`; `actionContext(context, stepId, outputs)` returns the context with `$steps.<stepId>.outputs` replaced by `outputs`, which is what [action parameters](#action-parameters) resolve against. Both take the same optional `workflowId` as `execute`. `forDocument(document)` returns a sibling executor bound to another Arazzo document.

### Request body payloads {#request-body}

A parameter `value` is either a literal or one whole runtime expression, and an `outputs` entry is always one whole runtime expression. A `requestBody` payload is different: the specification says it can *contain* expressions, so the runner walks it. Every string inside it follows one rule:

- a whole expression (`$inputs.petId`) becomes its value, with its type;
- any other string has its `{expression}` parts filled in, as a string (`"Order for {$inputs.name}"`). Braces that are not an expression stay as written, so a JSON or XML template works as is.

```yaml
requestBody:
  contentType: application/json
  payload:
    petId: $inputs.pet_id # the number 10
    couponCode: $inputs.coupon_code # left out when no coupon_code was given
    note: 'Order for {$inputs.name}' # a string
```

Object keys are never evaluated, and neither are values read from inputs. Filled-in values go in as they are, with `null` as an empty string and objects as JSON text. Escaping them for the content type is up to you. A `replacements` entry's `value` is not walked: like a parameter value, it is a literal or one whole expression, so `'{$inputs.petId}'` there stays as written. Unlike in a parameter, a mistyped expression there goes out as text.

An expression that does not resolve counts as not provided. An object member is left out, and so is a `replacements` entry. Where leaving it out is impossible (a whole-expression payload, an array element, a `{...}` inside a string), the step throws `ResolverError` with `reason: 'unresolved-expression'` and the location as `target`. A `{$` that does not parse, like `{$inputs.}`, throws with `reason: 'invalid-expression'` rather than going out as text. A value that resolves to `null` is provided and kept.

## Control flow {#control-flow}

After each step, the first matching `onSuccess` or `onFailure` action decides what happens next:

| Action | What happens |
|---|---|
| none matched | Success moves on to the next step. Failure stops the run with `status: 'failed'`. |
| `end` | Stops the run with `status: 'ended'`. |
| `goto` a `stepId` | Jumps to that step in the current workflow. |
| `goto` a `workflowId` | Hands control to that workflow and does not come back. See [Transfer](#transfer). |
| `retry` | Runs the step again. See [Retries](#retry). |

### Retries {#retry}

A `retry` action runs the step again up to its `retryLimit` (default `1`), waiting `retryAfter` seconds before each attempt. A `retryLimit` of `3` therefore means up to four attempts in all. The trace's `attempts` field counts them.

Per the specification, the retries run out before later failure actions are considered. An exhausted `retry` falls through to the next matching failure action. That may be another `retry` with its own budget, or an `end` or a `goto`. When none is left, the run fails.

A `retry` may also name a `stepId` or a `workflowId` to run before each attempt, for example a step that logs in again. The reference runs once per attempt, after the wait. A failed reference does not stop the retries: the specification speaks of the reference completing, not succeeding. A `workflowId` reference receives the action's `parameters` as its inputs, resolved again before every attempt (see [Action parameters](#action-parameters)); without them it runs on the [defaults](#input-defaults) of its `inputs` schema alone. Its inputs and outputs are recorded under `$workflows.<id>`, as for a sub-workflow step. A `stepId` reference counts against the step budget like any other attempt. The reference's own success and failure actions are not followed.

### Transfer to another workflow {#transfer}

A `goto` that names a `workflowId` hands control over for good. The specification calls `goto` "a one-way transfer of workflow control". The calling workflow stops there:

- its `status` is `'transferred'`;
- its `outputs` are `{}`, since it never reaches its own end;
- its `steps` hold the trace up to the `goto`;
- `transferredTo` holds the target's own result. A chain of transfers nests: `transferredTo.transferredTo`.

The target receives the action's `parameters` as its inputs (see [Action parameters](#action-parameters)); without them it runs on the [defaults](#input-defaults) of its `inputs` schema alone. Entering it does not count against the [step budget](#budgets): a `goto` fires once per step, so it cannot spin the way a retry can.

A transfer stays on the caller's call stack. A workflow that transfers back to one already on the chain throws `workflow-cycle`, even when the loop would have ended on its own. A long chain of distinct workflows throws `workflow-depth` past `maxWorkflowDepth`. So model a state machine of workflows as a bounded sequence. A loop that polls until something changes belongs in a `goto` to a `stepId`, which has no such limit.

### Action parameters {#action-parameters}

Arazzo 1.1.0 lets a success or failure action that names a `workflowId` pass `parameters` to that workflow. The runner honors them on a `goto` transfer and on a `retry` reference:

```yaml
onFailure:
  - name: reportError
    type: goto
    workflowId: handleError
    parameters:
      - name: status
        value: $statusCode
      - name: petId
        value: $steps.findPet.outputs.petId
```

- **Names.** Each parameter becomes the input of the same `name`, as for a step that calls a workflow. If a name repeats, the first entry wins. `parameters: []` passes no inputs.
- **Values.** They resolve against the step that took the action, in the same context as the action's `criteria`: `$statusCode`, `$response.*`, `$request.*`, `$url`, `$method`, `$inputs`, and, for a step that calls a workflow, `$outputs`. `$steps.<stepId>.outputs` holds the outputs that attempt just produced, even mid-retry, before the step's outputs are recorded. `$components` resolve against the calling document, also when the target lives in another one.
- **When.** Only the action that fires is resolved, when it fires, so a broken parameter on an action that is never taken does not fail the run. A `retry` reference resolves its parameters again before every attempt, against the attempt that just failed, before the reference counts against the [step budget](#budgets).
- **Recording.** A `retry` reference records the inputs it ran with under `$workflows.<id>.inputs`, defaults included, with or without `parameters`. They replace what an earlier call to the same workflow recorded, so the inputs and outputs under `$workflows.<id>` describe the same run. To give a reference the inputs of an earlier call, map them: `value: $workflows.<id>.inputs.<name>`. A `goto` transfer records nothing in the caller, which ends there.
- **`in`.** The specification says the `in` field must not be used on these parameters. An `in` written on one throws `ResolverError` with `reason: 'action-parameter-location'`. One that arrives through a `$components.parameters` reference is fine and maps by name: a shared component carries `in` for the operation steps that use it.
- **Checked up front.** An inline `in`, or a `parameters` that is not a list (`reason: 'malformed-parameters'`), throws before the workflow's first request, on any action of any of its steps or among the workflow's own `successActions` and `failureActions`, as a malformed `successCriteria` does.
- **No `workflowId`.** Valid `parameters` on an action that names no `workflowId` (an `end`, a `goto` to a `stepId`, a `retry` with no reference or a `stepId` one) are ignored. The validator reports them as a warning.

An action that names a `workflowId` and has no `parameters` passes its target no inputs, so the target runs on the [defaults](#input-defaults) of its `inputs` schema alone. The caller's own `$inputs` are not forwarded. Every 1.x document gets this behavior; the validator flags action `parameters` in a 1.0.x document.

### settledStatus {#settled-status}

`'transferred'` says where control went, not whether the run succeeded. `settledStatus` gives you the verdict. It follows the `transferredTo` chain to the run that did not transfer and repeats its status. On a run that did not transfer, it is the same as `status`.

So check `settledStatus`, not `status`, when you ask whether a run failed:

```js
const result = await executor.execute('myWorkflow');

if (result.settledStatus === 'failed') {
  // an ordinary failed run, or one that transferred into a failing chain
}
```

A plain `result.status === 'failed'` check misses the second case. For the result the chain ended in, with its `outputs` and `steps`, use `settledResult`:

```js
import { settledResult } from '@usearazzo/runner';

const landedOn = settledResult(result);
console.log(landedOn.workflowId, landedOn.outputs);
```

The runner judges nested runs the same way. A sub-workflow step, a `dependsOn` workflow, or a retry reference whose chain settles `'completed'` or `'ended'` counts as a success.

### Budgets {#budgets}

`maxSteps` (default `1000`) bounds a runaway `goto` loop, a runaway `retry`, and a runaway tree of sub-workflow calls alike. Every attempt of every step counts. The budget is shared by the whole call tree, so a sub-workflow cannot escape the limit the caller set. Going over it throws `ExecutionError` with `reason: 'step-budget'` and the chain of workflows in progress as `path`.

## Composing workflows {#composing}

### Sub-workflow steps {#sub-workflows}

A step with a `workflowId` calls another workflow. Its `parameters` become that workflow's inputs, matched by `name`. The run is recorded under `$workflows.<id>`, and the step's own `successCriteria` and `outputs` are then evaluated.

Parameters the calling workflow passed down reach it too. A called workflow that fails puts the step on its failure path. `onFailure` then applies exactly as for an operation step, and a `retry` runs the whole sub-workflow again.

The specification does not say what the HTTP expressions mean in such a step, since it sent no request. The runner reads them this way:

- **`$outputs.<name>` is the called workflow's output** in the step's `successCriteria`, `outputs`, and action `criteria`. Every example in the specification that uses it relies on this reading. `$workflows.<id>.outputs.<name>` works everywhere.
- **`$statusCode`, `$url`, `$method`, `$request.*`, and `$response.*` fail a criterion** in the step's `successCriteria` or an action's `criteria`. The record carries a `diagnostic` with `code: 'unavailable-expression'`, so the mistake stays visible. A failed `successCriteria` sends the step down its failure path, where `onFailure` applies, and a workflow-wide default action written for operation steps simply does not match. In the step's `outputs` they throw a `RuntimeExpressionError` with `reason: 'unavailable-expression'`, since an output has no failed state to fall back to.

```yaml
- stepId: place-order
  workflowId: place-order
  successCriteria:
    - condition: $outputs.workflow_order_id != null # not $statusCode == 200
  outputs:
    my_order_id: $outputs.workflow_order_id
```

### dependsOn {#depends-on}

A workflow's `dependsOn` workflows run to completion before its own steps. Each one's outputs are readable as `$workflows.<id>.outputs`. A dependency that already completed in the same run is not run again, so a diamond does not repeat its side effects. A dependency that fails makes the run `failed` before any of its own steps run.

The specification gives `dependsOn` no way to pass inputs. A dependency that needs them takes them from `dependencyInputs`, keyed by the `dependsOn` entry as written:

```js
await executor.execute('placeOrder', {
  inputs: { petId: 1 },
  dependencyInputs: { login: { username: 'theUser', password: '12345' } },
});
```

Pass `runDependencies: false` when the dependencies were already satisfied some other way. That covers the workflow you name and no more. A sub-workflow it calls still runs its own dependencies, which you may not even know about.

A nested run records the workflow that was called, not the one control ended up in. So when a called workflow transfers onward, `$workflows.<id>.outputs` is `{}`, for the same reason its own `outputs` are. The final outputs are on the nested result itself: follow `transferredTo` on the step's `subWorkflows` entry or the result's `dependencies` entry. A result may carry both `dependencies` and `transferredTo`; a workflow that ran its prerequisites and then transferred reports both.

Re-entering a workflow already in progress throws `ExecutionError` with `reason: 'workflow-cycle'` (or `'dependsOn-cycle'` when every edge of the loop is a `dependsOn` edge). A diamond is not a cycle: a workflow that finished may run again.

### Other Arazzo documents {#cross-document}

Anywhere a workflow is named (a step's `workflowId`, a `dependsOn` entry, a `retry` reference, a `goto`), it may be a workflow of another Arazzo document:

```yaml
- stepId: order
  workflowId: $sourceDescriptions.petstoreFlows.authenticateAndOrderPet
```

The named source description has to be an Arazzo document. The runner checks what the document actually is rather than trusting its `type`.

A workflow from another document runs against that document. Its `operationId`s, its expressions, and its own workflow references resolve there. Source description names belong to the document they are written in, so two documents may each have a `petstoreAPI` that means different APIs.

Two details follow from the runtime expression grammar:

- **`$workflows.<id>` uses the bare workflow id.** If two documents both have a workflow `login` and one run calls both, the later run wins under that key. Cycle detection and caching tell the two apart; an error `path` shows a foreign workflow as `<documentURI>#<workflowId>`.
- **`dependencyInputs` uses the entry as written**: the bare id for the same document, the whole `$sourceDescriptions.<name>.<workflowId>` expression for another one.

## What steps inherit {#inheritance}

A workflow hands its steps two things, default actions and parameters, and both follow the same rule: a step can override what it inherits but never remove it.

**Default actions merge by name.** A workflow's `successActions` and `failureActions` "can be overridden at the step level but cannot be removed there", as the specification puts it. A step's own action replaces the workflow action with the same `name`, and every workflow action the step does not name still applies. Each step gets its own actions first, in order, followed by the workflow actions it did not override. Order matters because the first action whose `criteria` match is the one taken. So `onFailure: []` gets every workflow failure action, and a step with its own `goto` still falls through to the workflow's `end` when the `goto` does not match. A step's own list is kept as written. Within the workflow's list, the first action with a given `name` wins. Success and failure merge separately.

**Parameters merge.** A workflow's `parameters` reach every step. The specification lets a step override an inherited parameter but never remove one, so each step gets both lists, its own declaration winning. A parameter is identified by its `name` and `in` together: a step's `trace` query parameter overrides an inherited `trace` query parameter, and leaves an inherited `trace` header alone.

Inheritance copies declarations, not values. A workflow parameter with the value `$steps.login.outputs.token` is evaluated for each step when that step runs, so every step sees the token as it is at that moment. Every step sends its inherited parameters, including to an operation that does not declare them, so a parameter only some operations take belongs on those steps rather than on the workflow.

For a step that calls an operation, a parameter's `in` must be `path`, `query`, `header`, `cookie`, or `querystring`. Any other location throws `ResolverError` with `reason: 'invalid-location'` before any request is sent. That includes `body`, which Arazzo 1.0.0 listed and 1.0.1 removed: it is rejected in every version. A payload belongs in the step's `requestBody`, which reaches an OpenAPI 2.0 operation's body parameter too.

A step's parameters are sent even when the operation does not declare them. Header, query, and cookie parameters are delivered, including an `Authorization` header, which OpenAPI 3 cannot declare. A header replaces any value the request would otherwise carry, such as the default `Accept`. Header and cookie values are serialized the way a declared parameter without `style` or `explode` would be, so an array is sent as `a,b` and an object as `k,v,k2,v2`. Cookie values are percent-encoded, and a `null` value sends nothing. A path parameter fills a matching `{name}` in the operation's path, and throws a `ClientError` when the path has none.

A `querystring` parameter is the whole query string, OpenAPI 3.2's `in: querystring`. It reaches the one the operation declares in that location whatever its name, since an operation has at most one and Arazzo names it freely. A string is sent as written for `application/x-www-form-urlencoded`, and percent-encoded as one value for any other media type, such as `application/json`. An object is encoded by the declared media type: form fields by their Encoding Objects, one item at a time for an array, and JSON as JSON. An operation that declares no querystring, as no OpenAPI 2.0 or 3.0 operation can, gets a string as written; an object there throws a `ClientError`, and so do two querystring parameters for one operation.

Steps that call a workflow inherit both too. Their parameters are inputs, with no `in`, so the name alone decides what overrides what. An inherited parameter that does carry an `in` arrives as an input under its bare name.

## Cancellation {#cancellation}

Pass an `AbortSignal` as `signal` to cancel a run:

```js
const controller = new AbortController();
setTimeout(() => controller.abort(), 5_000);

const result = await executor.execute('authenticateAndOrderPet', {
  inputs,
  signal: controller.signal,
});
```

The runner checks the signal before each step, before each retry attempt, and before entering a sub-workflow or a `dependsOn` workflow. A retry wait is cut short. The signal also reaches the HTTP client, so the request in flight is cancelled rather than awaited.

A cancelled run throws `ExecutionError` with `reason: 'aborted'`. The error names where the run stopped (`workflowId`, `stepId`, `path`), and its `cause` is the signal's reason. It does not resolve as a `failed` result: the steps that never ran did not fail. A request the HTTP client dropped because of the signal is reported the same way, as `aborted`, not as the `ClientError` a request failing on its own would raise.

A client that ignores the signal costs one request in flight; the run still stops at the next boundary. The `signal` option is the only way to cancel a run: a `signal` inside an `executeOptions` entry is dropped. `StepExecutor` honours a `signal` in its execute options on its own: an aborted signal throws `aborted` before any request goes out.

