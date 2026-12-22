---
title: "UseArazzo vs Jentic for Arazzo Workflows"
description: "UseArazzo and Jentic's Arazzo tools compared: Python or TypeScript, validation, running workflows, Arazzo 1.1 support, and where each one fits."
order: 2
tool: jentic
name: Jentic
owner: Jentic
checked: 2026-12-15
better_fit:
  - "You write Python and want to run workflows from your own code."
  - "You want a first version of a workflow generated from an OpenAPI description, with the help of an LLM."
  - "You want to call a single API operation from the command line."
  - "You want validation results as annotations in GitHub Actions."
rows:
  - feature: "Validates Arazzo documents"
    hint: "Arazzo versions supported"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.0.1, 1.0.0"
  - feature: "Runs workflows"
    hint: "Sends the requests and checks each step"
    us: "yes"
    them: "yes"
  - feature: "Runs from your own code"
    hint: "The language of the runner's library"
    us: "JavaScript, TypeScript"
    them: "Python"
  - feature: "Validates and runs with one tool"
    hint: "Jentic's Validator is an npm package, its Runner a Python package"
    us: "yes"
    them: "no"
  - feature: "Fails a CI job when a workflow fails"
    hint: "The command returns an exit code other than 0"
    us: "yes"
    them: "no"
  - feature: "Generates workflows from OpenAPI"
    hint: "With the Arazzo Generator, which uses an LLM"
    us: "no"
    them: "yes"
  - feature: "Calls a single operation from the command line"
    hint: "Without a workflow; UseArazzo does it from code only"
    us: "no"
    them: "yes"
  - feature: "Catches a mistyped `operationId`"
    hint: "An operation that the OpenAPI description does not have"
    us: "yes"
    them: "no"
  - feature: "Catches a mistyped step name in an expression"
    hint: "`$steps.placeOrdr`, when the step is called `placeOrder`"
    us: "yes"
    them: "no"
  - feature: "Catches a typo in an expression's syntax"
    hint: "`.output.` instead of `.outputs.`"
    us: "yes"
    them: "yes"
  - feature: "Custom rules"
    hint: "Both in JavaScript"
    us: "yes"
    them: "yes"
  - feature: "Reports for CI systems"
    hint: "GitHub Actions annotations; both print text and JSON"
    us: "no"
    them: "yes"
  - feature: "Traces runs with OpenTelemetry"
    hint: "A span for each workflow and each step"
    us: "yes"
    them: "no"
  - feature: "License"
    hint: "Both are open source"
    us: "Apache 2.0"
    them: "Apache 2.0"
  - feature: "Release status"
    hint: "Both can still change"
    us: "Alpha"
    them: "Alpha (Validator), beta (Runner)"
tag: "Python runner"
bottom_line:
  them: "To run Arazzo 1.0 workflows from Python, or to generate a first workflow from an OpenAPI description."
  us: "To work in JavaScript or TypeScript, to use Arazzo 1.1, or to validate and run with one tool in CI."
  both: "Generate a first workflow with Jentic's Arazzo Generator, then validate and run it with UseArazzo."
summary: "Jentic runs workflows from Python and can generate them from OpenAPI. UseArazzo validates and runs them with one tool, Arazzo 1.1 included."
lead: "Jentic offers separate Arazzo tools: a validator for Node.js, and a runner and a generator for Python. UseArazzo is one toolkit in TypeScript that validates and runs workflows, Arazzo 1.1 included."
faq:
  - question: "Is there a Python library for running Arazzo workflows?"
    answer: |
      Yes, Jentic's Arazzo Runner is a Python library and a command line tool. UseArazzo is written in TypeScript, so from a Python program you would call its [command line tool](/cli/).
  - question: "Do Jentic's Arazzo tools support Arazzo 1.1?"
    answer: |
      Jentic's Validator lists Arazzo 1.0.0 and 1.0.1. It reports an error for a 1.1.0 document and checks it against the 1.0.1 rules. The documentation of its Runner does not name the versions it supports.
  - question: "Is UseArazzo or Jentic better at running Arazzo workflows?"
    answer: |
      UseArazzo ran all 14 scored workflows correctly in API Evangelist's test of November 2026, and Jentic's Arazzo Runner 12. The two it missed both involve retrying a failed step.
sources:
  - title: "Jentic Arazzo Validator"
    url: https://github.com/jentic/jentic-arazzo-tools/blob/main/packages/jentic-arazzo-validator/README.md
  - title: "Jentic Arazzo Runner"
    url: https://github.com/jentic/arazzo-engine/blob/main/runner/README.md
  - title: "Jentic Arazzo Generator"
    url: https://github.com/jentic/arazzo-engine/blob/main/generator/README.md
---

### Python or TypeScript

For running workflows, the language often decides. Jentic's Arazzo Runner is a Python library with a command line tool. UseArazzo's [Runner](/runner/) is a JavaScript and TypeScript library, and the [UseArazzo CLI](/cli/) puts it in the terminal.

### Separate tools or one toolkit

Jentic's Validator is installed from npm and its Runner from PyPI, so a project that does both needs Node.js and Python. With UseArazzo, one command line tool validates the document and runs the workflow.

### Arazzo 1.1

Jentic's Validator supports Arazzo 1.0.0 and 1.0.1, and reports an error for a 1.1.0 document. UseArazzo validates and runs both versions, except for steps that use AsyncAPI.

### Running in CI

A CI job passes or fails on the exit code of its command. When a workflow fails, `usearazzo run-workflow` exits with `1`, so the job stops. Jentic's `arazzo-runner` prints the failed status but exits with `0`, so a script has to read the output to notice.

### Writing the first workflow

Jentic's Arazzo Generator reads an OpenAPI description and uses an LLM to propose workflows. UseArazzo has nothing like it: you write the workflow, and the [Validator](/validator/) checks it.
