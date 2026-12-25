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
hints:
  language: "Also the language its library is for"
rows:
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
      Yes. Its documentation lists Arazzo 1.0.x and 1.1.x. In API Evangelist's test of December 2026 it judged 79 of 83 Arazzo 1.1.0 documents correctly, and UseArazzo all 83.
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

### How well each one validates

The two are close. In the independent test of December 2026, UseArazzo judged 126 of 127 documents correctly and Speakeasy openapi 121. Of the six it got wrong, four were invalid documents it accepted, and two were valid documents it rejected. UseArazzo accepted one invalid document and rejected no valid one.
