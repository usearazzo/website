---
title: "Arazzo CLI Reference: @usearazzo/cli"
description: "Validate and lint Arazzo documents from the terminal and CI. Every command, option, output format, exit code, and setting of @usearazzo/cli."
lead: "Validate and lint Arazzo documents from your terminal or CI pipeline. Every command, option, output format, exit code, and configuration setting of @usearazzo/cli."
date: 2026-10-10
last_modified_at: 2026-12-05
package:
  name: "@usearazzo/cli"
  npm: https://www.npmjs.com/package/@usearazzo/cli
  github: https://github.com/usearazzo/arazzo-toolkit/tree/main/packages/cli
toc:
  - id: install
    title: Installation
  - id: usage
    title: Usage
  - id: validate
    title: validate
    children:
      - id: validate-input
        title: The document
      - id: validate-options
        title: Options
  - id: stylish
    title: Stylish output
  - id: json
    title: JSON output
  - id: exit-codes
    title: Exit codes
    children:
      - id: fail-severity
        title: Choosing what fails
      - id: errors
        title: Errors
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

`@usearazzo/cli` puts the toolkit behind one binary, `usearazzo`. Its one command today is `validate`, a thin wrapper around [`@usearazzo/validator`](/docs/validator/): it checks an Arazzo document and prints every problem with the location that caused it. The checks, the rule codes, and their messages are the Validator's, so its [Rules](/docs/validator/#rules) section is the list of what `validate` can report.

## Installation {#install}

```sh
npm install --global @usearazzo/cli
```

Or run it without installing:

```sh
npx @usearazzo/cli validate https://usearazzo.com/petstore-order.arazzo.yaml
```

The package requires Node.js 20.10 or newer. It is pre-1.0: the version documented here is an alpha, and options and output may still change before the stable release.

## Usage {#usage}

```text
usearazzo [options] [command]
```

| Option | Description |
|---|---|
| `-V, --version` | Print the version number. |
| `-h, --help` | Print help. `usearazzo validate --help` prints the help of one command. |

| Command | Description |
|---|---|
| `validate [options] <uri>` | Validate and lint an Arazzo document. |
| `help [command]` | Print help for a command. |

Running `usearazzo` with no command prints the help and exits with `1`.

## validate {#validate}

```text
usearazzo validate [options] <uri>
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

The run exits with `1`, because the document has an error. The fixed workflow, [`petstore-order.arazzo.yaml`](/petstore-order.arazzo.yaml), prints `No problems found` and exits with `0`.

### The document {#validate-input}

`<uri>` is one of:

- a path, absolute or relative to the current working directory
- a `file:` URI, such as `file:///home/you/petstore-order.arazzo.yaml`
- an HTTP or HTTPS URL

A local file must end in `.json`, `.yaml`, or `.yml`. Whether it is JSON or YAML is read from the content.

The source descriptions the document names are fetched and parsed too, unless the [configuration file](#config-shape) turns that off. No rule checks them yet, so a missing or broken source description produces no problem. The [Validator reference](/docs/validator/#parse-context) has the details.

### Options {#validate-options}

| Option | Default | Description |
|---|---|---|
| `-f, --format <format>` | `stylish` | Output format: [`stylish`](#stylish) or [`json`](#json). |
| `--json` | | Shorthand for `--format json`. Wins when both are given. |
| `-o, --output <file>` | stdout | Write the report to a file instead. The path may not be the input document. |
| `-c, --config <file>` | see [below](#config-discovery) | The [configuration file](#config) to use, relative to the current working directory. Its extension decides how it is loaded: `.js`, `.mjs`, and `.cjs` as JavaScript, anything else as YAML or JSON. |
| `--no-js-config` | | Do not load a [JavaScript configuration file](#config-js-off). `USEARAZZO_JS_CONFIG=false` does the same. |
| `--json-schema-validation` | off | Also check the document against the Arazzo JSON Schema for its version. |
| `--max-problems <n>` | all | Report at most `n` problems, a positive integer. The exit code still counts all of them. |
| `--fail-severity <severity>` | `error` | Lowest severity that fails the run: `error`, `warning`, `info`, or `hint`. See [Choosing what fails](#fail-severity). |

JSON Schema validation is off by default because the rules already report most of what it finds, so turning it on mostly doubles the output. The [Validator reference](/docs/validator/#validation-context) shows what it adds.

## Stylish output {#stylish}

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

The summary counts only the rows shown, but the run still exits with `1`: the error it left out still fails the run.

A document with no problems prints `No problems found`:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml
No problems found
```

Output to a terminal is coloured. Piped output and output to a file are plain text.

## JSON output {#json}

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

## Exit codes {#exit-codes}

| Code | When |
|---|---|
| `0` | No problem at or above `--fail-severity`. |
| `1` | At least one problem at or above `--fail-severity`, or the run could not finish. |

The exit code is computed from every problem, before `--max-problems` cuts the list, so a cap never hides a failure.

### Choosing what fails {#fail-severity}

By default only errors fail a run. Download [`petstore-order-broken.arazzo.yaml`](/petstore-order-broken.arazzo.yaml) and fix line 132 (`output` to `outputs`). Only the step ID warning is left, so the run exits with `0`:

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

When the run cannot finish, the reason goes to stderr, prefixed with `Error:`, and nothing goes to stdout. The reason includes the whole chain of causes, down to the file system or HTTP error:

```text
$ usearazzo validate https://example.com/nope.arazzo.yaml
Error: Failed to read Arazzo Document at "https://example.com/nope.arazzo.yaml": Error while reading file "https://example.com/nope.arazzo.yaml": Error downloading "https://example.com/nope.arazzo.yaml": Request failed with status code 404
```

The same happens when:

- the document cannot be read
- the configuration file cannot be read, is not valid YAML or JSON, or is not a mapping
- the configuration has a key the CLI does not know: `Error: invalid configuration file <path>: unknown key '<key>'`
- a JavaScript configuration throws while it is imported, or its default export is a rejected promise: `Error: failed to load configuration file <path>: <reason>`
- a JavaScript configuration has no default export: `Error: invalid configuration file <path>: expected a default export`
- the default export of a JavaScript configuration is not a plain object: `Error: invalid configuration file <path>: expected a plain object`
- `--config` names a JavaScript file while [JavaScript configuration is off](#config-js-off): `Error: cannot load configuration file <path>: JavaScript configuration is turned off (--no-js-config or USEARAZZO_JS_CONFIG)`
- `USEARAZZO_JS_CONFIG` is set to anything but `true` or `false`: `Error: invalid USEARAZZO_JS_CONFIG value "<value>": expected true or false`
- `--output` points at the input document: `Error: --output path must differ from the input file`
- the report cannot be written to the `--output` file

An invalid option value is caught before anything runs, and also exits with `1`:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml --max-problems 0
error: option '--max-problems <n>' argument '0' is invalid. must be a positive integer.
```

A problem *in* the document is never an error. A YAML syntax error, for example, is reported as a problem like any other.

## Configuration file {#config}

A configuration file holds the validation settings, so every run, and everyone on the team, uses the same ones.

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

A YAML or JSON file holds the configuration as data. Its one key, `languageService`, takes the same options as the Validator's [second argument](/docs/validator/#options), and they are merged over the Validator's defaults:

```yaml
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
languageService:
  parseContext:
    fileAllowList: []
    arazzo:
      sourceDescriptionsResolution: false
```

An empty file means no configuration.

`languageService` is the only key today. Any other top-level key is an error that names the file and the key, in every format, so a typo cannot be ignored silently:

```text
$ usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml
Error: invalid configuration file /home/you/project/.usearazzo.yaml: unknown key 'languageServices'
```

A JavaScript configuration holds the same object as the module's default export. It can also hold what plain data cannot, such as class instances and functions. A type comment gives your editor the checks of the `Config` type that `@usearazzo/cli` publishes:

```js
// usearazzo.config.mjs
/** @type {import('@usearazzo/cli').Config} */
export default {
  languageService: { validationContext: { jsonSchemaValidation: true } },
};
```

The default export may also be a promise of the object; the CLI waits for it. In CommonJS, the default export is `module.exports` (or `exports.default` in code compiled from TypeScript or by Babel). A function is not called: the export must be the object itself. Whether `usearazzo.config.js` is an ES module or CommonJS is decided by Node.js, as for any other `.js` file in your project.

### JavaScript configuration {#config-javascript}

A JavaScript configuration may import the toolkit's own packages, `@usearazzo/*`. While it loads, those imports resolve to the copies the CLI runs with, whether or not your project has installed its own. So they work under `npx` with nothing installed, and they give the same module instances the CLI uses. The same holds for imports made by your project's own modules that the configuration loads. Two limits:

- Use `import`: a static `import` in an ES module, `await import()` in CommonJS. `require()` of a toolkit package is not redirected.
- Imports made from inside `node_modules` are not redirected, so an installed package resolves its own dependencies as usual. A toolkit package the CLI does not have resolves from your project as usual too.

### Turning JavaScript configuration off {#config-js-off}

The code in a JavaScript configuration runs when the CLI runs. In a checkout you do not trust, such as CI on a pull request from a fork, turn it off with the environment variable `USEARAZZO_JS_CONFIG=false` or the `--no-js-config` flag. Either one is enough.

When it is off, a JavaScript configuration in the working directory is skipped with a warning, and a YAML or JSON one is still used:

```text
Warning: JavaScript configuration is turned off, skipping usearazzo.config.mjs
```

Naming a JavaScript file with `--config` while it is off is an error, not a skip.

`USEARAZZO_JS_CONFIG` accepts exactly `true` and `false`. Any other value, an empty one included, stops the run with an [error](#errors), even when no JavaScript configuration is present. A typo, or a CI variable that does not exist and expands to an empty string, therefore cannot leave JavaScript configuration on by accident.

### Precedence {#config-precedence}

Command-line flags win over the configuration file, and the configuration file wins over the Validator's defaults. A flag only overrides when you give it: without `--json-schema-validation`, the file's `jsonSchemaValidation` stands.

## Running in CI {#ci}

Nothing beyond the command is needed. A failing document fails the step through its exit code. Here is a complete GitHub Actions workflow, saved as `.github/workflows/arazzo.yml`:

```yaml
# .github/workflows/arazzo.yml
name: Arazzo
on: [push, pull_request]
jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - name: Validate Arazzo workflows
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml
```

This workflow also runs on pull requests from forks. If your repository has a JavaScript configuration, its code would run on whatever the pull request changed. Set `USEARAZZO_JS_CONFIG: false` on the job to [turn JavaScript configuration off](#config-js-off); a YAML or JSON configuration still applies:

```yaml
  validate:
    runs-on: ubuntu-latest
    env:
      USEARAZZO_JS_CONFIG: false
```

To keep the report as a build artifact, write it as JSON and upload it. The validate step still fails on errors, so the upload step needs `if: always()` to run after a failure:

```yaml
      - name: Validate Arazzo workflows
        run: npx @usearazzo/cli validate workflows/petstore-order.arazzo.yaml --json -o arazzo-report.json
      - uses: actions/upload-artifact@v7
        if: always()
        with:
          name: arazzo-report
          path: arazzo-report.json
```

## Supported versions {#versions}

- [Arazzo 1.0.0](https://spec.openapis.org/arazzo/v1.0.0)
- [Arazzo 1.0.1](https://spec.openapis.org/arazzo/v1.0.1)
- [Arazzo 1.1.0](https://spec.openapis.org/arazzo/v1.1.0)

Both JSON and YAML are accepted for every version.
