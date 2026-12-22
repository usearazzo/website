---
title: "Can Your Arazzo Workflows Run Against OpenAPI 3.2?"
description: "Reading an OpenAPI 3.2 document is not the same as calling the API it describes. See what each 3.2 change means for a workflow step, with a real run."
date: 2026-12-15
last_modified_at: 2026-12-22
update_summary: "The Validator now looks up each `operationId` in the OpenAPI description, 3.2 included, since 1.0.1-alpha.50. The note under [A word on the rest of 3.2](#a-word-on-the-rest-of-32) has the details."
image:
  path: /assets/images/blog/can-your-arazzo-workflows-run-against-openapi-3-2.png
  webp: /assets/images/blog/can-your-arazzo-workflows-run-against-openapi-3-2.webp
  width: 1200
  height: 630
  alt: "The UseArazzo Fork mark joined by a line to a play button and then to a document sheet that reads OpenAPI 3.2, in bright green on a dark green ground"
  caption: "Reading an OpenAPI 3.2 description is one thing. Running against it is another."
---

If your API description has moved to OpenAPI 3.2, or is about to, this post was written just for you.

Moving a description from 3.1 to 3.2 looks like a small job. You change one line at the top of the file, and a tool that opened it before may open it still. Well, that's the problem. A tool that still opens the file tells you nothing about what it does with the new parts.

Let me show you what that looks like on a real run.

## What can go wrong when a description moves to 3.2?

Here is a workflow step. It sends a filter to an API:

```yaml
- stepId: listPets
  description: The whole query string is one parameter
  operationId: listPets
  parameters:
    - name: filter
      in: querystring
      value:
        status: available
        tags:
          - small
          - friendly
  successCriteria:
    - condition: $statusCode == 200
    - condition: $response.body#/args/status/0 == 'available'
    - condition: $response.body#/args/tags/1 == 'friendly'
```

The step comes from [echo.arazzo.yaml]({{ '/assets/blog/can-your-arazzo-workflows-run-against-openapi-3-2/echo.arazzo.yaml' | relative_url }}). The API it calls is [httpbingo.org](https://httpbingo.org/), a public service that answers every request with a description of what it received. Its description is [echo.openapi.yaml]({{ '/assets/blog/can-your-arazzo-workflows-run-against-openapi-3-2/echo.openapi.yaml' | relative_url }}), written in OpenAPI 3.2. Notice `in: querystring`. That's new in 3.2: the whole query string as one parameter.

I ran this step with a release of the UseArazzo toolkit from before it supported 3.2. That release could already open a 3.2 description. So the document loaded, the [Validator]({{ '/validator/' | relative_url }}) printed `No problems found`, and the run started. Here is the request the step sent:

```text
✖ Step listPets  GET /get  (138 ms)
  │ Request
  │   GET https://httpbingo.org/get
  │   accept: application/json
```

Look at the request line. There is no query string. The filter never left my machine.

And here is how the API answered:

```text
  │ Success criteria
  │   ✔ $statusCode == 200
  │   ✖ $response.body#/args/status/0 == 'available'  got not set
  │   ✖ $response.body#/args/tags/1 == 'friendly'  got not set
```

`200`. The API was happy. It received a request with no filter, which is a perfectly good request, and it answered it.

It's important to realize what saved this run. The step failed only because its criteria look into the response. Take the last two criteria away, and the step passes. A workflow that checks only the status code would have gone green here. Against a real API, that's an unfiltered answer reported as a success.

## Why did the filter disappear?

Because reading a description and building a request from it are two jobs. The first one had moved to 3.2. The second one hadn't. It didn't know what `in: querystring` means, so it left the parameter out.

Nothing about this is special to one toolkit. Any tool that does both jobs can have one move ahead of the other. And from the outside, you can't tell. There was no error at load time. There was only a different request on the wire.

So what else in 3.2 can go wrong this way? This release changes what an API call can be:

- **The `QUERY` method.** A search that carries its query in the request body, and is still safe to repeat.
- **Any other method.** A new field, `additionalOperations`, holds methods OpenAPI has no field for, such as `PURGE`.
- **The whole query string as one value.** The `in: querystring` parameter from the step above.
- **Responses that arrive as a stream.** JSON Lines, JSON text sequences, and Server-Sent Events, described one item at a time with `itemSchema`.

Notice what these four have in common. None of them is about documentation. Each one changes the request that goes out, or the response that comes back. A tool that only reads descriptions can ignore them. A tool that sends requests can't.

That's why "supports OpenAPI 3.2" can't be answered with a version number. It has to be answered once for each of the four.

## So does the workflow run now?

Yes. The step above is one of four in the workflow, one for each change in the list. Every command from here on takes its document by URL. So you can paste each one into a terminal and run it as it stands.

```text
$ npx @usearazzo/cli run-workflow https://usearazzo.com/assets/blog/can-your-arazzo-workflows-run-against-openapi-3-2/echo.arazzo.yaml \
    -w tourOpenAPI32
Running workflow tourOpenAPI32
from https://usearazzo.com/assets/blog/can-your-arazzo-workflows-run-against-openapi-3-2/echo.arazzo.yaml

✔ Step searchPets  QUERY /anything  (411 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/method == 'QUERY'
  │                   ✔ $response.body#/json/status == 'available'

✔ Step purgeCache  PURGE /anything  (139 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/method == 'PURGE'

✔ Step listPets  GET /get  (138 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/args/status/0 == 'available'
  │                   ✔ $response.body#/args/tags/1 == 'friendly'

✔ Step watchPets  GET /sse  (1144 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/2/event == 'ping'
  │                   ✔ $[?@.event == 'ping']

Summary
  Workflow  tourOpenAPI32 completed
  Server    https://httpbingo.org
  Steps     4 passed, 4 total
  Criteria  11 passed, 11 total
  Time      1836 ms
  Outputs   lastEvent
```

There it is. Four steps, and each one leans on a part of OpenAPI 3.2.

To see the requests themselves, add `--verbose` to the command:

```sh
npx @usearazzo/cli run-workflow https://usearazzo.com/assets/blog/can-your-arazzo-workflows-run-against-openapi-3-2/echo.arazzo.yaml \
  -w tourOpenAPI32 --verbose
```

The excerpts in the next sections come from that output.

The first step is the one change that gave me no trouble. In the description, `query` sits on the path next to `get` and `post`. The step names the operation by its `operationId`, and the method comes from the description. The older release sent `QUERY` correctly too. Let's go through the other three.

## What about a method OpenAPI has no field for?

On the older release, this step ended the run. No request went out:

```text
✖ Step purgeCache  (0 ms)
Error: Invalid operation pointer "/paths/~1anything/additionalOperations/PURGE": expected /paths/{path}/{method}
```

That's a loud failure. Nothing was sent, and the error says where. So what did the run trip over?

`PURGE` has no field of its own on a path. OpenAPI 3.2 puts such methods under `additionalOperations`, with the method as the key:

```yaml
    additionalOperations:
      PURGE:
        operationId: purgeCache
```

For the step, nothing changes. It still says `operationId: purgeCache`.

Now look at the error once more. The operation sits one level deeper than every operation before 3.2: `/paths/{path}/additionalOperations/{method}`. The older release expected `/paths/{path}/{method}` and gave up. A step that points at the operation by its place in the document, with `operationPath`, uses the same longer pointer.

With the current release, the request goes out:

```text
  │ Request
  │   PURGE https://httpbingo.org/anything
  │   accept: application/json
```

## How is a whole query string sent?

This is the step that lost its filter. Here is its request now:

```text
  │ Request
  │   GET https://httpbingo.org/get?status=available&tags=small&tags=friendly
  │   accept: application/json
```

The step gave an object. The description says how to write it down:

```yaml
parameters:
  - name: filter
    in: querystring
    content:
      application/x-www-form-urlencoded:
        schema:
          type: object
```

So the media type decides. Form data becomes fields, and an array is sent one item at a time, as OpenAPI 3.2 specifies. Notice `tags` twice in the request. A description that says `application/json` instead gets the object as JSON, percent-encoded as one value.

Now, what about the name? The step calls its parameter `filter`, and so does the description. Well, they don't have to agree. An operation can have only one `querystring` parameter, and Arazzo lets the step name it freely. I renamed the step's parameter to `anything`, and the same request went out.

## How do I check a response that arrives as a stream?

The last step asks for three Server-Sent Events. On the wire, they look like this:

```text
event: ping
data: {"id":0,"timestamp":1797335794050}

event: ping
data: {"id":1,"timestamp":1797335794551}
```

That is not JSON. The older release received it and could do nothing with it:

```text
  │   <binary body, 162 bytes>
  │
  │ Success criteria
  │   ✔ $statusCode == 200
  │   ✖ $response.body#/2/event == 'ping'  got not set
  │   ✖ $[?@.event == 'ping']  got "[body]"
```

Again a `200`, and again only the criteria noticed. So how does a criterion reach into a stream? OpenAPI 3.2 has the answer: a stream is an array of its items. The Runner reads it that way, and `$response.body` becomes:

```json
[
  {
    "event": "ping",
    "data": "{\"id\":0,\"timestamp\":1797335794050}"
  },
  {
    "event": "ping",
    "data": "{\"id\":1,\"timestamp\":1797335794551}"
  },
  {
    "event": "ping",
    "data": "{\"id\":2,\"timestamp\":1797335795052}"
  }
]
```

Notice `data`. An event's data is text, so it stays a string, even when the text is JSON.

Now every tool Arazzo has for a JSON body works on a stream. A JSON Pointer picks one event. A `jsonpath` criterion filters all of them:

```yaml
successCriteria:
  - condition: $response.body#/2/event == 'ping'
  - context: $response.body
    condition: $[?@.event == 'ping']
    type: jsonpath
outputs:
  lastEvent: $response.body#/2/data
```

The same goes for JSON Lines, NDJSON, and JSON text sequences: one array item for each line or record.

## A word on the rest of 3.2

Two more changes in 3.2 touch a run, and the sample has neither. A security requirement can name its scheme by URI, and you give the credential under that URI, written exactly as the document writes it. And a description with `$self` resolves its relative references against that address. The Runner handles both. The [Runner reference]({{ '/docs/runner/connecting-to-apis/#securities' | relative_url }}) has the details.

And the Validator? It needed no change. Its rules check the Arazzo document. That's also why it said `No problems found` before the failed run at the top. It was right. The workflow document was fine.

*Update, 22 December 2026: since 1.0.1-alpha.50 the Validator also reads the API description. It reports an `operationId` that the description does not have, in OpenAPI 3.2 documents too. For the workflow in this post it still prints `No problems found`.*

## What does not work yet?

One thing: **a stream is read whole.** The Runner waits for the response to end, then reads its items. A stream that never ends will not work as a step. Arazzo checks a step's criteria once, against a complete response, and it does not yet say how that applies to a stream. I opened [an issue on the Arazzo specification](https://github.com/OAI/Arazzo-Specification/issues/684) to settle it. The Runner's side of the question is [written down in the toolkit](https://github.com/usearazzo/arazzo-toolkit/issues/464).

The [compatibility table]({{ '/#compatibility' | relative_url }}) has every version of every format.

## Closing words

OpenAPI 3.2.0 and 3.2.1 descriptions now parse, resolve, validate, and run across the whole toolkit.

The filter at the top was lost without an error, and the API said `200`. So when your description moves to 3.2, don't stop at the status code. Look at the request that goes out. The run from this post is one command away, and `--verbose` shows every request and response.

To run a workflow of your own, start with the [getting started guide]({{ '/docs/guides/getting-started/' | relative_url }}). And if a 3.2 description of yours does something the Runner doesn't expect, [tell me about it](https://github.com/orgs/usearazzo/discussions).
