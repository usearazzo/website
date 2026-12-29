---
title: 'Connecting to APIs: @usearazzo/runner'
description: 'How @usearazzo/runner reaches each API: options per API, choosing the server, authentication, the HTTP client, and calling one operation without a workflow.'
permalink: /docs/runner/connecting-to-apis/
nav_title: Connecting to APIs
order: 3
date: 2026-10-25
last_modified_at: 2026-12-29
package:
  name: '@usearazzo/runner'
  npm: https://www.npmjs.com/package/@usearazzo/runner
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/runner
answer:
  query: "How do I set the server or credentials when running an Arazzo workflow?"
  text: "Pass `executeOptions` to `runner.execute(workflowId, { inputs, executeOptions })`, keyed by the name of each source description: `server` overrides where its requests go, and `securities` gives credentials for the security schemes its OpenAPI document declares. Credentials computed per request go through a `requestInterceptor`, and a custom `httpClient` on `OpenAPIOperationExecutor` replaces the global `fetch`. Arazzo is auth-agnostic, so credentials never live in the Arazzo document."
  related:
    - /runner/
    - /docs/runner/
    - /docs/cli/
toc:
- id: source-options
  title: Options per API
- id: operation-executor
  title: OpenAPIOperationExecutor
  children:
  - id: server
    title: Choosing the server
  - id: http-client
    title: The HTTP client
  - id: authentication
    title: Authentication
  - id: standalone
    title: Without a workflow
---

Settings for one API sit in its entry of [`executeOptions`](#source-options): its server, its server variables, and its credentials. Then `OpenAPIOperationExecutor`, which builds and sends each request, with the options that change how.

To point a workflow at a local or staging API, see [Choosing the server](#server). To add credentials, start with [Authentication](#authentication). The [Runner page](/runner/#authentication) walks through the same three options with an example each.

Workflow examples call `runner.execute` on a runner from [`ArazzoRunner.load`](/docs/runner/#arazzo-runner), with `inputs` as in [Run a workflow](/docs/runner/#quick-start). Examples that call `executor.execute(locator, ...)` use an `OpenAPIOperationExecutor` on its own, as [Without a workflow](#standalone) shows.

## Options per API {#source-options}

`executeOptions` is a map. Each key is the `name` of a source description in the entry Arazzo document. Each value holds the options for the API that source description points at, and reaches only the steps that call it:

```js
const result = await runner.execute('buyPet', {
  inputs,
  executeOptions: {
    petstoreAPI: {
      server: 'http://localhost:8080/api/v3',
      securities: { authorized: { api_key: 'KEY' } },
    },
    paymentsAPI: {
      securities: { authorized: { bearerAuth: 'TOKEN' } },
    },
  },
});
```

An entry takes the [execute options of the operation executor](#operation-executor). This is where the static settings of one API go: its [`server`](#server) and `serverVariables`, and its [credentials](#authentication).

An entry configures a source description name of the entry Arazzo document. A step that calls its API through that name gets the entry. A step that reaches the API's OpenAPI document any other way gets the one entry configuring that document. That covers a name without an entry, a name of another Arazzo document, and an `operationPath` with a literal URL. So:

- An API without an entry gets no options.
- Two APIs that name a security scheme alike never see each other's credentials.
- Two source descriptions pointing at the same OpenAPI document, one API used with two accounts say, take an entry each and get their own options.
- A second name for a document gets the entry of the first, as long as it has none of its own.
- A workflow of another Arazzo document that calls the same OpenAPI document gets the entry too, whatever name that document uses for it.
- A nested Arazzo document that reuses the name for a different document gets nothing.
- An OpenAPI document that only a nested Arazzo document declares has no name here. Declare it in the entry document's `sourceDescriptions`, or use a [`requestInterceptor`](#request-interceptor), which can pick out its requests by [source description](#request-context).

When a step falls back to a document that several entries configure, nothing says which entry applies. That step throws `ExecutionError` with reason `ambiguous-execute-options`, and the steps before it have already run. Give the name the step uses an entry of its own.

A mistake in the map throws `ExecutionError` before the first request:

| Mistake | `reason` |
|---|---|
| A key names no source description of the entry document | `source-description-not-found` |
| A key names an Arazzo source description | `source-description-not-openapi` |
| An entry is not an object | `unknown-execute-option` |

The first row is also what a flat bag such as `{ server: '...' }` gets: `server` is read as a source description name.

A `signal` in an entry is dropped. Cancel a run with the [`signal`](/docs/runner/workflows/#cancellation) option.

## OpenAPIOperationExecutor {#operation-executor}

```ts
new OpenAPIOperationExecutor(options?: OpenAPIOperationExecutorOptions)
executor.execute(locator: { document; jsonPointer; sourceDescription? }, options?): Promise<OpenAPIOperationResponse>
```

Runs one OpenAPI operation and returns its response. It knows nothing about Arazzo: it does not find operations or resolve expressions. Given the operation's document and JSON Pointer, it:

1. **builds** the HTTP request: parameter serialization (`style`, `explode`), security, and the server, for OpenAPI 2.0 through 3.2, including 3.2's `query` method and the methods under `additionalOperations`;
2. **sends** it through the HTTP client (global `fetch` by default);
3. **reads** the `Response` by its content type into an `OpenAPIOperationResponse`, which is what `$response.*` and criteria see.

| Constructor option | Meaning |
|---|---|
| `httpClient` | Sends the request. See [The HTTP client](#http-client). |
| `requestInterceptor` | Changes every request before it is sent. See [Authentication](#authentication). |
| `observer`, `now` | Receives the `openapi:operation:*` events, stamped by `now`. See [Observing a run](/docs/runner/observability/#observability). |
| `captureBodies` | Puts the bodies on the request events. Off by default. See [Requests and bodies](/docs/runner/observability/#request-events). |
| `responseNormalizer`, `operationExtractor`, `operationNormalizer`, `documentAssembler` | Replace one stage of the pipeline. Rarely needed. |

| Execute option | Meaning |
|---|---|
| `parameters` | Parameter values, by name. |
| `requestBody`, `requestContentType` | The body and its media type. |
| `responseContentType` | Sent as `Accept`. Defaults to the media types of the operation's 2xx responses. |
| `server`, `serverVariables` | Where the request goes. See [Choosing the server](#server). |
| `securities` | Credentials for the security schemes the document declares. See [Authentication](#securities). |
| `requestInterceptor` | Changes this request, after the constructor's interceptor. |
| `step` | The Arazzo step the request is for, `{ stepId, workflowId? }`, handed to the interceptors. The step executor sets it. |
| `signal` | An `AbortSignal`. |

The response has `status`, `statusText`, `ok`, `url`, `headers`, and `body`. `body` is the content parsed by its media type, which is what `$response.body` reads. A sequential media type, as OpenAPI 3.2 calls it, is read whole into the array of its items: one JSON value per line for JSON Lines and NDJSON (`application/jsonl`, `application/x-ndjson`), one per record for a JSON text sequence (`application/json-seq`, `+json-seq`), and one object per Server-Sent Event for `text/event-stream`, with `data` and, when sent, `event`, `id` and `retry`. A record that is not valid JSON is skipped. The response is read once it is complete, not item by item. The content itself is read with `text()`, `blob()`, and `bytes()`, named after the `fetch` `Response` methods but synchronous. They return empty values when the response has no body, as with `204` or `304`. `bytes()` and `blob()` always return the bytes the server sent, in any charset. Header values stay strings, as the server sent them. A repeated header, `Set-Cookie` included, is joined with `", "`. `response.request` is the request **as it was sent**: final URL, method, headers, and body. That is what `$url`, `$method`, and `$request.*` read.

`requestContentType` is matched against the operation's declared media types ignoring case and parameters, and a declared range covers a concrete type: `application/json; charset=utf-8` matches `application/json` and `*/*`. The form types, `application/x-www-form-urlencoded` and `multipart/form-data`, must be declared exactly, since they decide how the body is encoded. A media type that matches nothing throws a `ClientError` instead of sending a wrongly encoded body. Swagger 2.0, which has no request body object, takes the body as its `body` or `formData` parameter.

### Choosing the server {#server}

By default a request goes to the first server the operation declares. For Swagger 2.0 that is `schemes`, `host`, and `basePath`. A relative server resolves against the URL the document was loaded from, so a document from `https://petstore3.swagger.io/api/v3/openapi.json` that declares `/api/v3` needs no configuration.

`server` does two jobs:

```js
// selection: the value matches a declared server, so its variable defaults
// come along and only the ones you name change
await executor.execute(locator, {
  server: 'https://{region}.example.com/{basePath}', // the template, as declared
  serverVariables: { region: 'us' }, // basePath keeps its default
});

// override: the value matches nothing declared, so it is the base URL
await executor.execute(locator, { server: 'http://localhost:8080/api/v3' });
```

There is no silent fallback. A `server` that matches nothing declared is never swapped for the first declared one, so a typo fails at the network instead of reaching the wrong host. An override replaces the base path too, so include it (`/api/v3`). Overrides work on Swagger 2.0; selection and `serverVariables` are OpenAPI 3.x only. For a document loaded from disk with relative servers, pass an absolute `server`.

In a workflow, pass `server` in the API's entry of `executeOptions`, and it applies to every step that calls that API. See [Options per API](#source-options).

### The HTTP client {#http-client}

The HTTP client is a function from the built request to a WHATWG `Response`:

```ts
type HTTPClient = (request: OpenAPIOperationRequest) => Promise<Response>;
```

The default, `httpClientFetch`, is one line: `(request) => fetch(request.url, request)`. Any HTTP stack drops in:

```js
import { fetch, Agent } from 'undici';
import { OpenAPIOperationExecutor } from '@usearazzo/runner';

// undici with a dispatcher global fetch cannot take:
// connection pooling, a proxy, client certificates
const dispatcher = new Agent({ connections: 128, keepAliveTimeout: 60_000 });

const pooledExecutor = new OpenAPIOperationExecutor({
  httpClient: (request) => fetch(request.url, { ...request, dispatcher }),
});

// canned responses in a test: no network
const offlineExecutor = new OpenAPIOperationExecutor({
  httpClient: async () =>
    new Response('[{"id":1,"status":"available"}]', {
      status: 200,
      headers: { 'content-type': 'application/json' },
    }),
});
```

A client you write has four rules to follow:

- **Resolve with a `Response` for every HTTP status.** A 404 or a 500 is a valid outcome for a step's `successCriteria` to judge, not an error.
- **Throw only when the request could not be made.** The executor wraps the error in a `ClientError`, with the original as `cause`.
- **Honor `request.signal`** when it is present, so a cancelled run cancels the request.
- **Encode a `FormData` body** as `multipart/form-data` and set the `Content-Type` with its boundary, as `fetch` does. The executor removes the request's own multipart `Content-Type` for such a body, since only the encoder knows the boundary.

The response is read on the executor's side of the client, so `$response.body` means the same thing whichever client you plug in. A client that only adds behaviour around the request can call `httpClientFetch` instead of reimplementing it.

The client is also where credentials of the connection go: a client certificate or an authenticating proxy. They never appear in a request, so `securities` and interceptors cannot carry them. See [Authentication](#authentication). [Mutual TLS](/docs/runner/#mutual-tls) shows a client that presents a certificate.

#### Redirects {#redirects}

The default client follows redirects as `fetch` does. When a redirect leads to another origin (another scheme, host, or port), `fetch` drops `Authorization` and `Cookie`, but other headers are sent there, including an API key in a header such as `X-Api-Key`. Older Node.js releases, such as 18.17, send `Cookie` as well. The body is sent too, unless the redirect turns the request into a `GET`: a `303` does, and so does a `301` or `302` that answers a `POST`.

To keep a request from being redirected, set `redirect` in a [request interceptor](#request-interceptor):

```js
const executor = new OpenAPIOperationExecutor({
  requestInterceptor: (request) => {
    request.redirect = 'manual';
    return request;
  },
});
```

With `'manual'`, the step gets the `3xx` response itself, so its `successCriteria` can check `$statusCode`, and its `outputs` can take the new address from `$response.header.Location`. With `'error'`, a redirect throws a `ClientError`, which stops the run.

In a browser, `'manual'` hides the status and the address of the redirect. Use `'error'` there.

With the CLI, set the interceptor under `runner.execute.executeOptions` in a JavaScript [configuration file](/docs/cli/#config-shape), in the entry of the API.

### Authentication {#authentication}

Arazzo says nothing about credentials, so they come from outside the workflow. There are three places to put them. Start with the first, and fall back to the next when it cannot express what you need:

1. [**`securities`**](#securities), for static credentials of the security schemes an OpenAPI document declares.
2. [**`requestInterceptor`**](#request-interceptor), for credentials computed per request, and for anything `securities` cannot express.
3. [**Custom HTTP client**](#http-client), for credentials that belong to the connection and never appear in a request: a client certificate (mutual TLS) or an authenticating proxy.

The three combine. Credentials from `securities` are already on the request when an interceptor sees it, and the client sends what the interceptors leave.

The runner runs no OAuth flow. You supply the tokens.

Credentials for an API never reach document retrieval. Documents behind a token or a client certificate are configured separately, see [Document retrieval](/docs/runner/#document-retrieval).

#### securities {#securities}

`securities` is an execute option: `{ authorized: { <scheme name>: <credential> } }`. The names are the keys of the operation's security requirements: the ones under `components.securitySchemes` in the API's OpenAPI document (`securityDefinitions` in OpenAPI 2.0), or, in OpenAPI 3.2, the URI a requirement names a Security Scheme Object by, such as `auth.yaml#/components/securitySchemes/apiKey`, written exactly as the document writes it. A scheme defined as a Reference Object, or in another document through such a URI, is followed. In a workflow, it goes in the API's entry of [`executeOptions`](#source-options):

```js
await runner.execute('buyPet', {
  inputs,
  executeOptions: {
    petstoreAPI: {
      securities: { authorized: { api_key: 'KEY' } },
    },
    paymentsAPI: {
      securities: {
        authorized: {
          bearerAuth: 'TOKEN',
          basicAuth: { username: 'user', password: 'pass' },
        },
      },
    },
  },
});
```

The form of a credential depends on its scheme:

| Scheme | Credential |
|---|---|
| `apiKey` | The key as a string, or `{ value }`. It goes in the header, query, or cookie the scheme names. |
| `http` with `bearer` | The token as a string, or `{ value }`. |
| `http` with `basic` | `{ username, password }`. |
| `oauth2`, `openIdConnect` | `{ token: { access_token, token_type? } }`. `token_type` defaults to `Bearer`. |

Each credential is applied only to the operations that require its scheme. An operation with `security: []` gets none.

A credential for a requirement whose scheme the document does not declare, or whose OpenAPI 3.2 URI resolves to no Security Scheme Object, throws a `ClientError` before anything is sent. A requirement like that without a credential is left out, since `security` lists alternatives and another may apply. Nothing else checks a credential against its scheme: a scheme name no requirement uses sends the request without the credential, a wrong form sends a broken one, and either way the API answers `401`.

#### requestInterceptor {#request-interceptor}

A `requestInterceptor` runs after the request is built and before it is sent. It may be async, and it may change the request or return a new one:

```js
const executor = new OpenAPIOperationExecutor({
  requestInterceptor: async (request) => {
    request.headers.Authorization = `Bearer ${await acquireToken()}`;
  },
});
```

It sets headers directly, so it works however the OpenAPI document declares its security schemes, or if it declares none. A `requestInterceptor` in the execute options runs after this one.

In a workflow, an interceptor given to `ArazzoRunner.load` sees every request. One inside an API's entry of [`executeOptions`](#source-options) sees only the requests to that API.

Interceptors run after the body is serialized, so a plain-object body is already a JSON string and a signature covers the exact bytes sent. They run before the request is recorded for `$request.*` and handed to the HTTP client.

An interceptor can build a multipart body of its own. Set `request.body` to it and `Content-Type` to `multipart/form-data; boundary=<yours>`, and both are sent as they are. While the body is still the `FormData` the runner built, a multipart `Content-Type` is removed, boundary or not, and the [HTTP client](#http-client) sets one that matches the body.

##### The request context {#request-context}

An interceptor gets a second argument that says what the request is for. Use it to change the requests of one step, one operation, or one source description, without matching on the URL:

```js
const runner = await ArazzoRunner.load(
  'https://usearazzo.com/petstore-order.arazzo.yaml',
  {
    requestInterceptor: (request, ctx) => {
      if (ctx.step?.stepId === 'placeOrder') {
        request.headers['Idempotency-Key'] = crypto.randomUUID();
      }
    },
  },
);
```

For the `loginUser` step of the [sample workflow](/docs/runner/#quick-start), `ctx` is:

```json
{
  "operation": {
    "documentURI": "https://petstore3.swagger.io/api/v3/openapi.json",
    "jsonPointer": "/paths/~1user~1login/get",
    "operationId": "loginUser",
    "sourceDescription": {
      "name": "petstoreAPI",
      "documentURI": "https://usearazzo.com/petstore-order.arazzo.yaml"
    }
  },
  "step": { "workflowId": "authenticateAndOrderPet", "stepId": "loginUser" }
}
```

| Field | Meaning |
|---|---|
| `operation.documentURI`, `operation.jsonPointer` | The operation: its OpenAPI document and where it is in it. Always present. |
| `operation.operationId` | The `operationId` the OpenAPI document declares. Absent when it declares none. |
| `operation.sourceDescription` | The source description the step reached the operation through: its `name`, and the `documentURI` of the Arazzo document that declares it. Names belong to the document that declares them, so the pair tells an entry document's `petstoreAPI` from a nested document's own. Absent for an `operationPath` with a literal URL. |
| `step` | `{ stepId, workflowId }` of the step the request is for. |

Where a field is missing, it is left out rather than set to `undefined`. Which fields arrive depends on what sends the request:

| Called through | `operation` | `step` |
|---|---|---|
| `ArazzoRunner`, `WorkflowExecutor` | ✓ | `stepId` and `workflowId` |
| `StepExecutor` on its own | ✓ | `stepId`, and `workflowId` if you pass one |
| `OpenAPIOperationExecutor` on its own | ✓, without `sourceDescription` unless the locator carries one | only if you pass `step` in the execute options |

Two source descriptions can point at the same OpenAPI document, one API used with two accounts, say. Their requests share a `documentURI` and a `jsonPointer`, so `sourceDescription.name` is the only field that tells them apart.

Interceptors that take one argument keep working.

`request.headers` is a plain object, and the case of a header name in it can differ. For an OpenAPI 2.0 document, credentials from `securities` arrive under lower-case `authorization`. So:

- Match header names case-insensitively.
- Delete the existing key before you replace a header. The same header under two spellings is sent as one header with both values.

Change requests here rather than in a custom HTTP client. The runner records `response.request` after the interceptors run and before the client is called, so only interceptor changes show up in `$request.*` and the trace.

### Without a workflow {#standalone}

The operation executor works on its own, with an OpenAPI document and an `operationId`. The document's `operationIndex` maps the `operationId` to the JSON Pointer the executor needs:

```js
import { DocumentRegistry, OpenAPIOperationExecutor } from '@usearazzo/runner';

const registry = new DocumentRegistry();
const openapi = await registry.acquire('https://petstore3.swagger.io/api/v3/openapi.json');

const locator = {
  document: openapi,
  jsonPointer: openapi.operationIndex.get('getPetById'),
};

const executor = new OpenAPIOperationExecutor();
const response = await executor.execute(locator, { parameters: { petId: 1 } });

console.log(response.status, response.headers['content-type']);
console.log(response.request.method, response.request.url);
```

```text
200 application/json
GET https://petstore3.swagger.io/api/v3/pet/1
```

A response with a non-2xx status comes back like any other: a missing pet gives `404` with `ok: false`. Whether that counts as success is a step's `successCriteria` to judge. What throws is an operation that cannot be found, an unsupported OpenAPI version, a request that cannot be built (a required parameter is missing), and a transport failure. The last two are `ClientError`s.

