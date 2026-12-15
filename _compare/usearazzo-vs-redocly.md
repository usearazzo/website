---
title: "UseArazzo vs Redocly CLI for Arazzo Workflows"
description: "UseArazzo and Redocly CLI (lint and Respect) compared for Arazzo: validation, running workflows, Arazzo 1.1 support, and when to choose each."
order: 1
tool: redocly
name: Redocly CLI
owner: Redocly
checked: 2026-12-15
tag: "API testing"
bottom_line:
  them: "To test an API against its OpenAPI description, or to lint and publish that description with the same tool."
  us: "To run workflows from a terminal or your own code, with Arazzo 1.1."
  both: "Validate your documents with each of them: together they catch more mistakes than either one."
summary: "Both validate and run Arazzo workflows. Redocly tests an API against its OpenAPI description; UseArazzo runs workflows from a terminal or your own code."
lead: "Both validate Arazzo documents and run their workflows, and both ran every scored workflow correctly in an independent test in November 2026. Redocly CLI is built for testing APIs. UseArazzo is built for running workflows, from a terminal or inside your own application."
better_fit:
  - "You want to test an API: Respect checks every response against the OpenAPI description, not only the criteria in the workflow."
  - "You also lint, bundle, or publish OpenAPI descriptions and want one tool for all of it."
  - "You want a mistyped `operationId` reported before the run."
  - "You need a stable release today. UseArazzo is an alpha."
rows:
  - feature: "Validates Arazzo documents"
    hint: "Arazzo versions supported"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.x"
  - feature: "Runs workflows"
    hint: "Arazzo versions supported; neither runs AsyncAPI steps"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.0.1, some of 1.1.0"
  - feature: "Runs from your own code"
    hint: "UseArazzo as a JavaScript and TypeScript library; Redocly through the `respect` command only"
    us: "yes"
    them: "no"
  - feature: "Checks responses against the OpenAPI description"
    hint: "Status code, schema, content type, and headers, on top of the workflow's own criteria"
    us: "no"
    them: "yes"
  - feature: "Catches a mistyped `operationId`"
    hint: "An operation that the OpenAPI description does not have"
    us: "no"
    them: "yes"
  - feature: "Catches a mistyped step name in an expression"
    hint: "`$steps.placeOrdr`, when the step is called `placeOrder`"
    us: "no"
    them: "yes"
  - feature: "Catches a typo in an expression's syntax"
    hint: "`.output.` instead of `.outputs.`"
    us: "yes"
    them: "no"
  - feature: "Custom rules"
    hint: "UseArazzo in JavaScript, Redocly through plugins"
    us: "yes"
    them: "yes"
  - feature: "Reports for CI systems"
    hint: "GitHub Actions annotations, JUnit, Checkstyle; both print text and JSON"
    us: "no"
    them: "yes"
  - feature: "Traces runs with OpenTelemetry"
    hint: "A span for each workflow and each step"
    us: "yes"
    them: "no"
  - feature: "Saves a run to a file"
    hint: "UseArazzo as JSON, Redocly as JSON or HAR"
    us: "yes"
    them: "yes"
  - feature: "Masks secrets in output"
    hint: "Credentials and passwords are hidden by default"
    us: "yes"
    them: "yes"
  - feature: "Sends no usage data"
    hint: "Redocly CLI sends anonymized data by default; you can turn it off"
    us: "yes"
    them: "no"
  - feature: "License"
    hint: "Both are open source"
    us: "Apache 2.0"
    them: "MIT"
  - feature: "Release status"
    hint: "An alpha's API can still change"
    us: "Alpha"
    them: "Stable"
faq:
  - question: "Can UseArazzo run the same Arazzo workflow as Redocly Respect?"
    answer: |
      Usually, if it uses only standard Arazzo. Respect also supports `x-security`, an extension for describing credentials inside the document. UseArazzo does not read it: credentials are given [from outside the document](/docs/runner/connecting-to-apis/#authentication), per API.
  - question: "Is UseArazzo or Redocly CLI better at validating Arazzo documents?"
    answer: |
      UseArazzo judged more documents correctly in API Evangelist's test of November 2026: 104 of 127, against 78 for Redocly CLI. UseArazzo also rejected more valid documents by mistake, 9 of 46 against 2. Both tools have had new releases since, so today's numbers would differ. Each one reports mistakes the other misses, so running both is reasonable.
  - question: "Can I use UseArazzo and Redocly CLI together?"
    answer: |
      Yes. Both read plain Arazzo documents, so nothing has to be converted. For example, lint with both in CI, and use the UseArazzo Runner in your application.
sources:
  - title: "Redocly CLI: respect command"
    url: https://redocly.com/docs/cli/commands/respect
  - title: "Redocly CLI: lint command"
    url: https://redocly.com/docs/cli/commands/lint
  - title: "Redocly CLI: custom plugins"
    url: https://redocly.com/docs/cli/custom-plugins
  - title: "Redocly CLI: usage data"
    url: https://redocly.com/docs/cli/usage-data
  - title: "Redocly CLI on GitHub"
    url: https://github.com/Redocly/redocly-cli
---

### Testing an API or running a workflow

Redocly's command for running workflows is called `respect`, and its documentation describes it as a way to execute API tests. After each step it compares the response with the OpenAPI description: the status code, the body, the content type, and the headers. A response that does not match fails the run, even when the workflow itself says nothing about it.

UseArazzo checks only what the workflow asks for in its success criteria. That suits a workflow that does a job, such as placing an order or refunding a customer, where an extra field in a response should not stop the run.

### Command line or library

Both have a command line tool. With Redocly, that is the only way in: its package for running workflows says it cannot be used on its own. UseArazzo's [Runner](/runner/) is a library first, and the command line tool is built on it. Your application can start a workflow, receive each step as it happens, and cancel the run.

### Arazzo 1.1

Both validate Arazzo 1.1 documents. For running them, Redocly's documentation lists the few 1.1 features that `respect` supports, such as `querystring` parameters and parameters on actions. UseArazzo runs 1.1 workflows, except for steps that use AsyncAPI.

### Mistakes each one catches

The two validators overlap less than you might expect. Redocly CLI loads the OpenAPI description and reports an `operationId` that is not in it. It also reports a value taken from a step that does not exist. UseArazzo misses both. UseArazzo checks the syntax of runtime expressions, so it reports `$steps.placeOrder.output.orderId`, where `outputs` lost its last letter. Redocly CLI accepts that one.
