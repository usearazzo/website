---
title: "Getting Started with UseArazzo"
description: "Validate an Arazzo workflow, see what it reports, and run it against a live API from the terminal and CI. Every command runs as pasted."
summary: "Validate an Arazzo workflow and run it against a live API, with commands you can paste as they are."
lead: "Validate an Arazzo workflow, see what is wrong with it, and run it against a live API. Five steps, about ten minutes, and every command runs as you paste it."
order: 1
featured: true
date: 2026-11-12
last_modified_at: 2026-12-31
image:
  path: /assets/images/guides/getting-started.png
  webp: /assets/images/guides/getting-started.webp
  width: 1200
  height: 630
  alt: "The UseArazzo Fork mark on the left, joined by a line to a play button in the middle and an open book on the right"
  caption: "Start here: one workflow, the whole toolkit."
answer:
  query: "How do I validate and run an Arazzo workflow?"
  text: "Run `npx @usearazzo/cli validate <document>` to check an Arazzo document, then `npx @usearazzo/cli run-workflow <document> -w <workflowId> --inputs '<json>'` to run one of its workflows against the live APIs it describes. The guide does both with a sample order workflow against the public Swagger Petstore, shows what validation reports for a broken copy, stops a bad document before the run with `validate ... && run-workflow ...`, and gates CI with the two commands as separate job steps. It needs Node.js 18 or newer."
  related:
    - /cli/
    - /docs/cli/
    - /runner/
toc:
  - id: validate
    title: 1. Validate a workflow
  - id: fix
    title: 2. Compare it with the fixed one
  - id: run
    title: 3. Run it against a live API
  - id: check-before-run
    title: 4. Check before you run
  - id: ci
    title: 5. Gate CI
  - id: next-steps
    title: Next steps
---

You have an OpenAPI description, and somewhere a script that calls a few of its operations in the right order. The script works until the API changes. Then it breaks quietly, and nobody notices until something downstream does.

An [Arazzo](https://spec.openapis.org/arazzo/latest.html) document describes the same sequence as data: which operations to call, in what order, and what to pass from one to the next. A document can be checked before it runs. UseArazzo is the toolkit that checks it and runs it.

This guide follows one workflow from a broken document to a run against a live API. Here is where it ends, the workflow run against a live API with every step accounted for:

```text
Summary
  Workflow  authenticateAndOrderPet completed
  Server    https://petstore3.swagger.io
  Steps     5 passed, 5 total
  Criteria  8 passed, 8 total
```

You need [Node.js](https://nodejs.org/) 18 or newer, and nothing else. `npx` fetches the CLI on first use, and the workflows live on this site, so every command below runs as you paste it.

Node.js 22.15 or newer is recommended. On an older one, npm may print `EBADENGINE` warnings before the first run. They are about packages the CLI depends on, and the command runs after them.

By the end you will have:

- seen two mistakes reported with their exact line and column,
- run a workflow against a live API from the terminal,
- seen why a workflow should be validated before it runs,
- a CI job that validates and runs the workflow on every push.

Do you use a coding agent? It can set up the CLI and validate the Arazzo documents your project already has. Paste this prompt:

```text
Read https://usearazzo.com/install.md and follow it in this project.
```

The agent changes none of your files and runs none of your workflows. It only runs the sample from this guide. Validating a document also downloads the API descriptions it names.

## Step 1: Validate a workflow {#validate}

The workflow is [`petstore-order-broken.arazzo.yaml`]({{ '/petstore-order-broken.arazzo.yaml' | relative_url }}). It logs in to the public [Swagger Petstore](https://petstore3.swagger.io/), finds an available pet, orders it, and checks the order. The Petstore's own OpenAPI description, listed under `sourceDescriptions`, says what each operation is.

As its name says, the file is broken. Let's ask the CLI what it thinks:

```bash
npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml
```

```text
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

Two problems, each with the line and column where it starts and ends. Lines and columns count from 1, so you can jump straight to them in your editor. The number in the third column is the rule's code. The [Validator reference]({{ '/docs/validator/#rules' | relative_url }}) lists every rule.

Here are the lines the report names:

```yaml
      - stepId: verify order
        description: Retrieve and validate the placed order to ensure successful processing
        operationId: getOrderById
        parameters:
          - name: orderId
            in: path
            value: $steps.placeOrder.output.orderId
```
{: .numbered data-start="126"}

- **Line 126, a warning:** a step ID with a space in it. Other parts of the workflow refer to a step as `$steps.<stepId>`, and a space cannot appear there.
- **Line 132, an error:** `output` where it should say `outputs`. One letter, and the expression no longer points at anything.

Because it found an error, the command exits with `1`. Keep that in mind for step 4.

Notice that nothing is wrong with the YAML. Any YAML loader reads this file without a complaint. The mistakes are in the Arazzo, and that is what `validate` checks.

## Step 2: Compare it with the fixed one {#fix}

[`petstore-order.arazzo.yaml`]({{ '/petstore-order.arazzo.yaml' | relative_url }}) is the same workflow with both mistakes fixed: the step is called `verifyOrderConfirmation`, and line 132 reads `$steps.placeOrder.outputs.orderId`. Run the same command on it:

```bash
npx @usearazzo/cli validate https://usearazzo.com/petstore-order.arazzo.yaml
```

```text
No problems found
```

This time the command exits with `0`.

## Step 3: Run it against a live API {#run}

A valid document is a good start. Now let's make the calls it describes. `-w` names the workflow to run, and `--inputs` gives it a username and a password, which the Petstore accepts whatever they are:

```bash
npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
```

```text
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order.arazzo.yaml

✔ Step loginUser  GET /user/login  (1209 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step findAvailablePets  GET /pet/findByStatus  (909 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/id != null

✔ Step placeOrder  POST /store/order  (152 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/id != null

✔ Step retrieveOrderedPetDetails  GET /pet/{petId}  (197 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step verifyOrderConfirmation  GET /store/order/{orderId}  (205 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/status == 'placed'

Summary
  Workflow  authenticateAndOrderPet completed
  Server    https://petstore3.swagger.io
  Steps     5 passed, 5 total
  Criteria  8 passed, 8 total
  Time      2693 ms
  Outputs   petName, petCategory, petId, orderId, orderStatus, orderQuantity
            not set: orderShipDate
```

What is happening here? Five real API calls went to the Petstore, one per step. Each step was judged by its own `successCriteria`, and the values a step kept were handed to the steps after it: the pet that `findAvailablePets` found is the pet `placeOrder` orders.

The last line lists the workflow's `outputs`. `orderShipDate` is not set because `shipDate` is an optional input, and we did not give one.

The command exits with `0` when the workflow completed or an `end` action ended it, `1` when it failed, and `2` when it could not run at all.

The Petstore is a public server that anyone can write to, so your pet and your timings will differ. If a step fails, someone probably changed the data under you. Run it again.

## Step 4: Check before you run {#check-before-run}

What happens if you run the broken workflow? Let's see:

```bash
npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order-broken.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
```

```text
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order-broken.arazzo.yaml

✔ Step loginUser  GET /user/login  (2272 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step findAvailablePets  GET /pet/findByStatus  (742 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/id != null

✔ Step placeOrder  POST /store/order  (115 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/id != null

✔ Step retrieveOrderedPetDetails  GET /pet/{petId}  (115 ms)
  │ success criteria  ✔ $statusCode == 200

✖ Step verify order  GET /store/order/{orderId}  (114 ms)
  │ success criteria  ✖ $statusCode == 200  got 400
  │                   ✖ $response.body#/status == 'placed'  got not set

Summary
  Workflow  authenticateAndOrderPet failed
  Server    https://petstore3.swagger.io
  Steps     4 passed, 1 failed, 5 total
  Criteria  6 passed, 2 failed, 8 total
  Time      3379 ms
  Outputs   petName, petCategory, petId, orderId, orderStatus, orderQuantity
            not set: orderShipDate
```

The run failed, and the command exits with `1`. But look at where it failed: at the last step, the one with the typo. By then `placeOrder` had already placed an order. On the Petstore that is harmless. On your own API, it is an order nobody wanted.

The mistake was in the document the whole time, and step 1 found it without a single API call. So let's validate first and run only when validation passes. The shell's `&&` does exactly that:

```bash
npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml && \
  npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order-broken.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
```

```text
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

`validate` exits with `1`, so `run-workflow` never starts and no API call is made. Point both commands at `petstore-order.arazzo.yaml` and you get `No problems found`, followed by the run from step 3.

## Step 5: Gate CI {#ci}

The terminal catches mistakes while you write. CI catches the ones that get committed anyway.

Both commands report through their exit code, and that is the whole CI story. Say your workflow lives in a GitHub repository as `workflows/petstore-order.arazzo.yaml`. Save this next to it as `.github/workflows/arazzo.yml`:

```yaml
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
      - name: Validate Arazzo workflows
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml
      - name: Run the order workflow
        run: >-
          npx @usearazzo/cli run-workflow workflows/petstore-order.arazzo.yaml
          -w authenticateAndOrderPet
          --inputs '{"username":"theUser","password":"12345"}'
```

A step that fails stops the job, so a document that does not validate never reaches the run. The paths are relative to the root of the repository. A real API wants real credentials: keep them in [GitHub secrets](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets), not in the workflow file. The [CLI reference]({{ '/docs/cli/' | relative_url }}) covers every option.

So there it is. One workflow, validated and run from the terminal and from CI.

## Next steps {#next-steps}

- The [CLI]({{ '/cli/' | relative_url }}) page shows what else `validate` and `run-workflow` do: JSON output, reports, servers, and a configuration file. Every flag is in the [CLI reference]({{ '/docs/cli/' | relative_url }}).
- Want the result as data in your own code? The [Runner]({{ '/runner/' | relative_url }}) page runs the same order workflow from JavaScript, and the [Validator]({{ '/validator/#code' | relative_url }}) page validates it first. [Servers]({{ '/docs/runner/connecting-to-apis/#server' | relative_url }}), [authentication]({{ '/docs/runner/connecting-to-apis/#authentication' | relative_url }}), and [retries]({{ '/docs/runner/workflows/#retry' | relative_url }}) are in the API reference.
- Does your workflow span several files? [Resolving Arazzo Documents]({{ '/docs/guides/arazzo-document-resolving/' | relative_url }}) explains what bundling and dereferencing do, and the [resolver reference]({{ '/docs/resolver/' | relative_url }}) shows how to do both from code.
- New to Arazzo itself? The [specification](https://spec.openapis.org/arazzo/latest.html) is short, and the [Ecosystem page]({{ '/ecosystem/' | relative_url }}) collects articles, videos, and examples.
- Stuck, or something here is wrong? Say so in [Discussions](https://github.com/orgs/usearazzo/discussions).
