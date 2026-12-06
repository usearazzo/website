---
title: 'Arazzo Runner Errors: @usearazzo/runner'
description: Every error @usearazzo/runner throws, the reason codes to compare them against, and what a failed run returns instead of throwing.
permalink: /docs/runner/errors/
nav_title: Errors
order: 5
date: 2026-10-25
last_modified_at: 2026-12-05
package:
  name: '@usearazzo/runner'
  npm: https://www.npmjs.com/package/@usearazzo/runner
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/runner
answer:
  query: "What errors does @usearazzo/runner throw?"
  text: "A run that fails does not throw: it resolves with `status: 'failed'`. The runner throws only when a run cannot go on. Every error it throws extends `ArazzoRunnerError`, except one your own `inputsValidator` throws, which is rethrown as it is: `ExecutionError`, `ClientError`, `ResolverError`, `CriterionError`, `RuntimeExpressionError`, `InvalidEntryDocumentError`, `DocumentLoadError`, and `InvalidInputsError`. Four of them (`ExecutionError`, `ResolverError`, `CriterionError`, `RuntimeExpressionError`) carry a `reason` code to compare against."
  related:
    - /docs/runner/
    - /docs/runner/workflows/
toc: []
---

The runner keeps two things apart:
{: #errors}

- **A run that fails** resolves normally, with `status: 'failed'`. A step's criteria went unmet, or a `dependsOn` workflow failed. That is an outcome about the API, not a mistake in your code.
- **A run that cannot go on** throws: the document is wrong, the inputs fail a workflow's `inputs` schema (with an [`inputsValidator`](/docs/runner/workflows/#input-validation)), a request could not be built or sent, or you cancelled it.

Every error the runner throws extends `ArazzoRunnerError`, except a failure of the `inputsValidator` you gave it, which is rethrown as it is:

| Error | Thrown when | Extra fields |
|---|---|---|
| `ExecutionError` | The document cannot be run as written, a budget ran out, or the run was cancelled. | `reason`, `workflowId`, `stepId`, `path` |
| `ClientError` | A request could not be built (a required parameter is missing, a media type matches nothing, a path parameter has no place in the path) or sent, or its response could not be read in full (the connection dropped while the body was arriving). The underlying error is on `cause`. For a request that could not be sent and a response that could not be read, `uri` is the OpenAPI document that `operationPath` points into. | `operationId`, `operationPath`, `uri` |
| `ResolverError` | A parameter, body, or output could not be resolved. | `reason`, `workflowId`, `stepId`, `target` |
| `CriterionError` | A criterion is malformed as written: a missing `condition`, an unknown `type`, an unsupported expression `version`, a `context` that is missing or not an expression. A condition that cannot be evaluated is not an error; the criterion is unmet. | `reason`, `condition`, `type` |
| `RuntimeExpressionError` | An expression cannot be evaluated where it is used. | `reason`, `expression` |
| `InvalidEntryDocumentError` | The entry document is not Arazzo, or a registry passed to `ArazzoRunner` backs a different entry document. | `uri` |
| `DocumentLoadError` | A document cannot be read or loaded: a missing file, an HTTP error, an unresolvable reference. Applies to the entry document and to a source description loaded during a run, including one a `$sourceDescriptions` expression loads. The underlying error is on `cause`. | `uri` |
| `InvalidInputsError` | The inputs a workflow is entered with fail its `inputs` schema, on a runner given an `inputsValidator`. See [Input validation](/docs/runner/workflows/#input-validation). | `workflowId`, `violations` |
| `InvalidSchemaError` | A `SchemaValidator` cannot use the schema it was given. The runner reports it as `ExecutionError` with reason `invalid-inputs-schema`, so you catch it yourself only when you call a validator directly. The validator's own error is on `cause`. | |

`CriterionEvaluationError` extends `CriterionError`. The criterion evaluators (`RegexCriterionEvaluator`, `JSONPathCriterionEvaluator`, `XPathCriterionEvaluator`, `SimpleCriterionEvaluator`) throw it for a condition they cannot evaluate (the asynchronous `SimpleCriterionEvaluator` rejects with it), and `CriterionEvaluator` turns it into an unmet criterion: `evaluate` resolves to a `CriterionOutcome`, `{ met, error? }`, whose `error` is that `CriterionEvaluationError`. Call an evaluator directly and you catch it yourself; an evaluator you inject through `CriterionEvaluatorOptions` throws it to fail a criterion, and anything else it throws propagates. It carries the same reasons as `CriterionError`, so `CriterionEvaluationError.InvalidRegex` is `CriterionError.InvalidRegex`.

`ExecutionError`, `ResolverError`, `CriterionError`, and `RuntimeExpressionError` list the reasons they carry as static fields on the class: `ExecutionError.WorkflowNotFound` is `'workflow-not-found'`. Compare `error.reason` against the static rather than a string literal; in TypeScript, `reason` is typed as the class's own union (`ExecutionErrorReason`, `ResolverErrorReason`, `CriterionErrorReason`, `RuntimeExpressionErrorReason`), so a misspelled reason does not compile. The tables below list every reason.

```js
import { ExecutionError, ClientError } from '@usearazzo/runner';

try {
  const result = await runner.execute('authenticateAndOrderPet', { inputs });
  if (result.settledStatus === 'failed') {
    // the API said no: read result.steps to see where
  }
} catch (error) {
  if (error instanceof ExecutionError) {
    error.reason === ExecutionError.WorkflowNotFound; // true
    error.message; // 'workflow "nope" not found in Arazzo document at "https://usearazzo.com/petstore-order.arazzo.yaml"'
  }
  if (error instanceof ClientError) {
    error.cause; // what the HTTP client threw
  }
  throw error;
}
```

`ExecutionError` names its cause in `reason`:

| `reason` | Static | Cause |
|---|---|---|
| `workflow-not-found` | `WorkflowNotFound` | No workflow has that id. The message names the document searched. For a reference to a missing workflow (a `dependsOn` entry, a step that calls a workflow, or a `goto` or `retry` action), `workflowId` is the workflow making the reference, `stepId` is the step it sits on (there is none for `dependsOn`), and the message quotes the reference as written. For an unknown id passed to `execute`, `workflowId` is that id. |
| `operation-not-found` | `OperationNotFound` | No operation answers a step's `operationId` or `operationPath`: the operation is not in its OpenAPI source description, the document has no OpenAPI source description, or the `operationPath` pointer locates no operation. `workflowId` and `stepId` name the step. |
| `goto-target-not-found` | `GotoTargetNotFound` | A `goto` names a step that does not exist. |
| `goto-target-missing` | `GotoTargetMissing` | A `goto` names neither a `stepId` nor a `workflowId`. |
| `retry-target-not-found` | `RetryTargetNotFound` | A `retry` references a step the workflow does not have. |
| `ambiguous-target` | `AmbiguousTarget` | A step, `goto`, or `retry` names more than one target. |
| `missing-operation` | `MissingOperation` | An operation step has neither an `operationId` nor an `operationPath`. |
| `workflow-step` | `WorkflowStep` | `StepExecutor` was given a step that calls a workflow. `WorkflowExecutor` runs those itself. |
| `unknown-action-type` | `UnknownActionType` | An action's `type` is not `end`, `goto`, or `retry`. |
| `malformed-steps`, `malformed-dependsOn` | `MalformedSteps`, `MalformedDependsOn` | A workflow's `steps` is absent, empty, or malformed, or its `dependsOn` is present but malformed. A workflow without steps does not run as a no-op. |
| `workflow-cycle`, `dependsOn-cycle` | `WorkflowCycle`, `DependsOnCycle` | A workflow is entered again while it is still running. |
| `workflow-depth` | `WorkflowDepth` | Workflows nest deeper than `maxWorkflowDepth`. |
| `step-budget` | `StepBudget` | The run made more than `maxSteps` step attempts. |
| `aborted` | `Aborted` | The run was cancelled. |
| `invalid-workflow-reference` | `InvalidWorkflowReference` | A `$`-prefixed workflow reference is not `$sourceDescriptions.<name>.<workflowId>`. |
| `invalid-inputs-schema` | `InvalidInputsSchema` | A workflow's `inputs` schema cannot be used by the `inputsValidator`. The validator's `InvalidSchemaError` is on `cause`. See [Input validation](/docs/runner/workflows/#input-validation). |
| `instrumentation-wrap` | `InstrumentationWrap` | A process-wide [instrumentation wrap](/docs/runner/observability/#instrument) settled without running its workflow or step. |
| `invalid-operation-reference` | `InvalidOperationReference` | A `$`-prefixed `operationId` is not `$sourceDescriptions.<name>.<operationId>`, or an `operationPath` has no source URL or an invalid JSON Pointer. |
| `source-description-not-found` | `SourceDescriptionNotFound` | The named source description does not exist, whether a workflow reference, an operation reference, or a key of `executeOptions` names it. |
| `source-description-not-arazzo` | `SourceDescriptionNotArazzo` | A workflow reference points into a document that is not Arazzo. |
| `source-description-not-openapi` | `SourceDescriptionNotOpenAPI` | An operation reference points into a document that is not OpenAPI, or a key of `executeOptions` names an Arazzo source description. |
| `unknown-execute-option` | `UnknownExecuteOption` | `execute` was passed an option it does not take, or an `executeOptions` entry is not an object. |
| `ambiguous-execute-options` | `AmbiguousExecuteOptions` | A step without an `executeOptions` entry of its own reaches a document that several entries configure. See [Options per API](/docs/runner/connecting-to-apis/#source-options). |
| `retry-reference-unsupported` | `RetryReferenceUnsupported` | A `retry` action references a step or workflow, but the `StepRetryRunner` was given no way to run it. |
| `unknown-transition-kind` | `UnknownTransitionKind` | A step produced a transition the workflow executor does not recognize. This is a runner bug, not a document mistake. |

`ResolverError` names its cause in `reason`, with the field at fault in `target`:

| `reason` | Static | Cause |
|---|---|---|
| `malformed-parameters` | `MalformedParameters` | `parameters` is present but is not a list. |
| `action-parameter-location` | `ActionParameterLocation` | A parameter of a success or failure action declares an `in`. Thrown before the workflow's first request. See [Action parameters](/docs/runner/workflows/#action-parameters). |
| `missing-name` | `MissingName` | A parameter has a missing or non-string `name`. |
| `missing-location` | `MissingLocation` | A parameter of a step that calls an operation has no `in`. |
| `malformed-location` | `MalformedLocation` | A parameter's `in` is not a string. |
| `invalid-location` | `InvalidLocation` | A parameter's `in` is not `path`, `query`, `header`, `cookie`, or `querystring`. |
| `ambiguous-delivery` | `AmbiguousDelivery` | A parameter cannot be delivered unambiguously at its location. |
| `malformed-request-body` | `MalformedRequestBody` | `requestBody` is present but is not a map. |
| `malformed-replacements` | `MalformedReplacements` | `requestBody.replacements` is present but is not a list. |
| `unsupported-target` | `UnsupportedTarget` | A `replacements` target is not a JSON Pointer. |
| `unresolved-target` | `UnresolvedTarget` | A `replacements` target does not resolve in the payload. |
| `unresolved-expression` | `UnresolvedExpression` | An expression in the request body did not resolve where it cannot be left out. |
| `invalid-expression` | `InvalidExpression` | An `outputs` value or a `{$...}` in the request body is not a valid runtime expression. |
| `malformed-outputs` | `MalformedOutputs` | A step's or workflow's `outputs` is present but is not a map. |
| `malformed-criteria` | `MalformedCriteria` | A step's `successCriteria` or an action's `criteria` is present but is not a list. |
| `malformed-criterion` | `MalformedCriterion` | A criteria list has an entry that is not a Criterion Object. |
| `malformed-actions` | `MalformedActions` | A step's `onSuccess` or `onFailure` is present but is not a list. |
| `malformed-action-entry` | `MalformedActionEntry` | An `onSuccess` or `onFailure` list has an entry that is not a Success or Failure Action Object. |

`CriterionError` names its cause in `reason`, with the criterion's `condition` and `type`:
{: #criterion-error-reasons}

| `reason` | Static | Cause |
|---|---|---|
| `invalid-criterion` | `InvalidCriterion` | The element is not a Criterion Object. |
| `missing-condition` | `MissingCondition` | The `condition` is missing or empty. |
| `invalid-type` | `InvalidType` | The `type` is present but unreadable. |
| `unknown-type` | `UnknownType` | The `type` names no known criterion type. |
| `invalid-version` | `InvalidVersion` | The expression type `version` is present but not a string. |
| `unsupported-version` | `UnsupportedVersion` | The expression type `version` is not one the runner supports. |
| `invalid-context` | `InvalidContext` | The `context` is not a runtime expression. |
| `missing-context` | `MissingContext` | A `regex`, `jsonpath`, or `xpath` criterion has no `context`. |
| `invalid-simple` | `InvalidSimple` | The `simple` condition cannot be parsed. |
| `invalid-regex` | `InvalidRegex` | The `regex` condition is not a valid regular expression. |
| `invalid-jsonpath` | `InvalidJSONPath` | The `jsonpath` condition is not a valid JSONPath query. |
| `invalid-xpath` | `InvalidXPath` | The `xpath` condition is invalid or fails to evaluate. |
| `invalid-xpath-context` | `InvalidXPathContext` | The resolved `xpath` context is not XML. |

The last five are thrown as `CriterionEvaluationError` and make the criterion unmet, with the reason as the record's diagnostic `code`; a run never throws them.

`RuntimeExpressionError` names its cause in `reason`, with the `expression` as written:

| `reason` | Static | Cause |
|---|---|---|
| `invalid-expression` | `InvalidExpression` | The expression is not a valid runtime expression. |
| `parse-error` | `ParseError` | The runtime expression parser failed on the expression. |
| `unresolved-reference` | `UnresolvedReference` | The expression cannot be resolved against the run. |
| `unavailable-expression` | `UnavailableExpression` | The expression reads `$statusCode`, `$url`, `$method`, `$request`, or `$response` in a step that calls a workflow, which made no HTTP call. |
| `unsupported-node` | `UnsupportedNode` | The parsed expression contains a node the runner does not evaluate. |

A workflow's `steps`, `dependsOn`, and `outputs`, and every step's `successCriteria`, are checked before any of that workflow's prerequisites or steps run, so those mistakes in the workflow you run never send a request. A workflow reached through a `goto` or a retry reference is checked the same way when the run enters it, after the requests sent on the way there. Other mistakes inside one step are found when the run reaches it, after earlier steps have run. That is deliberate: a broken step that a run never reaches should not fail the run.

