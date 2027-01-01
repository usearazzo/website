---
title: "Arazzo Runner API Reference: @usearazzo/runner"
description: "Run Arazzo workflows against live APIs from JavaScript. Every building block, option, result field, and error of @usearazzo/runner."
lead: "Run Arazzo workflows step by step against the live APIs behind their OpenAPI source descriptions, from JavaScript. Every building block, option, result field, and error of @usearazzo/runner."
date: 2026-10-25
last_modified_at: 2027-01-01
package:
  name: "@usearazzo/runner"
  npm: https://www.npmjs.com/package/@usearazzo/runner
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/runner
nav_title: "Overview"
order: 1
answer:
  query: "How do I run an Arazzo workflow from JavaScript?"
  text: "Install `@usearazzo/runner`, load the document with `const runner = await ArazzoRunner.load(uri)`, then call `await runner.execute(workflowId, { inputs })`. The result has the workflow's `status`, its `outputs`, and a record of every step in run order. `ArazzoRunner` wires four public building blocks (DocumentRegistry, OpenAPIOperationExecutor, StepExecutor, WorkflowExecutor) that can be swapped one at a time."
  related:
    - /runner/
    - /docs/runner/workflows/
    - /docs/runner/connecting-to-apis/
    - /docs/cli/
toc:
- id: install
  title: Installation
- id: quick-start
  title: Run a workflow
- id: exports
  title: Exports
- id: arazzo-runner
  title: ArazzoRunner
  children:
  - id: arazzo-runner-options
    title: Load options
  - id: arazzo-runner-registry
    title: One registry, one document
  - id: document-retrieval
    title: Document retrieval
- id: architecture
  title: Four building blocks
- id: document-registry
  title: DocumentRegistry
- id: versions
  title: Supported versions
---

`@usearazzo/runner` executes an Arazzo workflow. It sends real HTTP requests to the APIs the workflow's OpenAPI source descriptions describe, one step at a time. It evaluates each step's success criteria, follows the control flow the document declares (`goto`, `retry`, `end`), runs sub-workflows, and hands back a trace of every step.

This page documents the library. [`ArazzoRunner`](#arazzo-runner) loads a document and runs its workflows in two calls, and the four building blocks it wires stay public for when you need to swap one. The same runs work from a terminal through the [UseArazzo CLI](/cli/): `npx @usearazzo/cli run-workflow <document> -w <workflowId>` calls `ArazzoRunner` and prints each step. The [CLI reference](/docs/cli/#run-workflow) covers the command, its flags, and its exit codes.

The reference has five pages. This one covers installation, a first run, `ArazzoRunner`, and loading documents. The others go deeper:

- [Running workflows](/docs/runner/workflows/): execute options, input defaults and validation, the result, how each step runs, control flow, sub-workflows, and cancellation.
- [Connecting to APIs](/docs/runner/connecting-to-apis/): how each API is reached: options per API, servers, authentication, the HTTP client, and calling one operation.
- [Observing a run](/docs/runner/observability/): the observer, its events, the Redactor, document locations, and log adapters.
- [Errors](/docs/runner/errors/): every error the Runner throws and its reason codes.

## Installation {#install}

```sh
npm install @usearazzo/runner
```

The package ships ESM and CommonJS builds with TypeScript declarations. It requires Node.js 18 or newer, and 22.15 or newer is recommended. The package is pre-1.0: the version documented here is an alpha, and the API may still change before the stable release.

[Input validation](/docs/runner/workflows/#input-validation) with the bundled validator needs `@hyperjump/json-schema` and `@hyperjump/json-schema-errors`, optional peer dependencies you install yourself.

## Run a workflow {#quick-start}

Let's run a real workflow end to end. [`petstore-order.arazzo.yaml`](/petstore-order.arazzo.yaml) logs a user in, finds an available pet, orders it, and checks the order. Its source description is the Swagger Petstore's OpenAPI document.

The public Petstore at `petstore3.swagger.io` runs it too, but anyone can change its data. The outputs on these pages come from a local copy, the same image the toolkit's CI runs this workflow against, so yours match them:

```sh
docker run --rm -p 8080:8080 swaggerapi/petstore3:1.0.28
```

Save this script as `run.mjs` and run it with `node run.mjs`. It loads the workflow straight from this site:

```js
import { ArazzoRunner } from '@usearazzo/runner';

const runner = await ArazzoRunner.load(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
);

const result = await runner.execute('authenticateAndOrderPet', {
  inputs: {
    username: 'theUser',
    password: '12345',
    preferredPetStatus: 'available',
    orderQuantity: 1,
    shipDate: '2026-11-01T10:00:00.000Z',
  },
  executeOptions: { petstoreAPI: { server: 'http://localhost:8080/api/v3' } },
});

console.log(result.status);
console.log(result.outputs);
for (const step of result.steps) {
  console.log(step.stepId, step.successful, step.attempts, `${Math.round(step.durationMs)} ms`);
}
```

```text
completed
{
  petName: 'Cat 1',
  petCategory: 'Cats',
  petId: 1,
  orderId: 0,
  orderStatus: 'placed',
  orderQuantity: 1,
  orderShipDate: '2026-11-01T10:00:00.000+00:00'
}
loginUser true 1 746 ms
findAvailablePets true 1 17 ms
placeOrder true 1 16 ms
retrieveOrderedPetDetails true 1 8 ms
verifyOrderConfirmation true 1 7 ms
```

Five requests went out, each judged by its step's `successCriteria`, and the workflow's `outputs` were resolved from what came back. `executeOptions` is keyed by source description name. The workflow calls its API `petstoreAPI`, so that entry's `server` points those steps at your local Petstore instead of the server the OpenAPI document declares (see [Options per API](/docs/runner/connecting-to-apis/#source-options) and [Choosing the server](/docs/runner/connecting-to-apis/#server)).

Every input is passed in here. An input you leave out takes the `default` the workflow's `inputs` schema declares for it, if it declares one (see [Input defaults](/docs/runner/workflows/#input-defaults)).

## Exports {#exports}

These are the main exports:

| Export | Kind | What it is |
|---|---|---|
| `ArazzoRunner` | class | Loads an Arazzo document and runs its workflows. Start here. |
| `DocumentRegistry` | class | Loads and caches the Arazzo document and its source descriptions. |
| `WorkflowExecutor` | class | Runs a whole workflow and returns its result. |
| `StepExecutor` | class | Runs one step that calls an OpenAPI operation. |
| `OpenAPIOperationExecutor` | class | Builds, sends, and reads back one OpenAPI operation. |
| `httpClientFetch` | function | The default HTTP client: global `fetch`. |
| `settledResult` | function | Follows a transferred result to the run it ended in. |
| `WorkflowExecutionState` | class | Run state, for calling `StepExecutor` on its own. |
| `ArazzoWorkflowExtractor`, `ArazzoStepExtractor` | class | Pull a workflow or a step out of a loaded document by id. |
| `Redactor` | class | Masks credentials in events before they leave the process. See [Redactor](/docs/runner/observability/#redactor). |
| `WorkflowInputsValidator` | class | Checks a workflow's inputs against its `inputs` schema with a `SchemaValidator`. See [Input validation](/docs/runner/workflows/#input-validation). |
| `SchemaDialect` | object | The JSON Schema dialects a `SchemaValidator` is asked to validate under. |
| `ArazzoRunnerError` | class | Base class of every error the runner throws. |
| `ExecutionError`, `ClientError`, `ResolverError`, `CriterionError`, `RuntimeExpressionError`, `InvalidEntryDocumentError`, `DocumentLoadError`, `InvalidInputsError`, `InvalidSchemaError` | class | The errors you are most likely to catch. See [Errors](/docs/runner/errors/#errors). |

Every type on this page is exported too: `ArazzoRunnerLoadOptions`, `ArazzoRunnerOptions`, `ArazzoRunnerReferenceOptions`, `WorkflowExecutionResult`, `StepRunRecord`, `WorkflowExecuteOptions`, `StepExecuteOptions`, `OpenAPIOperationSecurities`, `OpenAPIOperationSecurityCredential`, `HTTPClient`, `RequestInterceptor`, `RequestContext`, `OpenAPIOperationSourceDescription`, `ArazzoRunnerEvent` and every event type, `ArazzoRunnerObserver`, `RedactorOptions`, `DocumentLocation`, `SchemaValidator`, `SchemaValidationOptions`, `SchemaViolation`, and the rest. The package also exports the lower-level pieces the four building blocks are made of (normalizers, resolvers, criterion evaluators, document providers). Among them, `OpenAPIOperationLocatorNormalizer` resolves a step's `operationId` or `operationPath` to an operation, and `ArazzoWorkflowLocatorNormalizer` resolves a `workflowId` to a workflow, both through `$sourceDescriptions` and both extending `SourceDescriptionsLocatorNormalizer`. Those are for replacing one part of the pipeline; the TypeScript declarations document them.

`HyperjumpSchemaValidator`, the bundled [input validator](/docs/runner/workflows/#input-validation), is its own import, `@usearazzo/runner/schema-validation/hyperjump`, like the [observability adapters](/docs/runner/observability/#adapters). It exports the `Hyperjump`, `HyperjumpErrors`, and `HyperjumpError` types too.

## ArazzoRunner {#arazzo-runner}

```ts
ArazzoRunner.load(uri: string, options?: ArazzoRunnerLoadOptions): Promise<ArazzoRunner>
runner.execute(workflowId: string, options?: WorkflowExecuteOptions): Promise<WorkflowExecutionResult>
```

The way to run a workflow. `load` reads the Arazzo document at `uri` (a path or a URL) and wires the [four building blocks](#architecture) with their defaults. `execute` runs one workflow of that document:

```js
import { ArazzoRunner } from '@usearazzo/runner';

const runner = await ArazzoRunner.load(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
);
const result = await runner.execute('authenticateAndOrderPet', { inputs });
```

`execute` is [`WorkflowExecutor.execute`](/docs/runner/workflows/#workflow-executor): it takes the same [execute options](/docs/runner/workflows/#execute-options) and returns the same [result](/docs/runner/workflows/#result). One runner can run any workflow of its document, as many times as you like; each run gets fresh state.

### Load options {#arazzo-runner-options}

Every option is a seam of a building block the runner wires:

| Option | Goes to | Meaning |
|---|---|---|
| `registry` | `DocumentRegistry` | The registry to load into. A new one by default. |
| `reference` | The registry's providers and the normalizers | How documents are retrieved. See [Document retrieval](#document-retrieval). |
| `httpClient` | `OpenAPIOperationExecutor` | Sends the requests. See [The HTTP client](/docs/runner/connecting-to-apis/#http-client). |
| `requestInterceptor` | `OpenAPIOperationExecutor` | Changes every request before it is sent. See [Authentication](/docs/runner/connecting-to-apis/#authentication). |
| `captureBodies` | `OpenAPIOperationExecutor` | Puts request and response bodies on the request events. See [Requests and bodies](/docs/runner/observability/#request-events). |
| `observer` | Every building block | Receives the run's events. See [Observing a run](/docs/runner/observability/#observability). |
| `sourceMap` | The registry's providers | Gives every `location` its range in the document. See [Document locations](/docs/runner/observability/#locations). |
| `maxSteps`, `maxWorkflowDepth`, `sleep`, `now`, `inputsValidator` | `WorkflowExecutor` | See [Constructor options](/docs/runner/workflows/#workflow-executor-options). `now` also stamps every event. |

```js
const runner = await ArazzoRunner.load(uri, {
  requestInterceptor: async (request) => {
    request.headers.Authorization = `Bearer ${await acquireToken()}`;
  },
});
```

`runner.document` is the loaded Arazzo document, and `runner.registry` the registry holding it and its source descriptions.

To see what a document offers before running it, call `listWorkflows()` on `runner.document`. It returns a `WorkflowDescriptor` for every workflow `execute` accepts, in document order:

```js
const runner = await ArazzoRunner.load('https://usearazzo.com/petstore-order.arazzo.yaml');

runner.document.listWorkflows();
// [
//   {
//     workflowId: 'authenticateAndOrderPet',
//     jsonPointer: '/workflows/0',
//     summary: 'Complete pet ordering workflow with authentication',
//     description: 'Authenticate user, discover available pets, place order, retrieve details, and return comprehensive order summary'
//   }
// ]
```

`jsonPointer` locates the workflow in the document. `summary` and `description` are there only when the document gives them as strings; `description` is the CommonMark as written. A workflow without a `workflowId` cannot be run, so it is not listed. The call reads the loaded document only: source descriptions are not loaded, and workflows of other Arazzo documents they point at are not listed.

A document that declares the same `workflowId` or `operationId` more than once is invalid, and the [validator](/docs/validator/) reports a duplicate `workflowId` as an error. The runner still loads such a document, so one from a third party stays usable, and the first occurrence wins: `execute` runs, and `listWorkflows` lists, the first workflow of a duplicated `workflowId`, and a step's `operationId` calls the first operation that declares it. To call a later one, address it by `operationPath`.

Steps that share a `stepId` within a workflow all run, in list order. A `goto` or `retry` naming that `stepId` lands on the first of them. `$steps.<stepId>` holds the most recent run, the same as when a `goto` back or a retry runs a step again. So a step between the two reads the first one's outputs, and anything after the second reads the second's. Every run records its outputs, so a later step with no `outputs` leaves `$steps.<stepId>.outputs` empty.

### One registry, one document {#arazzo-runner-registry}

A registry backs one entry document. Loading the same document into a registry again is fine; loading a different one throws `InvalidEntryDocumentError`:

```js
const registry = new DocumentRegistry();
await ArazzoRunner.load('https://usearazzo.com/petstore-order.arazzo.yaml', { registry });
await ArazzoRunner.load('https://usearazzo.com/petstore-order-broken.arazzo.yaml', { registry });
// InvalidEntryDocumentError: Document at "https://usearazzo.com/petstore-order-broken.arazzo.yaml"
// is not the entry document of the given registry
```

To bind a runner to a document you already loaded, use the constructor. It takes the load options above, with `document` and `registry` required, and throws `InvalidEntryDocumentError` unless `document` is the entry document of `registry`:

```js
const registry = new DocumentRegistry();
const document = await registry.acquireEntryDocument(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
);
const runner = new ArazzoRunner({ document, registry });
```

A document that is not Arazzo throws `InvalidEntryDocumentError` from `load`, and one that cannot be read or loaded throws `DocumentLoadError`, as they do from `acquireEntryDocument`.

### Document retrieval {#document-retrieval}

The runner has two HTTP stacks, kept apart on purpose. One calls the APIs while a workflow runs. The other retrieves the documents: the entry document, its source descriptions, and every externally referenced document.

| Behaviour | Calling APIs | Retrieving documents |
|---|---|---|
| Sent by | The [`httpClient`](/docs/runner/connecting-to-apis/#http-client), global `fetch` by default | The HTTP resolver of [ApiDOM reference](https://github.com/speclynx/apidom/tree/main/packages/apidom-reference#resolver-plugin-options), built on Axios |
| Configured with | `httpClient`, `requestInterceptor`, `executeOptions` | `reference` |
| Timeout | None. Cancel with a [`signal`](/docs/runner/workflows/#cancellation). | 15 seconds per document |
| Redirects | Followed, as `fetch` does | Up to five |
| Cache | None | Per process, see [The document cache](#retrieval-cache) |
| Local files | Not applicable | `.json`, `.yaml`, and `.yml` |

Nothing crosses from one column to the other. `reference` never applies to an API call, and `httpClient`, `requestInterceptor`, and `executeOptions` never apply to document retrieval. So credentials for an API cannot reach a host that only serves a document, and the other way round.

`reference` takes the `resolve` options of ApiDOM reference. Only `resolve` is passed on, whatever else the object carries. Its type is `ArazzoRunnerReferenceOptions`.

#### Resolver options {#retrieval-options}

The settings of the document stack live in `reference.resolve.resolverOpts`:

| Option | Default | Meaning |
|---|---|---|
| `timeout` | `15000` | Milliseconds to wait for one document. |
| `redirects` | `5` | The most redirects to follow. |
| `withCredentials` | `false` | Whether cross-site requests carry credentials. It matters in a browser only. |
| `axiosConfig` | none | An Axios request configuration, for headers, agents, a proxy, and request or response `interceptors`. |
| `fileAllowList` | `.json`, `.yaml`, `.yml` | Patterns a local file must match to be read. A list you pass replaces the default. |

```js
const runner = await ArazzoRunner.load(uri, {
  reference: {
    resolve: { resolverOpts: { timeout: 3000 } },
  },
});
```

A document that takes longer throws `DocumentLoadError` from `load`. To replace the resolvers themselves, pass `resolve.resolvers`, as [The document cache](#retrieval-cache) shows.

#### Documents behind a token {#protected-documents}

Add the header with a request interceptor of the document fetcher, and check the origin in it:

```js
const documents = 'https://specs.example.com';

const runner = await ArazzoRunner.load(`${documents}/orders.arazzo.yaml`, {
  reference: {
    resolve: {
      resolverOpts: {
        axiosConfig: {
          interceptors: {
            request: [
              (config) => {
                if (new URL(config.url).origin === documents) {
                  config.headers.Authorization = `Bearer ${token}`;
                }
                return config;
              },
            ],
          },
        },
      },
    },
  },
});
```

The origin check matters. Plain `axiosConfig.headers` are sent to every host a document or a reference points at.

Every fetch goes through these options: the entry document, the source descriptions, and the external references of a workflow's `inputs` or of an OpenAPI operation, which are fetched lazily during a run. Without them, a protected entry document throws `DocumentLoadError` from `load`, and the `cause` chain ends at the HTTP error.

#### Mutual TLS {#mutual-tls}

A client certificate is configured once per mechanism. Here the same certificate serves both:

```js
import https from 'node:https';
import { fetch, Agent } from 'undici';
import { ArazzoRunner } from '@usearazzo/runner';

const tls = { cert, key, ca };
const dispatcher = new Agent({ connect: tls });

const runner = await ArazzoRunner.load(uri, {
  // document retrieval
  reference: {
    resolve: { resolverOpts: { axiosConfig: { httpsAgent: new https.Agent(tls) } } },
  },
  // API calls
  httpClient: (request) => fetch(request.url, { ...request, dispatcher }),
});
```

Leave out `reference` and the documents do not load. Leave out `httpClient` and the documents load, but the first API call throws `ClientError`.

#### Credentials in errors {#retrieval-errors}

A failed download throws with the HTTP error on its `cause` chain, and that error carries the request configuration. Standard credentials in it are masked: the `Authorization`, `Proxy-Authorization`, and `Cookie` headers, `auth`, `password`, and the agents.

- A custom header is masked only when you list it in `axiosConfig.redact`.
- That list replaces the default one. Spread `HTTPResolverAxios.defaultRedact` into it to keep the defaults.
- Credentials embedded in a URL are not masked.

```js
import HTTPResolverAxios from '@speclynx/apidom-reference/resolve/resolvers/http-axios';

const axiosConfig = {
  headers: { 'X-Docs-Key': key },
  redact: [...HTTPResolverAxios.defaultRedact, 'x-docs-key'],
};
```

#### With your own registry {#retrieval-registry}

A registry you build is configured through its providers, and both need the options. Pass the same options to `load` as `reference` too:

```js
import {
  ArazzoRunner,
  DocumentRegistry,
  ArazzoDocumentRegistryProvider,
  OpenAPIDocumentRegistryProvider,
} from '@usearazzo/runner';

const resolve = { resolverOpts: { axiosConfig } };

const registry = new DocumentRegistry({
  providers: [
    new ArazzoDocumentRegistryProvider({ resolve }),
    new OpenAPIDocumentRegistryProvider({ resolve }),
  ],
});

const runner = await ArazzoRunner.load(uri, { registry, reference: { resolve } });
```

The providers load the entry document and the source descriptions. `reference` reaches the normalizers, which fetch external references. Without it, a workflow whose `inputs` reference a protected schema throws `NormalizationError` when it runs.

#### The document cache {#retrieval-cache}

Documents retrieved over HTTP are cached per process, by URL, for all registries. The cache holds the six most recent documents, each for two minutes. Within that time, a second runner that loads the same URL is served from the cache and sends no request, whatever its options are. Local files are not cached.

To keep a cache private, give the providers an HTTP resolver of their own in `resolve.resolvers`. That list replaces the default one, so include a file resolver if you load local documents. A file resolver reads only the files its `fileAllowList` matches:

```js
import FileResolver from '@speclynx/apidom-reference/resolve/resolvers/file';
import HTTPResolverAxios from '@speclynx/apidom-reference/resolve/resolvers/http-axios';

const resolve = {
  resolvers: [
    new FileResolver({ fileAllowList: [/\.json$/i, /\.ya?ml$/i] }),
    new HTTPResolverAxios({ axiosConfig }),
  ],
};
```

Give `resolve` to both providers of a registry, and to `load` as `reference`, as [above](#retrieval-registry).

## Four building blocks {#architecture}

`ArazzoRunner` wires these for you. Use them directly when you need to swap one, or to run a single step or operation on its own. Running a workflow is a pipeline of four parts, each with one job:

| Building block | Job |
|---|---|
| `DocumentRegistry` | Loads and caches the entry Arazzo document and its OpenAPI source descriptions, so each is fetched and parsed once. |
| `WorkflowExecutor` | Runs a workflow's steps in order, owns the run state, and acts on the control flow (`goto`, `retry`, `end`). |
| `StepExecutor` | Runs one step that calls an operation: finds the operation, resolves the step's inputs, evaluates its criteria and outputs, and picks the next action. |
| `OpenAPIOperationExecutor` | Runs one OpenAPI operation: builds the HTTP request, sends it through the HTTP client, and reads the response. |

<figure class="mb-6">
  <svg viewBox="0 0 720 470" role="img" aria-labelledby="arch-title arch-desc" class="w-full h-auto max-w-3xl mx-auto">
    <title id="arch-title">Runner architecture</title>
    <desc id="arch-desc">WorkflowExecutor calls StepExecutor, which calls OpenAPIOperationExecutor, which sends the built request through HTTPClient. DocumentRegistry supplies loaded documents to all three executors.</desc>
    <defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#6B7280"/>
      </marker>
      <marker id="arrow-dotted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#9CA3AF"/>
      </marker>
    </defs>
    <g font-family="ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif">
      <!-- main chain -->
      <g>
        <rect x="20" y="20" width="330" height="66" rx="8" fill="#F0F5E7" stroke="#3A6B1F" stroke-width="2"/>
        <text x="185" y="47" text-anchor="middle" font-size="15" font-weight="700" fill="#17210D">WorkflowExecutor</text>
        <text x="185" y="68" text-anchor="middle" font-size="12" fill="#4B5563">iterates steps &#183; owns state &#183; control flow</text>
      </g>
      <g>
        <rect x="20" y="140" width="330" height="66" rx="8" fill="#F0F5E7" stroke="#3A6B1F" stroke-width="2"/>
        <text x="185" y="167" text-anchor="middle" font-size="15" font-weight="700" fill="#17210D">StepExecutor</text>
        <text x="185" y="188" text-anchor="middle" font-size="12" fill="#4B5563">runs one Arazzo step</text>
      </g>
      <g>
        <rect x="20" y="260" width="330" height="66" rx="8" fill="#F0F5E7" stroke="#3A6B1F" stroke-width="2"/>
        <text x="185" y="287" text-anchor="middle" font-size="15" font-weight="700" fill="#17210D">OpenAPIOperationExecutor</text>
        <text x="185" y="308" text-anchor="middle" font-size="12" fill="#4B5563">builds request &#183; normalizes response</text>
      </g>
      <g>
        <rect x="20" y="380" width="330" height="66" rx="8" fill="#FFFFFF" stroke="#9CA3AF" stroke-width="2" stroke-dasharray="5 4"/>
        <text x="185" y="407" text-anchor="middle" font-size="15" font-weight="700" fill="#17210D">HTTPClient</text>
        <text x="185" y="428" text-anchor="middle" font-size="12" fill="#4B5563">sends it &#183; global fetch by default</text>
      </g>
      <!-- chain arrows -->
      <line x1="185" y1="86" x2="185" y2="134" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
      <text x="197" y="115" font-size="11" fill="#4B5563">execute step</text>
      <line x1="185" y1="206" x2="185" y2="254" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
      <text x="197" y="235" font-size="11" fill="#4B5563">execute OpenAPI operation</text>
      <line x1="185" y1="326" x2="185" y2="374" stroke="#6B7280" stroke-width="2" marker-end="url(#arrow)"/>
      <text x="197" y="355" font-size="11" fill="#4B5563">send the built request</text>
      <!-- registry -->
      <g>
        <path d="M 470 150 a 70 14 0 0 1 140 0 v 66 a 70 14 0 0 1 -140 0 z" fill="#3A6B1F"/>
        <ellipse cx="540" cy="150" rx="70" ry="14" fill="#6BA543"/>
        <text x="540" y="196" text-anchor="middle" font-size="14" font-weight="700" fill="#FFFFFF">DocumentRegistry</text>
        <text x="540" y="215" text-anchor="middle" font-size="11" fill="#E5EFD8">loads &#38; caches</text>
      </g>
      <!-- registry feeds each executor -->
      <path d="M 470 170 C 410 170 400 60 356 55" fill="none" stroke="#9CA3AF" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#arrow-dotted)"/>
      <path d="M 470 190 C 420 190 410 175 356 175" fill="none" stroke="#9CA3AF" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#arrow-dotted)"/>
      <path d="M 470 210 C 410 210 400 288 356 293" fill="none" stroke="#9CA3AF" stroke-width="1.5" stroke-dasharray="4 4" marker-end="url(#arrow-dotted)"/>
      <text x="540" y="255" text-anchor="middle" font-size="11" fill="#4B5563">supplies documents to all three</text>
    </g>
  </svg>
</figure>

`HTTPClient` is drawn dashed because it is the seam you are meant to replace.

You compose them bottom-up: the operation executor goes into the step executor, and the step executor goes into the workflow executor. Each takes its collaborator rather than building one, so you can drop a stub in at any level in tests.

Only `WorkflowExecutor` writes to the run state. The layers beneath it read the state and return what they found.

## DocumentRegistry {#document-registry}

```ts
new DocumentRegistry(options?: { providers?: DocumentRegistryProvider[]; observer?; now? })
```

Loads and caches Arazzo and OpenAPI documents. A source description that many steps use is fetched and parsed once.

```js
import { DocumentRegistry } from '@usearazzo/runner';

const registry = new DocumentRegistry();

// the entry Arazzo document: a path, a file: URL, or an http(s) URL
const document = await registry.acquireEntryDocument(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
);

// a source description, by name, as an absolute URI
const uri = document.resolveSourceDescriptionURI('petstoreAPI');
const openapi = await registry.acquire(uri);

registry.clear(); // drop every cached document
```

| Member | What it does |
|---|---|
| `acquireEntryDocument(uri)` | Loads the Arazzo document a run starts from. Throws `InvalidEntryDocumentError` when the document is not Arazzo, and `DocumentLoadError` when it cannot be read or loaded. |
| `acquire(uri)` | Loads any Arazzo or OpenAPI document, or returns the cached one. Throws `DocumentLoadError` when the document cannot be read or loaded. |
| `canLoad(type)` | Whether some provider loads source descriptions of that `type` (`'openapi'`, `'arazzo'`). Answered without fetching anything; a source with no `type` (`undefined`) is `true`. |
| `entryDocument` | The entry document, once acquired. |
| `clear()` | Drops every cached document. |

A relative path resolves against the working directory. The executors load each source description when a step, or an expression such as `$sourceDescriptions.petstoreAPI.getPetById`, first needs it, so you never have to acquire them yourself.

Each provider names the source description `type` it loads in `sourceDescriptionType`: `'openapi'` and `'arazzo'` for the built-in two. A custom provider that leaves it out may load a source of any type.

### $sourceDescriptions expressions {#source-description-expressions}

`$sourceDescriptions.<name>.<reference>` first looks `<reference>` up as an `operationId` or `workflowId` in the source's document, then as a field of the Source Description Object (`url`, `type`, and so on). The document is acquired from the registry: returned from its cache, or loaded.

| The source's document | `$sourceDescriptions.petstoreAPI.url` | `$sourceDescriptions.petstoreAPI.getPetById` |
|---|---|---|
| loads (cached or not) | the URL, unless the document has an `operationId` named `url` | the Operation Object |
| is of a `type` no provider loads (e.g. `asyncapi`) | the URL; nothing is fetched | `undefined`; nothing is fetched |
| cannot be loaded | the URL | throws the load error, usually `DocumentLoadError` |

When the document cannot be loaded, a reference other than a field throws rather than resolving to `undefined`, so a run that reads it stops with the error instead of sending a request built on a missing value.

An Arazzo document from the registry also answers `resolveSourceDescriptionURI(name)`, `resolveSourceDescriptionField(name, field)`, and `sourceDescriptionURIs()`. An OpenAPI document carries an `operationIndex`, which maps an `operationId` to its JSON Pointer (see [Without a workflow](/docs/runner/connecting-to-apis/#standalone)). Both serialize with `toJSON()` and `toYAML()`.

## Supported versions {#versions}

Arazzo documents:

- [Arazzo 1.1.0](https://spec.openapis.org/arazzo/v1.1.0)
- [Arazzo 1.0.1](https://spec.openapis.org/arazzo/v1.0.1)
- [Arazzo 1.0.0](https://spec.openapis.org/arazzo/v1.0.0)

OpenAPI documents, as source descriptions:

- [OpenAPI 3.2.x](https://spec.openapis.org/oas/v3.2.0)
- [OpenAPI 3.1.x](https://spec.openapis.org/oas/v3.1.2)
- [OpenAPI 3.0.x](https://spec.openapis.org/oas/v3.0.4)
- [OpenAPI 2.0](https://spec.openapis.org/oas/v2.0)

Arazzo documents are also accepted as source descriptions, for [workflows in other documents](/docs/runner/workflows/#cross-document). AsyncAPI source descriptions are not supported yet.

### Arazzo 1.1.0 features that do not run yet {#arazzo-1-1}

These pass validation, but the Runner does not support them. Some are ignored without an error, so the run can report `completed`. Check a workflow for them before you run it:

| Feature | What happens today |
|---|---|
| Selector Object in a parameter `value`, a `payload`, or a replacement `value` | No error. The object itself is sent instead of the value it selects |
| Selector Object in step or workflow `outputs` | The run stops with an error, after the requests before it were sent |
| `timeout` on a step | No error. The step waits for the response |
| `dependsOn` on a step | No error. Steps run in the order they are listed |
| A step that uses an output of a later step | No error. The step runs without the value |
| JSONPath or XPath `target` in `replacements` | The run stops with an error. Only a JSON Pointer works |
| `$self` as a runtime expression | The run stops with an error |
| `$self` as the document's base URI | No error. Relative URLs resolve against the place the document was loaded from |

`dependsOn` on a workflow works, and so do parameters on success and failure actions.

<!-- Old links into the single-page reference: send an anchor that moved to its new page -->
<script>
(function () {
  var moved = {"workflow-executor":"/docs/runner/workflows/","workflow-executor-options":"/docs/runner/workflows/","execute-options":"/docs/runner/workflows/","input-defaults":"/docs/runner/workflows/","input-validation":"/docs/runner/workflows/","source-options":"/docs/runner/connecting-to-apis/","result":"/docs/runner/workflows/","steps-without-success-criteria":"/docs/runner/workflows/","control-flow":"/docs/runner/workflows/","retry":"/docs/runner/workflows/","transfer":"/docs/runner/workflows/","action-parameters":"/docs/runner/workflows/","settled-status":"/docs/runner/workflows/","budgets":"/docs/runner/workflows/","composing":"/docs/runner/workflows/","sub-workflows":"/docs/runner/workflows/","depends-on":"/docs/runner/workflows/","cross-document":"/docs/runner/workflows/","inheritance":"/docs/runner/workflows/","cancellation":"/docs/runner/workflows/","observability":"/docs/runner/observability/","observer":"/docs/runner/observability/","events":"/docs/runner/observability/","request-events":"/docs/runner/observability/","redactor":"/docs/runner/observability/","locations":"/docs/runner/observability/","adapters":"/docs/runner/observability/","logging":"/docs/runner/observability/","stream":"/docs/runner/observability/","opentelemetry":"/docs/runner/observability/","instrument":"/docs/runner/observability/","step-executor":"/docs/runner/workflows/","request-body":"/docs/runner/workflows/","operation-executor":"/docs/runner/connecting-to-apis/","server":"/docs/runner/connecting-to-apis/","http-client":"/docs/runner/connecting-to-apis/","authentication":"/docs/runner/connecting-to-apis/","securities":"/docs/runner/connecting-to-apis/","request-interceptor":"/docs/runner/connecting-to-apis/","request-context":"/docs/runner/connecting-to-apis/","standalone":"/docs/runner/connecting-to-apis/","errors":"/docs/runner/errors/","criterion-error-reasons":"/docs/runner/errors/"};
  var base = '{{ site.baseurl }}';
  function follow() {
    var id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    if (Object.prototype.hasOwnProperty.call(moved, id) && !document.getElementById(id)) location.replace(base + moved[id] + location.hash);
  }
  follow();
  window.addEventListener('hashchange', follow);
})();
</script>
