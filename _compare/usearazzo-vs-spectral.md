---
title: "UseArazzo vs Spectral for Arazzo Documents"
description: "UseArazzo and Spectral compared for Arazzo: validation, custom rules, Arazzo 1.1 support, running workflows, and when to choose each."
order: 3
tool: spectral
name: Spectral
owner: Spectral's maintainers
checked: 2026-12-15
tag: "Linter"
bottom_line:
  them: "To enforce your own style rules on Arazzo 1.0 documents, alongside OpenAPI and AsyncAPI."
  us: "To validate Arazzo 1.1 documents, and to run the workflow, not only check it."
  both: "Lint Arazzo 1.0 documents with Spectral, then validate and run them with UseArazzo."
summary: "Spectral is a linter with rules you can write in YAML, for Arazzo 1.0. UseArazzo also validates Arazzo 1.1 and runs the workflows."
lead: "Spectral is a general JSON and YAML linter with a built-in ruleset for Arazzo 1.0. UseArazzo works only with Arazzo: it validates documents, Arazzo 1.1 included, and runs their workflows."
better_fit:
  - "You want to write your own style guide as a short YAML ruleset, without code."
  - "You already lint OpenAPI or AsyncAPI with Spectral, and your workflows are Arazzo 1.0."
  - "You need one of its many report formats, such as SARIF or JUnit."
  - "You need a stable release today. UseArazzo is an alpha."
rows:
  - feature: "Validates Arazzo documents"
    hint: "Arazzo versions supported"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.0.x"
  - feature: "Runs workflows"
    hint: "Sends the requests and checks each step"
    us: "yes"
    them: "no"
  - feature: "Custom rules"
    hint: "UseArazzo in JavaScript, Spectral in YAML or JavaScript"
    us: "yes"
    them: "yes"
  - feature: "Lints other formats"
    hint: "OpenAPI, AsyncAPI, and any JSON or YAML"
    us: "no"
    them: "yes"
  - feature: "Catches a mistyped `operationId`"
    hint: "An operation that the OpenAPI description does not have"
    us: "yes"
    them: "no"
  - feature: "Catches a mistyped step name in an expression"
    hint: "`$steps.placeOrdr`, when the step is called `placeOrder`"
    us: "yes"
    them: "yes"
  - feature: "Catches a typo in an expression's syntax"
    hint: "`.output.` instead of `.outputs.`"
    us: "yes"
    them: "no"
  - feature: "Reports for CI systems"
    hint: "SARIF, JUnit, GitHub Actions, and more; both print text and JSON"
    us: "no"
    them: "yes"
  - feature: "Use from JavaScript"
    hint: "Call the checks from your own code"
    us: "yes"
    them: "yes"
  - feature: "License"
    hint: "Both are open source"
    us: "Apache 2.0"
    them: "Apache 2.0"
  - feature: "Release status"
    hint: "An alpha's API can still change"
    us: "Alpha"
    them: "Stable"
faq:
  - question: "Does Spectral support Arazzo 1.1?"
    answer: |
      Not as of December 2026. Its `spectral:arazzo` ruleset matches Arazzo 1.0.x. Given a 1.1.0 document, Spectral warns that it does not recognize the format and checks nothing.
  - question: "Can Spectral run an Arazzo workflow?"
    answer: |
      No. Spectral is a linter. To run a workflow, use a runner, such as the [UseArazzo CLI](/cli/#run-workflow).
  - question: "Can I use UseArazzo and Spectral together?"
    answer: |
      Yes, and it is a good combination for Arazzo 1.0 documents: Spectral for your own style rules, UseArazzo for checking the document against the specification and running it.
sources:
  - title: "Spectral: Arazzo rules"
    url: https://github.com/stoplightio/spectral/blob/develop/docs/reference/arazzo-rules.md
  - title: "Spectral: Arazzo support"
    url: https://github.com/stoplightio/spectral/blob/develop/docs/getting-started/6-arazzo.md
  - title: "Spectral: command line"
    url: https://github.com/stoplightio/spectral/blob/develop/docs/guides/2-cli.md
  - title: "Spectral on GitHub"
    url: https://github.com/stoplightio/spectral
---

### A linter or a toolkit

Spectral checks a document against a set of rules. The rules for Arazzo are built in, and you can add your own, such as "every workflow needs a summary in this format". Many of them need only a few lines of YAML. It stops there: it never sends a request.

UseArazzo takes custom rules too, but you write them in JavaScript. Its [Validator](/validator/) checks the document against the Arazzo specification, and its [Runner](/runner/) then runs the workflow against the real API.

### Arazzo 1.1

Spectral's Arazzo ruleset covers version 1.0. A document that says `arazzo: 1.1.0` gets a warning that the format is not recognized, and the command still exits with `0`. In CI that looks like a pass, so check the version of your documents first.

### Arazzo 1.0

For 1.0.1 documents the two are close: UseArazzo judged 38 of 44 correctly in the independent test of November 2026, Spectral 36. Both report a value taken from a step that does not exist. UseArazzo also reports an `operationId` that the OpenAPI description does not have, and an expression with a typo in it, such as `$steps.placeOrder.output.orderId`. Spectral accepts both.
