---
title: "UseArazzo vs Speakeasy openapi for Arazzo"
description: "UseArazzo and Speakeasy's openapi CLI compared for Arazzo: validation, linting, Arazzo 1.1, running workflows, and when to choose each."
order: 4
tool: speakeasy
name: Speakeasy openapi
owner: Speakeasy
checked: 2026-12-15
tag: "Go tool"
bottom_line:
  them: "To write and maintain documents: check them against the OpenAPI description, fix problems, upgrade to 1.1, and draw them."
  us: "To run the workflow against the real API, from a terminal or your own code."
  both: "Check the document with Speakeasy openapi, then run it with UseArazzo."
summary: "Speakeasy's Go tool checks workflows closely against their OpenAPI descriptions and fixes, upgrades, and draws them. UseArazzo runs them."
lead: "Speakeasy's `openapi` is a command line tool and a set of Go packages for working with Arazzo documents: validating, fixing, upgrading, and drawing them. UseArazzo validates documents too, and it runs the workflows."
better_fit:
  - "You want the workflow checked against the OpenAPI description: operations, parameters, and required fields."
  - "You write Go."
  - "You want to upgrade documents from Arazzo 1.0 to 1.1, or draw a workflow as a diagram."
  - "You want lint problems fixed automatically."
rows:
  - feature: "Validates Arazzo documents"
    hint: "Arazzo versions supported"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.1.x, 1.0.x"
  - feature: "Runs workflows"
    hint: "Sends the requests and checks each step"
    us: "yes"
    them: "no"
  - feature: "Library for"
    hint: "The language of your own code"
    us: "JavaScript, TypeScript"
    them: "Go"
  - feature: "Catches a mistyped `operationId`"
    hint: "An operation that the OpenAPI description does not have"
    us: "yes"
    them: "yes"
  - feature: "Catches a mistyped step name in an expression"
    hint: "`$steps.placeOrdr`, when the step is called `placeOrder`"
    us: "yes"
    them: "yes"
  - feature: "Catches a typo in an expression's syntax"
    hint: "`.output.` instead of `.outputs.`"
    us: "yes"
    them: "In 1.1.0 documents"
  - feature: "Supports AsyncAPI source descriptions"
    hint: "AsyncAPI 3.x"
    us: "no"
    them: "Validation only"
  - feature: "Fixes problems automatically"
    hint: "Some of them, with `lint --fix`"
    us: "no"
    them: "yes"
  - feature: "Upgrades 1.0 documents to 1.1"
    hint: "Changes the version and pins the criteria that would behave differently"
    us: "no"
    them: "yes"
  - feature: "Draws a workflow"
    hint: "As a Mermaid or Graphviz diagram"
    us: "no"
    them: "yes"
  - feature: "License"
    hint: "Both are open source"
    us: "Apache 2.0"
    them: "MIT"
faq:
  - question: "Can Speakeasy's openapi CLI run an Arazzo workflow?"
    answer: |
      Its documentation lists commands to validate, lint, upgrade, draw, generate, and explore Arazzo documents, and none to run a workflow. The [UseArazzo CLI](/cli/#run-workflow) does that with `run-workflow`.
  - question: "Does Speakeasy's openapi CLI support Arazzo 1.1?"
    answer: |
      Yes. Its documentation lists Arazzo 1.0.x and 1.1.x. The build that API Evangelist tested, from 2 November 2026, did not support 1.1 yet, so those results don't show it.
  - question: "Can I use UseArazzo and Speakeasy's openapi CLI together?"
    answer: |
      Yes. `openapi arazzo validate` checks each step's parameters against the OpenAPI description, which the UseArazzo Validator does not do. Then run the same document with UseArazzo.
sources:
  - title: "Speakeasy openapi: Arazzo commands"
    url: https://github.com/speakeasy-api/openapi/blob/main/cmd/openapi/commands/arazzo/README.md
  - title: "Speakeasy openapi on GitHub"
    url: https://github.com/speakeasy-api/openapi
---

### Checking a document or running it

Speakeasy's tool covers the life of the document. It creates a first version from an OpenAPI description, validates and lints it, upgrades it to Arazzo 1.1, and draws it. It has no command to run a workflow.

Running is what UseArazzo adds. Its [Runner](/runner/) sends the requests to the real API, checks each step, follows retries and jumps, and returns a record of what happened.

### Checks against the OpenAPI description

By default, `openapi arazzo validate` loads the API descriptions a workflow refers to. It reports an operation that does not exist, a parameter the operation does not have, and a required one that is missing. UseArazzo's [Validator](/validator/) reports the missing operation too. It does not check parameters against the operation, so those two mistakes surface only when the workflow runs.

### The results are older than the tool

The independent test used a build from 2 November 2026, which declined Arazzo 1.1 documents. Later releases accept them. On 1.0.1 documents that build judged 36 of 44 correctly, and UseArazzo 38.
