---
title: "Arazzo CLI Reference: @usearazzo/cli"
description: "Validate Arazzo documents and run their workflows from the terminal and CI. Every command, option, output, exit code, and setting of @usearazzo/cli."
lead: "Validate Arazzo documents and run their workflows against live APIs, from your terminal or CI pipeline. Every command, option, output format, exit code, and configuration setting of @usearazzo/cli."
date: 2026-10-10
last_modified_at: 2026-12-29
package:
  name: "@usearazzo/cli"
  npm: https://www.npmjs.com/package/@usearazzo/cli
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/cli
answer:
  query: "How do I validate an Arazzo document or run a workflow from the command line?"
  text: "Use `@usearazzo/cli`: `npx @usearazzo/cli validate <document>` checks a file or URL and exits 1 when a problem at or above `--fail-severity` is found; `npx @usearazzo/cli run-workflow <document> -w <workflowId> --inputs <json|file>` runs a workflow and exits 0 when it completed or ended, 1 when it failed, 2 when it could not run. Options cover output formats (stylish, JSON), servers, timeouts, and a configuration file."
  related:
    - /cli/
    - /docs/validator/
    - /docs/runner/
toc:
  - id: install
    title: Installation
  - id: usage
    title: Usage
  - group: Commands
  - id: validate
    title: validate
    code: true
    children:
      - id: validate-input
        title: The document
      - id: validate-options
        title: Options
      - id: stylish
        title: Stylish output
      - id: json
        title: JSON output
      - id: report-files
        title: Report files
      - id: exit-codes
        title: Exit codes
      - id: fail-severity
        title: Choosing what fails
      - id: errors
        title: Errors
  - id: run-workflow
    title: run-workflow
    code: true
    children:
      - id: run-inputs
        title: Inputs
      - id: run-servers
        title: Servers
      - id: run-options
        title: Options
      - id: run-output
        title: Output
      - id: run-secrets
        title: Secrets
      - id: run-exit-codes
        title: Exit codes
  - group: General
  - id: config
    title: Configuration file
    children:
      - id: config-discovery
        title: Where it is found
      - id: config-shape
        title: What it holds
      - id: config-javascript
        title: JavaScript configuration
      - id: config-js-off
        title: Turning it off
      - id: config-precedence
        title: Precedence
  - id: ci
    title: Running in CI
  - id: versions
    title: Supported versions
---

`@usearazzo/cli` puts the toolkit behind one binary, `usearazzo`, with two commands:

- [`validate`](#validate) is a thin wrapper around [`@usearazzo/validator`](/docs/validator/): it checks an Arazzo document and prints every problem with the location that caused it. The checks, the rule codes, and their messages are the Validator's, so its [Rules](/docs/validator/#rules) section is the list of what `validate` can report.
- [`run-workflow`](#run-workflow) is a thin wrapper around [`@usearazzo/runner`](/docs/runner/): it runs one workflow against its APIs and prints what happened at each step.

## Installation {#install}

The CLI requires Node.js 18 or newer, and 22.15 or newer is recommended.

```sh
npm install --global @usearazzo/cli
```

Or run it without installing:

```sh
npx @usearazzo/cli validate https://usearazzo.com/petstore-order.arazzo.yaml
```

Both commands work on every supported version. A newer Node.js adds two details:

| From Node.js | You also get |
|---|---|
| 20.10 | The [live line](#run-progress) that shows the current step while a workflow runs. |
| 22.15 (on the 23 line, 23.5) | [A JavaScript configuration](#config-javascript) can import `@usearazzo/*`, `@hyperjump/json-schema`, and `@hyperjump/json-schema-errors` without your project installing them. |

On an older version than the recommended one, npm may print `EBADENGINE` warnings about packages the CLI depends on. The command runs after them, unless npm is set to `engine-strict`. On a Node.js older than 18, the CLI says so and exits with `2`:

```text
Error: usearazzo needs Node.js 18 or newer (this is 16.20.2); upgrade Node.js
```

The package is pre-1.0: the version documented here is an alpha, and options and output may still change before the stable release.

## Usage {#usage}

```text
usearazzo [options] [command]
```

| Option | Description |
|---|---|
| `-V, --version` | Print the version number. |
| `--no-color` | Turn colour off. `NO_COLOR` does the same. |
| `--no-banner` | Do not print the banner. `USEARAZZO_BANNER=false` does the same. |
| `-h, --help` | Print help. `usearazzo validate --help` prints the help of one command. |

| Command | Description |
|---|---|
| `validate [options] <document>` | Validate and lint an Arazzo document. |
| `run-workflow [options] <document>` | Run a workflow of an Arazzo document against its APIs. |
| `help [command]` | Print help for a command. |

Running `usearazzo` with no command prints the help and exits with `2`.

## validate {#validate}

```text
usearazzo validate [options] <document>
```

Here is part of [`petstore-order-broken.arazzo.yaml`](/petstore-order-broken.arazzo.yaml), a workflow that logs in to the Petstore and orders a pet. The step ID on line 126 has a space in it, and the runtime expression on line 132 says `output` where it means `outputs`:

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

And here is what `validate` makes of it:

```text
$ usearazzo validate https://usearazzo.com/petstore-order-broken.arazzo.yaml
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

The command exits with `1`, because the document has an error. The fixed workflow, [`petstore-order.arazzo.yaml`](/petstore-order.arazzo.yaml), prints `No problems found` and exits with `0`.

### The document {#validate-input}

`<document>` is one of:

- a path, absolute or relative to the current working directory
- a `file:` URI, such as `file:///home/you/petstore-order.arazzo.yaml`
- an HTTP or HTTPS URL

A local file must end in `.json`, `.yaml`, or `.yml`. Whether it is JSON or YAML is read from the content.

The source descriptions the document names are fetched and parsed too, unless the [configuration file](#config-shape) turns that off. No rule checks them yet, so a missing or broken source description produces no problem. The [Validator reference](/docs/validator/#parse-context) has the details.

### Options {#validate-options}

| Option | Default | Description |
|---|---|---|
| `-f, --format <format[=file]>` | `stylish` | Output format: [`stylish`](#stylish) or [`json`](#json). Alone, it is what stdout shows. With `=file`, it is written to that [file](#report-files) as well. Repeatable. |
| `--json` | | Shorthand for `--format json`. |
| `-c, --config <file>` | see [below](#config-discovery) | The [configuration file](#config) to use, relative to the current working directory. Its extension decides how it is loaded: `.js`, `.mjs`, and `.cjs` as JavaScript, anything else as YAML or JSON. |
| `--no-js-config` | | Do not load a [JavaScript configuration file](#config-js-off). `USEARAZZO_JS_CONFIG=false` does the same. |
| `--json-schema-validation` | off | Also check the document against the Arazzo JSON Schema for its version. |
| `--max-problems <n>` | all | Report at most `n` problems, a positive integer. The exit code still counts all of them. |
| `--fail-severity <severity>` | `error` | Lowest severity that fails the command: `error`, `warning`, `info`, or `hint`. See [Choosing what fails](#fail-severity). |

JSON Schema validation is off by default because the rules already report most of what it finds, so turning it on mostly doubles the output. The [Validator reference](/docs/validator/#validation-context) shows what it adds.

### Stylish output {#stylish}

The default format prints the document's name, one row per problem, and a summary. Problems are sorted by line, then column, then severity.

```text
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

Each row has four columns:

| Column | Example | What it is |
|---|---|---|
| Location | `126:17-126:29` | Where the problem starts and ends, as `line:column`. Both count from 1, the way editors show them. A problem that starts and ends at the same spot prints one `line:column`. |
| Severity | `warning` | `error`, `warning`, `info`, or `hint`. |
| Code | `9050102` | Usually the rule's numeric code, listed in the [Validator's rules](/docs/validator/#rules). `json-schema` for a problem found by JSON Schema validation. Empty for a YAML or JSON syntax error, whose code is `0`. |
| Message | | What is wrong. |

The summary starts with `✖` when there is at least one error and `⚠` otherwise. With `--max-problems`, a last line says how many were left out:

```text
$ usearazzo validate https://usearazzo.com/petstore-order-broken.arazzo.yaml --max-problems 1
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+

⚠ 1 problem (1 warning)
(showing 1 of 2 problems)
```

The summary counts only the rows shown, but the command still exits with `1`: the error it left out still fails it.

A document with no problems prints `No problems found`:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml
No problems found
```

Output to a terminal is coloured. Piped output and output to a file are plain text.

### JSON output {#json}

`--json` prints the problems as a JSON array of [Language Server Protocol diagnostics](https://microsoft.github.io/language-server-protocol/specifications/lsp/3.17/specification/#diagnostic), in the same order as the stylish rows:

```text
$ usearazzo validate https://usearazzo.com/petstore-order-broken.arazzo.yaml --json --max-problems 1
[
  {
    "range": {
      "start": {
        "line": 125,
        "character": 16
      },
      "end": {
        "line": 125,
        "character": 28
      }
    },
    "message": "stepId SHOULD match the pattern [A-Za-z0-9_\\-]+",
    "severity": 2,
    "code": 9050102,
    "source": "apilint",
    "data": {}
  }
]
```

This is exactly what `validateURI` returns, so the [Validator reference](/docs/validator/#diagnostic-shape) describes every field. Two differences from the stylish format matter:

- Lines and characters count from 0, as the protocol defines them. Line 125 here is line 126 in the stylish output.
- Severity is a number: `1` error, `2` warning, `3` information, `4` hint.

A document with no problems prints `[]`:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml --json
[]
```

### Report files {#report-files}

`--format <format>=<file>` writes a report to a file, and stdout still shows its own. Give it once per file. It works the same in `validate` and `run-workflow`:

| Options | stdout | Files |
|---|---|---|
| none | `stylish` | |
| `--json` | `json` | |
| `-f json=out.json` | `stylish` | `out.json` |
| `--json -f stylish=run.log` | `json` | `run.log` |
| `-f json=out.json -f stylish=run.log` | `stylish` | `out.json`, `run.log` |

stdout shows one format, so asking for two is an error:

```text
$ usearazzo validate petstore-order.arazzo.yaml --format stylish --json
Error: stdout shows one format, but got stylish and json: write the others to a file with --format <format>=<file>
```

The files are checked before anything runs, so `run-workflow` sends no request when a report cannot be written. Each file must be writable, and hold one report only. It may not be the document, the inputs file, a configuration file, or a name [`usearazzo` looks for](#config-discovery) as one. A link to any of these is refused too. The source descriptions are not checked, so take care not to name one of them.

A write can still fail later, such as on a full disk. The command then finishes, writes the other reports, and names the failed one on stderr. It exits with `2`, or with `1` if the document or the workflow failed.

### Exit codes {#exit-codes}

| Code | When |
|---|---|
| `0` | No problem at or above `--fail-severity`. |
| `1` | At least one problem at or above `--fail-severity`. |
| `2` | The command could not do its work: a document that cannot be read, a wrong configuration or option, or a report that cannot be written. |

The exit code is computed from every problem, before `--max-problems` cuts the list, so a cap never hides a failure. When a report cannot be written and the document has problems, the code is `1`.

### Choosing what fails {#fail-severity}

By default only errors fail the command. Download [`petstore-order-broken.arazzo.yaml`](/petstore-order-broken.arazzo.yaml) and fix line 132 (`output` to `outputs`). Only the step ID warning is left, so the run exits with `0`:

```text
$ usearazzo validate petstore-order-broken.arazzo.yaml
petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+

⚠ 1 problem (1 warning)
$ echo $?
0
```

Lower the threshold, and the same document fails:

```text
$ usearazzo validate petstore-order-broken.arazzo.yaml --fail-severity warning
petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+

⚠ 1 problem (1 warning)
$ echo $?
1
```

`--fail-severity hint` fails on any problem at all.

### Errors {#errors}

When `validate` cannot finish, it prints the reason to stderr, starting with `Error:`, prints nothing to stdout, and exits with `2`. The reason names every cause, down to the file system or HTTP error:

```text
$ usearazzo validate https://example.com/nope.arazzo.yaml
Error: Failed to read Arazzo Document at "https://example.com/nope.arazzo.yaml": Error while reading file "https://example.com/nope.arazzo.yaml": Error downloading "https://example.com/nope.arazzo.yaml": Request failed with status code 404
```

These are the reasons, grouped by what went wrong.

**The document**

| Cause | Message starts with |
|---|---|
| It cannot be read | `Failed to read Arazzo Document at` |

**The configuration file**

| Cause | Message starts with |
|---|---|
| It cannot be read | `failed to load configuration file <path>` |
| It is not valid YAML or JSON | `configuration file <path> is not valid YAML or JSON at line <n>, column <n>` |
| It is not a mapping | `invalid configuration file <path>: expected a mapping` |
| A section is not a mapping | `invalid configuration file <path>: '<key>' must be a mapping` |
| It has a key the CLI does not know | `invalid configuration file <path>: unknown key '<key>'` |
| A JavaScript configuration throws while it loads | `failed to load configuration file <path>` |
| A JavaScript configuration has no default export | `invalid configuration file <path>: expected a default export` |
| Its default export is not a plain object | `invalid configuration file <path>: expected a plain object` |
| `--config` names a JavaScript file while [JavaScript configuration is off](#config-js-off) | `cannot load configuration file <path>` |
| `USEARAZZO_JS_CONFIG` is neither `true` nor `false` | `invalid USEARAZZO_JS_CONFIG value` |

**The report file**

| Cause | Message starts with |
|---|---|
| It is a file the command reads, stdout, or the file of another report | `a --format file must differ from` |
| It cannot be written | `failed to write <path>` |

A file that turns out not to be writable only while the report is written, such as on a full disk, does not stop the [other reports](#report-files).

A wrong option value is caught before anything runs, and exits with `2` too:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml --max-problems 0
error: option '--max-problems <n>' argument '0' is invalid. must be a positive integer.
```

A problem *in* the document is never an error. A YAML syntax error, for example, is reported as a problem like any other.

## run-workflow {#run-workflow}

```text
usearazzo run-workflow [options] <document>
```

Runs one workflow of an Arazzo document against its APIs. It is a thin wrapper around [`@usearazzo/runner`](/docs/runner/): the requests, the criteria, and the control flow are the Runner's. `<document>` is read as for [`validate`](#validate-input): a path, a `file:` URI, or an HTTP or HTTPS URL.

Here it runs [`petstore-order.arazzo.yaml`](/petstore-order.arazzo.yaml), which logs in to the public Petstore, finds a pet, orders it, and checks the order:

```text
$ usearazzo run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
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

Each step prints once it settles: its operation and time, then each success criterion. An unmet criterion shows the value it got. This is the last step of [`petstore-order-broken.arazzo.yaml`](/petstore-order-broken.arazzo.yaml), whose `orderId` parameter has a typo:

```text
✖ Step verify order  GET /store/order/{orderId}  (114 ms)
  │ success criteria  ✖ $statusCode == 200  got 400
  │                   ✖ $response.body#/status == 'placed'  got not set
```

The summary gives the workflow's final status, the server it called, the counts, the time, and which of the workflow's `outputs` were set. `orderShipDate` is not set above because `shipDate` is an optional input that was not given.

`-w, --workflow-id` names the workflow. Without it, or with an id the document does not have, the run stops with exit code `2` and lists the workflows the document has:

```text
$ usearazzo run-workflow https://usearazzo.com/petstore-order.arazzo.yaml
Error: a workflow id is required: give it with --workflow-id
Workflows in the document: authenticateAndOrderPet
```

### Inputs {#run-inputs}

`--inputs` takes the workflow's inputs, once:

- a value that starts with `{` is a JSON object: `--inputs '{"username":"theUser","password":"12345"}'`;
- anything else is the path of a JSON or YAML file: `--inputs inputs.yaml`. A file whose name starts with `{` is given as `./{name}`.

The inputs are laid over `runner.execute.inputs` from the [configuration file](#config-shape), member by member, so the file can hold the ones that never change, or secrets read from the environment.

Before the first request, the inputs are checked against the workflow's `inputs` schema, its defaults applied. Inputs that fail stop the run with one line per violation:

```text
$ usearazzo run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345","preferredPetStatus":"lost"}'
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order.arazzo.yaml
Error: the inputs of workflow "authenticateAndOrderPet" fail its "inputs" schema
  /preferredPetStatus  Expected one of "available", "pending", or "sold"
```

The check uses packages the CLI installs with it, so it always runs; `--no-validate-inputs` turns it off. If those packages cannot be loaded, as after a broken install or on an unsupported Node.js version, the command stops with exit code 2 rather than running unchecked.

### Servers {#run-servers}

Each step calls the server its OpenAPI document declares. `--server` points it somewhere else, such as a local or staging copy of the API:

- `--server <url>` is the server of every OpenAPI source description of the document;
- `--server <source>=<url>` is the server of the source description named `<source>` only, and wins over a bare URL. It can be given once per source description.

```sh
usearazzo run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
  -w authenticateAndOrderPet --inputs inputs.yaml \
  --server petstoreAPI=http://localhost:8080/api/v3
```

Include the base path: the URL replaces the whole server, path included. A source description that is an Arazzo document takes no server, because its own source descriptions have them, so naming one with `--server` stops the run, and so does naming one without a URL. A value that is neither a URL nor a name of the document stops the run too, with exit code `2`:

```text
Error: --server "nope" is neither an HTTP(S) URL nor source=url with a source description of the document (petstoreAPI)
```

Servers, server variables, and credentials can also be set per source description under `runner.execute.executeOptions` in the [configuration file](#config-shape). `--server` is laid over them.

### Options {#run-options}

| Option | Default | Description |
|---|---|---|
| `-w, --workflow-id <id>` | | The `workflowId` of the workflow to run. Required. |
| `--inputs <file\|json>` | | The workflow's inputs. See [Inputs](#run-inputs). |
| `--server <[source=]url>` | | Another server for the source descriptions, repeatable. See [Servers](#run-servers). |
| `--no-validate-inputs` | | Do not check the inputs against the workflow's `inputs` schema. |
| `--timeout <ms>` | none | Stop the run, loading included, after this many milliseconds. |
| `--max-steps <n>` | `1000` | Stop the run after this many step attempts, retries included. |
| `--verbose` | | Show the request and response of each step, the actions not taken, and the output values. In the JSON result, add the requests and responses. |
| `--no-progress` | | Do not show the [line of the step in flight](#run-progress) on a terminal. `USEARAZZO_PROGRESS=false` does the same. |
| `--no-mask-secrets` | | Print credentials and other [secrets](#run-secrets) as they are, for debugging on your own machine. |
| `-f, --format <format[=file]>` | `stylish` | [Output](#run-output) format: `stylish`, the progress, or `json`, the Runner's result. Alone, it is what stdout shows. With `=file`, it is written to that [file](#report-files) as well. Repeatable. |
| `--json` | | Shorthand for `--format json`: one JSON document at the end, instead of the progress. |
| `-c, --config <file>` | see [below](#config-discovery) | The [configuration file](#config) to use. |
| `--no-js-config` | | Do not load a [JavaScript configuration file](#config-js-off). `USEARAZZO_JS_CONFIG=false` does the same. |

A run that `--timeout` or `--max-steps` stops could not finish, and exits with `2`:

```text
Error: the run timed out after 300 ms
Error: workflow "authenticateAndOrderPet" exceeded its budget of 2 step attempts (a goto loop, excessive retries, or runaway sub-workflow calls)
```

Ctrl-C cancels the run, the request in flight included, and exits with `130`. A second Ctrl-C ends the process at once.

### Output {#run-output}

stdout gets the progress shown above. With `--json` it gets the Runner's [result](/docs/runner/workflows/#result) instead, as one JSON document once the run settles: every step with its criteria, the values each criterion read, its location in the document, and the workflow's outputs.

```text
$ usearazzo run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet --inputs inputs.yaml --json
{
  "workflowId": "authenticateAndOrderPet",
  "inputDefaults": {
    "preferredPetStatus": "available",
    "orderQuantity": 1
  },
  "steps": [
    {
      "stepId": "loginUser",
      "location": {
        "uri": "https://usearazzo.com/petstore-order.arazzo.yaml",
        "jsonPointer": "/workflows/0/steps/0"
      },
      "successful": true,
      "attempts": 1,
      ...
```

`--verbose` adds each step's request and response to the progress, and with `--json` to the result:

```text
✔ Step loginUser  GET /user/login  (1180 ms)
  │ Request
  │   GET https://petstore3.swagger.io/api/v3/user/login?username=theUser&password=REDACTED
  │   accept: application/xml, application/json
  │
  │ Response  535 ms, 43 bytes
  │   200 OK
  │   ...
```

`--format <format>=<file>` writes a [report to a file](#report-files) as well: `stylish` the progress, `json` the result. For example, `--format json=result.json` keeps the result as a build artifact while the progress prints. A run that does not finish, stopped by Ctrl-C, `--timeout`, or an error, leaves no JSON report.

### The step in flight {#run-progress}

A step prints once it settles, so a slow request or a retry's wait would leave the terminal silent. While the run goes on, stderr shows one more line for what is in flight. It is redrawn in place, steps aside for every other line printed, and is gone once the run ends:

```text
⠋ Loading https://usearazzo.com/petstore-order.arazzo.yaml
⠋ Step placeOrder  POST /store/order  3 s
⠋ Step placeOrder  attempt 2 in 7 s
⠋ Step placeOrder  attempt 2  POST /store/order
⠋ Step prepareOrder › loginUser  GET /user/login
```

It names the document that loads, or the step with its request and the seconds it has run, from 1 s on. A step that waits out a retry's `retryAfter` counts down to its next attempt. A step that runs a workflow, or that a retry runs before the next attempt, is followed by the steps within it, joined with `›`. A document that loads within a step, such as an API description fetched for its first request, shows as `loading` with the step.

The line is for a person at a terminal, never part of the report:

- It is written to stderr only, so `> run.log` and `--json | jq` get the report and nothing else. It shows with `--json` too.
- It needs Node.js 20.10 or newer. On an older version the run goes on without it.
- It is not drawn when stderr is not a terminal, in CI (the `CI` environment variable is set), or with `TERM=dumb`.
- `--no-progress` or `USEARAZZO_PROGRESS=false` turn it off. `--no-color` and `NO_COLOR` leave it uncoloured.
- [Secrets](#run-secrets) are masked in it as in the rest of the output.

### Secrets {#run-secrets}

Secrets print as `REDACTED` in every output: stdout, stderr, and report files. That covers:

- the credentials under `runner.execute.executeOptions` in the [configuration file](#config-shape);
- the secrets in the document's URL: its user info, and query parameters whose name looks secret;
- the inputs the workflow's schema marks `writeOnly` or `format: password`;
- fields whose name looks secret, such as `password` or `Authorization`, as the login request above shows.

`--no-mask-secrets` turns this off, for debugging on your own machine.

### Exit codes {#run-exit-codes}

| Code | When |
|---|---|
| `0` | The workflow completed, or an `end` action ended it. |
| `1` | The workflow failed. |
| `2` | The workflow could not run: a usage error, the configuration, the inputs, the document, a report file, an error the Runner throws, `--timeout`, or `--max-steps`. Also a completed workflow whose output could not be written in full, such as on a full disk. |
| `130` | The run was interrupted with Ctrl-C. |

A failed workflow and one that could not run are different codes, so a CI job can tell a broken API from a broken setup. Read stderr before you retry on `2`: the workflow may have completed, and its requests were sent.

When the workflow cannot run, the reason goes to stderr, prefixed with `Error:`, as the examples above show. The configuration errors listed under `validate`'s [Errors](#errors) stop a run the same way, with `2`.

## Configuration file {#config}

A configuration file holds the validation settings and the run options, so every run, and everyone on the team, uses the same ones.

### Where it is found {#config-discovery}

Without `--config`, `usearazzo` looks in the current working directory for these names, in this order, and uses the first one it finds:

1. `usearazzo.config.js`
2. `usearazzo.config.mjs`
3. `usearazzo.config.cjs`
4. `.usearazzo.yaml`
5. `.usearazzo.yml`
6. `.usearazzo.json`
7. `usearazzo.yaml`
8. `usearazzo.yml`
9. `usearazzo.json`

The JavaScript names have no variant with a leading dot. Parent directories are not searched. With none of them present, the defaults apply.

When several are present, only the first is used. Nothing is merged, and each file left out is named on stderr:

```text
Warning: using configuration file usearazzo.config.mjs, ignoring .usearazzo.yaml
```

`--config` points at any other file, and that file must exist. Its extension decides how it is read: `.js`, `.mjs`, and `.cjs` are loaded as JavaScript, anything else as YAML or JSON.

### What it holds {#config-shape}

A YAML or JSON file holds the configuration as data. It has two keys, `validator` for `validate` and [`runner`](#config-runner) for `run-workflow`. `validator` holds one mapping, `languageService`, which takes the same options as the Validator's [second argument](/docs/validator/#options); they are merged over the Validator's defaults:

```yaml
validator:
  languageService:
    validationContext:
      jsonSchemaValidation: true # default: false
      semanticValidation: true # default: true
      referenceValidation: true # default: true
    parseContext:
      arazzo:
        sourceDescriptionsResolution: true # fetch and parse source descriptions (default: true)
```

Setting `semanticValidation: false` turns every rule off. With JSON Schema validation off as well, `validate` then reports only YAML and JSON syntax errors. The [Validator reference](/docs/validator/#validation-context) explains what each option does.

For a document you did not write, turn off everything beyond the document itself:

```yaml
validator:
  languageService:
    parseContext:
      fileAllowList: []
      arazzo:
        sourceDescriptionsResolution: false
```

An empty file means no configuration.

`runner` holds two mappings, the options of the Runner's two calls: `load` for [`ArazzoRunner.load`](/docs/runner/#arazzo-runner) and `execute` for its `execute`. Here the file supplies the inputs and points the Petstore at another server, so the command needs neither `--inputs` nor `--server`:

```yaml
runner:
  execute:
    inputs:
      username: theUser
      password: "12345"
    executeOptions:
      petstoreAPI:
        server: https://petstore3.swagger.io/api/v3
```
{: #config-runner}

`executeOptions` takes servers, server variables, and credentials per source description, as the Runner reference describes under [Options per API](/docs/runner/connecting-to-apis/#source-options). Credentials in it are [masked](#run-secrets) in every output.

`validator` and `runner` are the only keys. `validator` holds only `languageService`, and `runner` only `load` and `execute`. Any other key is an error that names the file and the key, in every format, so a typo cannot be ignored silently:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml
Error: invalid configuration file /home/you/project/.usearazzo.yaml: unknown key 'validators'
```

A JavaScript configuration holds the same object as the module's default export. It can also hold what plain data cannot, such as class instances and functions. A type comment gives your editor the checks of the `Config` type that `@usearazzo/cli` publishes:

```js
// usearazzo.config.mjs
/** @type {import('@usearazzo/cli').Config} */
export default {
  validator: {
    languageService: { validationContext: { jsonSchemaValidation: true } },
  },
  runner: {
    execute: {
      inputs: { username: 'theUser', password: process.env.PETSTORE_PASSWORD },
    },
  },
};
```

Here the password comes from an environment variable, such as a CI secret, so it is in neither the file nor the command line.

The default export may also be a promise of the object; the CLI waits for it. In CommonJS, the default export is `module.exports` (or `exports.default` in code compiled from TypeScript or by Babel). A function is not called: the export must be the object itself. Whether `usearazzo.config.js` is an ES module or CommonJS is decided by Node.js, as for any other `.js` file in your project.

### JavaScript configuration {#config-javascript}

A JavaScript configuration may import the toolkit's own packages, `@usearazzo/*`. While it loads, those imports resolve to the copies the CLI runs with, whether or not your project has installed its own. So they work under `npx` with nothing installed, and they give the same module instances the CLI uses. The same holds for imports made by your project's own modules that the configuration loads. Three limits:

- It needs Node.js 22.15 or newer, or 23.5 or newer on the 23 line. On an older version the imports resolve from your project, so install the packages there. A configuration that imports none of them loads on every supported version.
- Use `import`: a static `import` in an ES module, `await import()` in CommonJS. `require()` of a toolkit package is not redirected.
- Imports made from inside `node_modules` are not redirected, so an installed package resolves its own dependencies as usual. A toolkit package the CLI does not have resolves from your project as usual too.

### Turning JavaScript configuration off {#config-js-off}

The code in a JavaScript configuration runs when the CLI runs. In a checkout you do not trust, such as CI on a pull request from a fork, turn it off with the environment variable `USEARAZZO_JS_CONFIG=false` or the `--no-js-config` flag. Either one is enough.

When it is off, a JavaScript configuration in the working directory is skipped with a warning, and a YAML or JSON one is still used:

```text
Warning: JavaScript configuration is turned off, skipping usearazzo.config.mjs
```

Naming a JavaScript file with `--config` while it is off is an error, not a skip.

`USEARAZZO_JS_CONFIG` accepts exactly `true` and `false`. Any other value, an empty one included, stops either command with an [error](#errors), even when no JavaScript configuration is present. A typo, or a CI variable that does not exist and expands to an empty string, therefore cannot leave JavaScript configuration on by accident.

### Precedence {#config-precedence}

Command-line flags win over the configuration file, and the configuration file wins over the defaults of the Validator and the Runner. A flag only overrides when you give it: without `--json-schema-validation`, the file's `jsonSchemaValidation` stands. `--inputs` is laid over `runner.execute.inputs` member by member, and `--server` over the servers in `runner.execute.executeOptions`.

## Running in CI {#ci}

Nothing beyond the commands is needed. A failing document or workflow fails its step through the exit code, and a failed step stops the job, so a document that does not validate never reaches the run. Here is a complete GitHub Actions workflow, saved as `.github/workflows/arazzo.yml`:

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
      - name: Validate Arazzo workflows
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml
      - name: Run the order workflow
        run: >-
          npx @usearazzo/cli run-workflow workflows/petstore-order.arazzo.yaml
          -w authenticateAndOrderPet
          --inputs '{"username":"theUser","password":"12345"}'
```

A real API wants real credentials. Keep them in the CI's secrets and read them in a [JavaScript configuration](#config-shape) through `process.env`, so they never sit in the repository. In the log they are [masked](#run-secrets).

This workflow also runs on pull requests from forks. If your repository has a JavaScript configuration, its code would run on whatever the pull request changed. Set `USEARAZZO_JS_CONFIG: false` on the job to [turn JavaScript configuration off](#config-js-off); a YAML or JSON configuration still applies:

```yaml
  arazzo:
    runs-on: ubuntu-latest
    env:
      USEARAZZO_JS_CONFIG: false
```

To keep the report as a build artifact, write it to a file as JSON and upload it. The log still shows the problems. The validate step still fails on errors, so the upload step needs `if: always()` to run after a failure:

```yaml
      - name: Validate Arazzo workflows
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml --format json=arazzo-report.json
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: arazzo-report
          path: arazzo-report.json
```

For a run, `--format json=result.json` writes the [result](#run-output) to a file while the progress still prints, ready to upload the same way.

## Supported versions {#versions}

- [Arazzo 1.1.0](https://spec.openapis.org/arazzo/v1.1.0)
- [Arazzo 1.0.1](https://spec.openapis.org/arazzo/v1.0.1)
- [Arazzo 1.0.0](https://spec.openapis.org/arazzo/v1.0.0)

Both JSON and YAML are accepted for every version. With `run-workflow`, [some 1.1 features do not run yet](/docs/runner/#arazzo-1-1).
