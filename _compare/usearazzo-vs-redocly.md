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
  us: "To run workflows from a terminal or your own code."
  both: "Lint the OpenAPI description and test the API with Redocly CLI, then run the workflow from your own code with UseArazzo."
summary: "Both validate and run Arazzo workflows. Redocly tests an API against its OpenAPI description; UseArazzo runs workflows from a terminal or your own code."
lead: "Both validate Arazzo documents and run their workflows, and both ran every scored workflow correctly in an independent test in December 2026. Redocly CLI is built for testing APIs. UseArazzo is built for running workflows, from a terminal or inside your own application."
better_fit:
  - "You want to test an API: Respect checks every response against the OpenAPI description, not only the criteria in the workflow."
  - "You also lint, bundle, or publish OpenAPI descriptions and want one tool for all of it."
  - "You need a stable release today. UseArazzo is an alpha."
hints:
  otel: "A span for each workflow and each step; Redocly uses OpenTelemetry only for its own usage data"
  openapi-32: "Redocly runs `QUERY` operations, but not `additionalOperations`"
  openapi-2: "Also known as Swagger; Redocly does not take the address from the file"
  own-code: "UseArazzo as a JavaScript and TypeScript library; Redocly through the `respect` command only"
  responses: "Status code, schema, content type, and headers, on top of the workflow's own criteria"
  custom-rules: "UseArazzo in JavaScript, Redocly through plugins"
rows:
  - feature: "Reports for CI systems"
    hint: "GitHub Actions annotations, JUnit, Checkstyle; both print text and JSON"
    us: "no"
    them: "yes"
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
      They are close. In API Evangelist's test of December 2026, UseArazzo judged all 126 scored documents correctly and Redocly CLI 124. The two it got wrong were invalid documents that it accepted. Redocly CLI also lints the OpenAPI descriptions themselves, so running both is reasonable.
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

Both validate Arazzo 1.1 documents. For running them, Redocly's documentation lists the few 1.1 features that `respect` supports, such as `querystring` parameters and parameters on actions. UseArazzo also runs only part of 1.1: parameters on actions and `querystring` parameters work, but [some 1.1 features do not run yet](/docs/runner/#arazzo-1-1), such as Selector Objects, step timeouts, and `dependsOn` on a step.

### Mistakes each one catches

Both validators load the OpenAPI description and report an `operationId` that is not in it. Both report a value taken from a step that does not exist. UseArazzo also checks the syntax of runtime expressions, so it reports `$steps.placeOrder.output.orderId`, where `outputs` lost its last letter. Redocly CLI accepts that one.
