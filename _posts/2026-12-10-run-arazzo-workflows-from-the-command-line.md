---
title: "Run Arazzo Workflows From the Command Line"
description: "A valid Arazzo workflow is not yet a working one. Now one command runs it against the real API and shows what happened at each step."
date: 2026-12-10
last_modified_at: 2026-12-22
update_summary: "The broken sample changed by one line, so its failed run now sets one more output. The note under [What does a failed run look like?](#what-does-a-failed-run-look-like) has the details."
image:
  path: /assets/images/blog/run-arazzo-workflows-from-the-command-line.png
  webp: /assets/images/blog/run-arazzo-workflows-from-the-command-line.webp
  width: 1200
  height: 630
  alt: "A dark terminal window outlined in bright green on a dark green ground, holding a prompt chevron and three step tiles joined by a line: two with check marks and the third with a play triangle"
  caption: "The Runner, wearing a terminal."
---

If you have an Arazzo document in your repository and you've never seen it run, this post was written just for you.

In October I wrote about [validating Arazzo documents from the command line]({{ '/blog/validate-arazzo-documents-from-the-command-line/' | relative_url }}). Well, back then a run meant writing code against the [Runner]({{ '/runner/' | relative_url }}) library. Not everybody who writes a workflow wants to write a script to try it.

So the question stayed open. The document is valid. Does it work?

## Is a valid workflow a working workflow?

Here is a workflow to try it on: [petstore-order.arazzo.yaml]({{ '/petstore-order.arazzo.yaml' | relative_url }}). It talks to the public Petstore in five steps. It logs in, finds an available pet, orders it, reads the pet's details, and checks the order.

Every command in this post takes its document by URL. So you can paste each one into a terminal and run it as it stands. Start with the Validator:

```text
$ npx @usearazzo/cli validate https://usearazzo.com/petstore-order.arazzo.yaml
No problems found
```

Good. Every step exists, and every runtime expression parses. But notice what that answer is about. It's about the **document**. It says nothing about the **API**. Will the Petstore accept the login? Does it answer with the fields the workflow reads? A validator reads documents. It can't ask the API.

## So how do I find out?

Ask the API. That's the job of the Runner, and now it has a command line too. The [UseArazzo CLI]({{ '/cli/' | relative_url }}) has a second command, `run-workflow`. It takes the document, the id of the workflow to run, and the workflow's inputs:

```text
$ npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order.arazzo.yaml

✔ Step loginUser  GET /user/login  (1311 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step findAvailablePets  GET /pet/findByStatus  (362 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/id != null

✔ Step placeOrder  POST /store/order  (118 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/id != null

✔ Step retrieveOrderedPetDetails  GET /pet/{petId}  (112 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step verifyOrderConfirmation  GET /store/order/{orderId}  (114 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/status == 'placed'

Summary
  Workflow  authenticateAndOrderPet completed
  Server    https://petstore3.swagger.io
  Steps     5 passed, 5 total
  Criteria  8 passed, 8 total
  Time      2036 ms
  Outputs   petName, petCategory, petId, orderId, orderStatus, orderQuantity
            not set: orderShipDate
```

There it is. No script, and nothing to install first: `npx` fetches the CLI on first use. Five requests went to a live API, and the workflow did what its description says.

## What does the run tell me?

More than pass or fail. Notice what each line gives you:

- **The step and its operation.** `placeOrder` became `POST /store/order`. You see the request the step really made.
- **Each success criterion.** One line per condition, with a check mark or a cross.
- **The summary.** The final status of the workflow, the server it called, the counts, and the time.
- **The outputs.** Which of the workflow's outputs were set, and which were not. `orderShipDate` is not set, because the run gave no shipping date.

## What does a failed run look like?

Let me show you. The same workflow has a sibling with a mistake in it, [petstore-order-broken.arazzo.yaml]({{ '/petstore-order-broken.arazzo.yaml' | relative_url }}). Run it the same way:

```text
$ npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order-broken.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order-broken.arazzo.yaml

✔ Step loginUser  GET /user/login  (1253 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step findAvailablePets  GET /pet/findByStatus  (455 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/id != null

✔ Step placeOrder  POST /store/order  (114 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/id != null

✔ Step retrieveOrderedPetDetails  GET /pet/{petId}  (143 ms)
  │ success criteria  ✔ $statusCode == 200

✖ Step verify order  GET /store/order/{orderId}  (114 ms)
  │ success criteria  ✖ $statusCode == 200  got 400
  │                   ✖ $response.body#/status == 'placed'  got not set

Summary
  Workflow  authenticateAndOrderPet failed
  Server    https://petstore3.swagger.io
  Steps     4 passed, 1 failed, 5 total
  Criteria  6 passed, 2 failed, 8 total
  Time      2097 ms
  Outputs   petName, petCategory, petId, orderId, orderQuantity
            not set: orderStatus, orderShipDate
```

*Update, 22 December 2026: `orderStatus` is now listed as set. The sample reads it from `placeOrder`, because the Validator started to report the old reference to a step that does not exist. Everything else in this run is the same.*

Four steps pass, and the last one fails. A failed criterion shows the value it got: the workflow expected `200`, and the Petstore said `400`.

But why `400`? The run can show the whole conversation with the API. Run the same command once more, with one more option at the end, `--verbose`. Now every step prints its full request and response:

```sh
npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order-broken.arazzo.yaml \
  -w authenticateAndOrderPet \
  --inputs '{"username":"theUser","password":"12345"}' \
  --verbose
```

That's a long output, because the Petstore lists every available pet. Here is the failed step from it, complete:

```text
✖ Step verify order  GET /store/order/{orderId}  (114 ms)
  │ Request
  │   GET https://petstore3.swagger.io/api/v3/store/order/%24steps.placeOrder.output.orderId
  │   accept: application/json, application/xml
  │
  │ Response  109 ms, 120 bytes
  │   400 Bad Request
  │   access-control-allow-headers: Content-Type, api_key, Authorization
  │   access-control-allow-methods: GET, POST, DELETE, PUT
  │   access-control-allow-origin: *
  │   access-control-expose-headers: Content-Disposition
  │   connection: keep-alive
  │   content-length: 120
  │   content-type: application/json
  │   date: Thu, 10 Dec 2026 08:07:37 GMT
  │   server: Jetty(9.4.53.v20231009)
  │
  │   {
  │     "code": 400,
  │     "message": "Input error: couldn't convert `$steps.placeOrder.output.orderId` to type `class java.lang.Long`"
  │   }
  │
  │ Success criteria
  │   ✖ $statusCode == 200  got 400
  │   ✖ $response.body#/status == 'placed'  got not set
  │
  │ not taken         failure action orderFailed: ✖ $statusCode == 500  got 400
  │                   failure action retryOnServiceUnavailable: ✖ $statusCode == 503  got 400
```

There it is, twice. Look at the request line. The step should have asked for the order by its id. Instead it sent the text of a runtime expression, `$steps.placeOrder.output.orderId`. And the Petstore says so in its own words: it couldn't convert that text to a number.

The expression says `output`. It should say `outputs`. One character.

Notice the last two lines as well. The workflow has two failure actions, one for `500` and one for `503`. The run shows that neither was taken, and why.

## Could I have known before the run?

Yes. Ask the Validator about the same document:

```text
$ npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

Line 132 is the expression from the failed request. The Validator found it without sending anything.

Now go back to the run with `--verbose` from the previous section, and scroll up to its third step:

```text
✔ Step placeOrder  POST /store/order  (115 ms)
  │ Request
  │   POST https://petstore3.swagger.io/api/v3/store/order
  │   Content-Type: application/json
  │   accept: application/json
  │
  │   {
  │     "petId": 4,
  │     "quantity": 1,
  │     "status": "placed",
  │     "complete": false
  │   }
  │
  │ Response  110 ms, 66 bytes
  │   200 OK
  │   access-control-allow-headers: Content-Type, api_key, Authorization
  │   access-control-allow-methods: GET, POST, DELETE, PUT
  │   access-control-allow-origin: *
  │   access-control-expose-headers: Content-Disposition
  │   connection: keep-alive
  │   content-length: 66
  │   content-type: application/json
  │   date: Thu, 10 Dec 2026 08:07:37 GMT
  │   server: Jetty(9.4.53.v20231009)
  │
  │   {
  │     "id": 0,
  │     "petId": 4,
  │     "quantity": 1,
  │     "status": "placed",
  │     "complete": false
  │   }
  │
  │ Success criteria
  │   ✔ $statusCode == 200
  │   ✔ $response.body#/id != null
```

`placeOrder` passed. The request carried an order, and the Petstore answered with the order it stored. So the run **placed a real order**, and only then found out that the workflow is broken.

`validate` is cheap and touches nothing. `run-workflow` sends real requests, and the API does real things with them. So validation goes first.

## Where does the run belong?

After the validation, in the same two places: your machine, and the pull request.

In a shell, that's one line. `validate` exits with `1` when it finds an error, so `&&` never starts the run:

```sh
npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml && \
  npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order-broken.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
```

Try it. You get the two problems, and no order is placed.

In the pull request, it's two CI steps. `run-workflow` exits with `0` when the workflow completed, and with `1` when it failed. So a failed workflow fails the step, and the pull request shows it. Here is a complete GitHub Actions workflow, for a repository that keeps the document in its `workflows` directory:

```yaml
# .github/workflows/arazzo.yml
name: Arazzo
on: [push, pull_request]
jobs:
  arazzo:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - name: Validate the workflow
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml
      - name: Run the workflow
        run: >-
          npx @usearazzo/cli run-workflow workflows/petstore-order.arazzo.yaml
          -w authenticateAndOrderPet
          --inputs '{"username":"theUser","password":"12345"}'
```

Now every change to the workflow gets validated and then tried against the API, before anybody merges it.

### A word on real requests

A run is not a simulation. The Petstore doesn't mind one more order. Your production API might. That's why the run in your pipeline should usually talk to a test or staging copy of the API. The `--server` option points the workflow there, without touching the document:

```sh
npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
  -w authenticateAndOrderPet \
  --inputs '{"username":"theUser","password":"12345"}' \
  --server https://petstore3.swagger.io/api/v3
```

Swap that URL for your own server. The [CLI reference]({{ '/docs/cli/#run-servers' | relative_url }}) covers it, along with [inputs]({{ '/docs/cli/#run-inputs' | relative_url }}), [the JSON result]({{ '/docs/cli/#run-output' | relative_url }}), and [how secrets are masked in the log]({{ '/docs/cli/#run-secrets' | relative_url }}).

## What can't a run tell me?

It's important to be honest about the edges here too. A run is **one path**. It takes one set of inputs, against one server, at one moment. A branch the run never entered is a branch nobody tried.

A green run means the workflow worked once. That's a lot more than a document that only reads well, and still less than a proof.

## Closing words

A workflow that validates isn't the same as a workflow that works, and only the API can tell the two apart. Asking it used to take a script. Now it takes one command. Run it on a workflow you've written, and tell me what the first run turned up in [Discussions](https://github.com/orgs/usearazzo/discussions).

To see every option of the command, start with the [CLI reference]({{ '/docs/cli/#run-workflow' | relative_url }}).
