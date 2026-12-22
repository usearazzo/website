---
title: "UseArazzo vs libopenapi for Arazzo Workflows"
description: "UseArazzo and libopenapi compared for Arazzo: Go or TypeScript, validation, running workflows, Arazzo 1.1 support, and when to choose each."
order: 5
tool: libopenapi
name: libopenapi
owner: pb33f
checked: 2026-12-15
tag: "Go library"
bottom_line:
  them: "To run Arazzo 1.0 workflows inside a Go program, with your own code sending the requests."
  us: "To work in JavaScript or TypeScript, to use Arazzo 1.1, or to run a workflow with one command and no code."
summary: "libopenapi brings Arazzo to Go programs and leaves the HTTP requests to you. UseArazzo is a ready-to-run tool and a TypeScript library."
lead: "libopenapi is a Go library for OpenAPI that also parses, validates, and runs Arazzo 1.0 workflows. UseArazzo does the same for JavaScript and TypeScript, adds Arazzo 1.1, and comes with a command line tool."
better_fit:
  - "You write Go and want workflows inside your own program."
  - "You want full control of the HTTP requests: you supply the code that sends them."
  - "You run workflows on a platform such as Temporal and need to replace the engine's timer with your own."
rows:
  - feature: "Language"
    hint: "The language of your own code"
    us: "JavaScript, TypeScript"
    them: "Go"
  - feature: "Command line tool"
    hint: "Validate and run without writing code"
    us: "yes"
    them: "no"
  - feature: "Validates Arazzo documents"
    hint: "libopenapi covers 1.1 through a separate project, libopenapi-validator"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.0.x"
  - feature: "Runs workflows"
    hint: "Arazzo versions supported; neither runs AsyncAPI steps"
    us: "1.1.0, 1.0.1, 1.0.0"
    them: "1.0.x, some of 1.1.0"
  - feature: "Sends the HTTP requests"
    hint: "With libopenapi you supply that code; with UseArazzo you can replace it"
    us: "yes"
    them: "no"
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
    them: "no"
  - feature: "License"
    hint: "Both are open source"
    us: "Apache 2.0"
    them: "MIT"
faq:
  - question: "Is there a Go library for running Arazzo workflows?"
    answer: |
      Yes, libopenapi has an Arazzo engine for Go. You supply the code that sends the requests. UseArazzo is written in TypeScript, so from a Go program you would call its [command line tool](/cli/).
  - question: "Does libopenapi support Arazzo 1.1?"
    answer: |
      Partly. It reads 1.1 documents, but its own validation accepts 1.0.x only, and its engine refuses several 1.1 features. The same author's libopenapi-validator validates both 1.0 and 1.1.
  - question: "Is UseArazzo or libopenapi better at running Arazzo workflows?"
    answer: |
      UseArazzo ran all 14 scored workflows correctly in API Evangelist's test of November 2026, and libopenapi 12. One of its two misses, a header parameter that was not sent, came from a gap in what the library passed on. A later release has added that information.
sources:
  - title: "libopenapi: Arazzo"
    url: https://pb33f.io/libopenapi/arazzo/
  - title: "libopenapi on GitHub"
    url: https://github.com/pb33f/libopenapi
  - title: "libopenapi-validator on GitHub"
    url: https://github.com/pb33f/libopenapi-validator
---

### Go or JavaScript

For most people the language decides. libopenapi is a Go library and UseArazzo is a set of TypeScript packages. If you want neither, the [UseArazzo CLI](/cli/) runs a workflow with one `npx` command.

### Who sends the requests

libopenapi's engine works out which operation to call and with which values, then hands that to code you write. You build the request, send it, and return the response. That is more work, and it gives you full control.

UseArazzo builds the request from the OpenAPI description and sends it. You can still replace the [HTTP client](/docs/runner/connecting-to-apis/) when you need to.

### Arazzo 1.1

libopenapi's validation accepts Arazzo 1.0.x. Its source code points to a separate project, libopenapi-validator, for 1.1. Its engine stops before the first request when a workflow uses a 1.1 feature it does not support. UseArazzo validates and runs both versions, except for steps that use AsyncAPI.
