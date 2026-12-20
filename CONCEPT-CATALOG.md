# Concept Catalog

A living list of the durable content themes UseArazzo can write about.
This is deliberately a different kind of list than a content calendar
(which would track individual pieces and their scheduled dates) — there
isn't one of those today, and this file isn't trying to become one. Each
entry below groups more than one potential piece of content under one
theme, so a single package or idea gets a body of content over time
instead of one-off, scattered posts.

See the `content-strategy` skill (`.claude/skills/content-strategy/`) for
the reasoning behind this structure.

**How to use this file:**
- Each concept gets a short brief: why it matters, what it covers, how it
  connects to UseArazzo.
- Add new concepts as they're found (mindhunting, keyword research,
  audience questions); don't wait for a "good enough" moment.
- Pull individual topics and headlines from a concept's brief and backlog
  when it's time to actually plan a piece; run each candidate through the
  Problem/Angle/Teach test before committing to it.
- A concept for an unpublished package stays in **planning-only** status:
  brief and backlog are fine to build now, but don't draft or publish
  guide/tutorial/reference content for it until the package is real, per
  `CLAUDE.md`'s "no concrete versions until it's real" rule.

---

## API Workflows: The Core Concept

**Status:** Live — no package required, this is pure problem-space content.

**Why it matters:** Every other concept in this catalog (parsing,
validating, running, resolving) assumes the reader already understands why
a sequence of API calls, with state, branching, and success criteria
carried across steps, is a fundamentally different thing from a single API
call. That distinction is rarely spelled out anywhere, which makes it a
genuine, underserved angle rather than a rehash of "what is an API"
(not a concept of its own: too broad. Since 2026-11-13 it exists as one
guide, the bottom rung of the ladder below, at the owner's request: build
understanding from the bottom up).

**What it covers:** What makes something a "workflow" instead of a call;
why state and step-to-step dependencies are the hard part; why treating a
workflow as a document (something you can validate and inspect) beats
treating it as a script (something you can only run).

**How it connects to UseArazzo:** It's the conceptual setup for the entire
toolkit, and the natural companion to the first blog post ("API Workflows
Are Still Improvised"), which asserts the problem without fully defining
the term.

**The ladder (owner, 2026-11-13):** four definitional guides, each
handing over to the next, the last handing over to Getting Started. Their
job is search traffic (SEO, GEO, AEO) and understanding built from the
bottom up, so each title is the search phrase and each FAQ carries the
neighbouring questions.
1. "What Is an API?" (`_guides/what-is-an-api.md`, DRAFTED 2026-11-13;
   angle: an API is a contract, not a server; one real Petstore call taken
   apart; a "What is a REST API?" section; a short OpenAPI introduction;
   ends on "one call is not enough").
2. "What Is OpenAPI?" (`_guides/what-is-openapi.md`, DRAFTED 2026-11-19;
   angle: the contract written down; the call from guide 1 found piece by
   piece in the Petstore's own description; an "OpenAPI and Swagger"
   section; a versions table; ends on "it describes operations one at a
   time, and `operationId` is the hook a sequence hangs on").
3. "What Is an API Workflow?" (below), including how it differs from an
   API. Not started.
4. "What Is an Arazzo API Workflow?" (the API workflow written down, as
   OpenAPI is the API written down; the owner's working title, website#33).
   Not started. Source to draw on and link to (owner, 2026-11-26): the
   OpenAPI Initiative now publishes "The Arazzo Specification Explained" at
   https://learn.openapis.org/arazzo/, with pages on structure, sources,
   workflows, steps, parameters, success criteria, actions, selecting
   data, composing, components, runtime expressions, and async. It is the
   natural "read the rule book next" link for this rung, and its page list
   is a check on what our guide should cover.
When a rung lands, point the previous guide's closing section and Next
steps at it.

**Owner, 2026-12-08:** rungs 3 and 4 are both wanted next. Rung 3 also
tells how API workflows used to be done before a format existed (scripts,
chained collections, and the like), so the landscape piece in the backlog
below folds into it as a section instead of standing alone. Rung 4 is the
guide about Arazzo API workflows.

**Side rung (owner, 2026-11-21):** "What Is AsyncAPI?"
(`_guides/what-is-asyncapi.md`, DRAFTED 2026-11-21, `order: 4`). It stands
beside rung 2, not on the main line: OpenAPI is the API you ask, AsyncAPI
the API that tells you. One real Streetlights message sent through the
public test broker and found piece by piece in the AsyncAPI project's own
example document; an "AsyncAPI and OpenAPI" table; version 2 against 3;
ends on "it describes operations one at a time", like rung 2. When rung 3
lands, point its `#limits` section and Next steps at it too.

**Backlog / candidate topics:**
- **A definitional guide, "What is an API workflow?"** (`_guides/`, not a
  post: evergreen, per the guide rule redefined 2026-09-22): worked through
  with a concrete multi-step example (e.g., create a resource, then use its
  ID in a follow-up call), contrasted with a single API call. Passes the
  search test, needs no package, publishable today. Pairs with the first
  blog post, which asserts the problem without defining the term.
- **A landscape piece on pre-Arazzo API workflow tooling**: list the
  approaches people used to orchestrate multi-step API calls before a
  format like Arazzo existed (Postman/Newman collections chaining
  requests, hand-written scripts, other request-chaining or orchestration
  tools), show concretely how each one works, and compare that to
  Arazzo's document-based approach. This is about tools that predate or
  exist independently of Arazzo, not other Arazzo-spec tooling. Verify
  every tool mentioned actually works the way the piece claims before
  publishing, the same diligence the Ecosystem page's entries already get.

---

## Parsing

**Status:** Live. `@usearazzo/parser` is published on npm.

**Why it matters:** Parsing is the first thing anyone building their own
Arazzo tooling has to solve, and it's the one place in the toolkit where
the audience is explicitly people writing code against Arazzo documents,
not just running them.

**What it covers:** Turning an Arazzo document (and the source
descriptions it references) into a usable in-memory structure; the source
descriptions that get pulled in along the way, including cycles between
them; error reporting when a document doesn't parse.

**How it connects to UseArazzo:** It's the foundation the CLI, Validator,
and Runner are all built on, and the one package other people building
their own tooling would reach for directly.

**Existing pieces:** the parsing guide (`_guides/`), the "List Every
Document an Arazzo Workflow Depends On" tutorial (`_tutorials/`, problem 2
of the three above), the "Parse and Validate Arazzo Runtime Expressions"
tutorial (`_tutorials/`, drafted 2026-09-30; the strings problem below,
narrowed by the owner to runtime expressions only and to one thing), the parser reference page (`_reference/`), the npm
announcement field-notes post. A getting-started tutorial (problem 1 as an
outline script) was drafted and cut on 2026-09-22: it did not pass the
test below.

**Tutorial backlog** (one tutorial per problem, never per function; a
tutorial is planned from this list, not from the reference's table of
contents. **The test, owner 2026-09-22: the headline is something people
search for before they know the package exists.** A getting-started page
fails it by definition; the README and the reference serve that reader):
- **Problem 1, with a purpose:** "Render an Arazzo workflow as Markdown."
  Reviewers, README readers, and the people who own the API do not read
  workflow YAML. Parse with defaults, walk the tree, emit a table per
  workflow (step, what it calls, success criteria, outputs). Unproven
  search demand; check before drafting.
- **Problem 3:** "Report every problem in an Arazzo document with line
  numbers." Strict parsing throws on the first syntax error; a linter or
  editor plugin needs a diagnostic with a line and a column and the rest
  of the tree intact. Tolerant mode plus source maps. Seed material:
  `git show d461165:_guides/arazzo-document-parsing.md`, "Tolerance and
  positions"; sample `adopt-a-pet.broken.arazzo.yaml` under
  `assets/guides/arazzo-document-parsing/`.
- **Problem 1, the strings (DONE 2026-10-01 for runtime expressions):**
  "Parse and Validate Arazzo Runtime Expressions"
  (`_tutorials/parse-arazzo-runtime-expressions.md`). One thing only:
  parse an expression into a tree, tell valid from invalid with the exact
  offset, run that over a document, and end on where parsing stops and
  Arazzo document validation begins. The end result is a playground
  micro-app. Follow-ups this leaves open: criterion conditions
  (`parseCriterionCondition`), and, now that the Validator is published, the
  "which expression belongs in which field" rules that were cut from this
  tutorial as document validation.
- **Criterion objects (owner, website#35, recorded 2026-12-06):** a
  tutorial for parsing and validating Criterion Objects, the sibling of the
  runtime expressions one and the follow-up it left open. Covers the
  `simple` condition (`parseCriterionCondition`) and, by the issue's
  title, the criterion as a whole (`context`, `type`, `regex` / `jsonpath`
  / `xpath` conditions). Same shape: one thing, a playground micro-app as
  the end result, and a closing section on where parsing ends and Arazzo
  document validation begins. Verified facts to reuse from the parsing
  guide: a chained comparison fails, `&&` binds tighter than `||`, an
  operand cannot contain `=` (`$request.query.a=b == 1` and
  `$response.body#/a=b == 1` both fail), and a `jsonpath` criterion is
  the way out (`$.pets[?@['a=b'] == 1]`). Needs a headline that passes the
  search test before drafting.
- Not a tutorial: "parse from a URL", "parse from a string", or any other
  input-shape variant. With default options the only difference is the
  argument; the reference's Inputs section covers all four.
- **Not parser-only (owner, 2026-09-22):** "What does this workflow
  actually call?" (resolve each step's `operationId` to method and path in
  the OpenAPI document its source description names). The Arazzo version
  of OpenAPI's most-asked "list all endpoints" question, but a path item
  and anything under it can be a `$ref`, so the lookup needs a
  dereferenced OpenAPI tree: parser plus resolver. Park it under Resolving
  until the resolver has content of its own.

**Mindhunting note (2026-09-22):** OpenAPI's parsing questions transfer to
Arazzo almost one to one and are the better source of evidence than the
toolkit's own issues, since few people parse Arazzo yet. "List all
endpoints" has no parser-only answer (see the parked item above); "circular / relative
`$ref`" maps to source descriptions (done); "which line is the error on"
and "is it valid" map to the expression-check and line-number tutorials;
YAML gotchas (`version: 1.0` as a number, `yes`/`no`) are FAQ material.

**Backlog / candidate topics:**
- **"Build Your Own Arazzo Parser" series** — the strongest DIY-instinct
  content in the catalog, written honestly enough that the real complexity
  shows, not a simplified toy version that makes it look easy:
  1. Reading and validating the raw document shape: what an Arazzo
     document actually contains, and the first decisions a parser has to
     make about it.
  2. Resolving source descriptions and handling cycles between them: the
     part that looks simple until a document references another document
     that references it back (the real bug class behind
     usearazzo/arazzo-toolkit#139/#142).
  3. Surfacing useful errors: why a parse failure needs to say *where* and
     *why*, not just that it failed (the design problem behind
     `ParseError` and #140/#141).
  Each part should end with what the real parser does differently from
  the reader's first working version, not just what it does.

---

## Validating

**Status:** Live. `@usearazzo/validator` is published as an alpha (2026-10-04), with an API
reference at `/docs/validator/`.

**Why it matters:** This is the point where a broken workflow document
gets caught before it costs a failed run or a confused code reviewer, and
where LSP-compatible diagnostics become the path to real editor tooling.

**What it covers:** Semantic validation and linting for Arazzo documents,
beyond what a JSON Schema check alone would catch; diagnostics shaped for
editors and CI, not just a pass/fail result.

**How it connects to UseArazzo:** It's the second of the three products,
and the natural next concept to build out once it publishes, using the
Parsing concept as the template (guide + tutorial + reference together).

**Backlog / candidate topics (do not draft until published):**
- DONE as a blog Explainer (2026-10, `validate-arazzo-documents-from-the-command-line`):
  what "semantic" validation catches that schema validation alone doesn't — this one *can* be written now,
  since it doesn't require the package to exist, only honest explanation
  of the problem space.
- Once published: a getting-started tutorial for validating a real Arazzo
  document and reading the diagnostics.
- Once published: how the LSP-compatible diagnostics map to editor
  tooling, aimed at people building editor integrations.

---

## Running

**Status:** Live. `@usearazzo/runner` is published as an alpha (on the site
since 2026-10-25), with an API reference at `/docs/runner/` and a release
post. The Getting Started guide runs a two-step workflow with it.

**Why it matters:** This is where a hand-maintained script that calls an
API step by step gets replaced with a document that can be validated,
run, and inspected after the fact.

**What it covers:** Executing an Arazzo workflow against live APIs
described by OpenAPI source descriptions, step by step, including
cross-document workflow references via
`$sourceDescriptions.<name>.<workflowId>`.

**How it connects to UseArazzo:** The third product, and the one the
architecture diagram on `/runner/` already explains visually; content here
can lean on that diagram as the "show the end result" step.

**Answer-engine signal (owner's observation, recorded 2026-11-13):** the
question "what is the best arazzo specification runner out there?", asked
of Perplexity, Gemini, and ChatGPT, listed UseArazzo in the first three
positions every time. Running content already reaches answer engines, so
pieces here should keep answering that kind of question directly (what it
runs, against what, how to start). Re-ask the same question after each
Running piece lands to see whether the position holds.

**Tutorial backlog (owner, website#33, recorded 2026-11-13):** three
tutorials, one per unit of execution, smallest first. Each still needs a
headline that passes the search test before drafting.
- Execute a single OpenAPI operation.
- Execute a single Arazzo step.
- Execute a single Arazzo workflow.

**Guide backlog (owner, website#33):** a guide around Runner
authorization: how credentials reach the API calls a workflow makes. The
facts are already in the reference (`/docs/runner/#authentication`) and
the `/runner/` page's Authentication section; the guide is the
problem-space reading on top of them.

**Observability backlog (owner, recorded 2026-11-19):** the runner's
event stream shipped in 1.0.1-alpha.34 (toolkit#355, #356, #362; reference
at `/docs/runner/#observability`). Three pieces, in this order, one job
each. Each still needs a headline that passes the search test before
drafting.
1. **Blog post, with the release.** The announcement: until now a run
   reported only at the end, which left a failing workflow in CI, or an
   agent's run, opaque. What shipped: events from every building block,
   `Redactor` for credentials, and document locations (URI, JSON Pointer,
   LSP range with `sourceMap`). One short example, then what comes next:
   the logging, stream, and OpenTelemetry adapters (toolkit#85).
2. **Tutorial, next.** One use case, runner only, verb-first steps: debug
   a failing workflow with runner events. Break the Petstore workflow,
   attach an observer writing redacted JSON lines, find the failing
   criterion from its `values`, open it in the editor from
   `location.range`, then turn on `captureBodies` to see the response
   behind it. Every feature appears for a reason, not as a tour.
3. **Guide, after the OpenTelemetry adapter ships.** The problem-space
   reading: observability for API workflows (what to log, events versus
   traces, keeping credentials out of telemetry). It waits for the adapter
   so it can show spans instead of describing them. Asked for again by
   the owner on 2026-12-08.
4. **Tutorial: a concrete logger and an OpenTelemetry integration**
   (owner, 2026-12-08). One use case, verb-first: wire a real logger to
   the runner's events, then send the same run to OpenTelemetry and read
   it as a trace. Check first what the package ships for this
   (toolkit#85) and build only on what exists. It may be one tutorial or
   two (logger, then OpenTelemetry); decide when planning it.

**Tutorial: validating inputs (owner, 2026-12-08).** Checking the inputs
given to a workflow against the JSON Schema in its `inputs` before the
run starts, which `run-workflow` does since toolkit#420 (scope confirmed
by the owner the same day). Give it a headline that passes the search
test.

**Backlog / candidate topics:**
- **"Build Your Own Arazzo Runner" series** — the guide-stage (pre-publish)
  companion to the parser series; doesn't need the package to exist to
  write honestly, since it's about the real problems, not the package:
  1. Executing a single step against a live API described by an OpenAPI
     source description: the easy part, and where it stops being easy.
  2. Carrying state between steps: passing one step's outputs into a
     later step's inputs across an entire workflow.
  3. Success criteria and branching: deciding whether a step succeeded,
     and what the workflow does next when it didn't.
  4. Retries and the run trace: how many attempts a step took, which
     action got selected, and reporting that back once the workflow ends.
  Once the package publishes, add a fifth part on cross-document workflow
  references (`$sourceDescriptions.<name>.<workflowId>`), and a separate
  getting-started tutorial that runs a real workflow end to end using
  `@usearazzo/runner` itself rather than a hand-rolled version.

---

## Resolving (source descriptions)

**Status:** Live but unpublished by design. `@usearazzo/resolver` has no
product page (per `CLAUDE.md`, it's for people building their own Arazzo
tooling, not a product to market) and is referenced only in "Built With"
sections, the docs hub, and `llms.txt`.

**Why it matters:** Dereferencing and resolving source descriptions is a
real, separate problem from parsing, and it's exactly the kind of
lower-level detail the audience building their own tooling cares about
even though it will never get a marketing page.

**What it covers:** Resolving relative and absolute source description
references, `resolve.baseURI` behavior, the working-directory resolution
fix tracked in usearazzo/arazzo-toolkit#147/#148.

**How it connects to UseArazzo:** Mention, don't market, per the product
page conventions; content here is closer to engineering notes than to a
pitch.

**Existing pieces:** the resolver reference page (`_reference/`), the
resolver npm announcement post, and the "Resolving Arazzo Documents" guide
(`_guides/`, drafted 2026-09-22; vendor-neutral, names no package).

**Tutorial backlog (owner, website#33, recorded 2026-11-13):** two
tutorials, one on dereferencing and one on bundling an Arazzo document.
The owner's note says the CLI interface is "included already"; check what
the published CLI offers for these before drafting, and show only commands
that exist.

**Backlog / candidate topics:**
- "What does this workflow actually call?" (parked here from Parsing, see
  above): resolve each step's `operationId` to method and path through a
  dereferenced OpenAPI source description. Parser plus resolver tutorial.
- A field-notes style piece on the relative-path resolution bug and fix
  (#147/#148), in the same honest, technical voice as the parser's own
  field-notes post.

---

## OpenAPI 3.2 source descriptions (cross-cutting)

**Status:** Live. OpenAPI 3.2.x source descriptions parse, resolve,
validate, and run since 1.0.1-alpha.48 (toolkit#463, 2026-12-13). The
compatibility table, the Parser, Resolver, and Runner references, and
`llms.txt` say so; three dated posts that said otherwise carry update
notes.

**Why it matters:** OpenAPI 3.2 is the first release in years that changes
what an API call can be, not just how it is described: a `QUERY` method and
arbitrary methods under `additionalOperations`, a whole query string as one
`in: querystring` value, responses that arrive as a stream (JSON Lines,
NDJSON, JSON text sequences, Server-Sent Events), and security schemes
named by URI. Arazzo 1.1.0 already speaks part of it (`in: querystring`),
so anyone running workflows against a 3.2 API hits these first. Few tools
handle them yet, which makes this an early, underserved angle rather than
a rehash.

**What it covers:** What each 3.2 change means for a workflow step: how a
`QUERY` or custom-method step is located and sent; how a `querystring`
value is serialized (form data by its Encoding Objects, JSON
percent-encoded as one value) and why its name in the step need not match
the operation's; reading a streamed response as the array of its items and
writing criteria and outputs against it; credentials for a scheme an
OpenAPI 3.2 security requirement names by URI; `$self` as the base for
relative references.

**How it connects to UseArazzo:** Every package touches it (parser and
resolver read 3.2, the Runner executes it, the Validator checks the Arazzo
side), so content here shows the whole toolkit on one current topic. The
honest limits are part of the story: streamed responses are read whole,
not item by item, and the request builder underneath needed local patches
to send `querystring` parameters and parse streamed bodies.

**Search terms to test before titling:** "openapi 3.2 query method",
"openapi 3.2 querystring", "openapi 3.2 streaming" / "itemSchema",
"openapi server-sent events", "arazzo openapi 3.2". Check them with the
keyword step in `content-strategy` before committing to a headline.

**Backlog / candidate topics:**
- **Field notes post, close to the release.** What it took to run Arazzo
  against OpenAPI 3.2: the gaps found on the way (the request builder
  could not send a querystring or parse a stream; a security requirement
  keyed by a URI was never resolved, now fixed upstream in ApiDOM 7.5.0;
  the 3.2 text shows no example of such a key), what ships, and what does
  not yet (live streaming, AsyncAPI). Prose by the owner, per the
  `content-strategy` scope rule.
- **Guide: "What OpenAPI 3.2 changes for API workflows".** The
  problem-space reading, one section per change, each ending in what a
  workflow author writes differently. Links the `what-is-openapi` guide's
  3.2 row (`QUERY` method, streamed answers).
- **PUBLISHED 2026-12-20 as a guide, "Streaming JSON"** (`_guides/streaming-json.md`):
  JSON Lines, NDJSON, JSON text sequences, and Server-Sent Events, the
  formats themselves, vendor-neutral. The tutorial below links back to it.
- **Tutorial: assert on a streamed response.** One use case, runner only:
  a step against a Server-Sent Events or JSON Lines endpoint, criteria
  (`$response.body#/0/data`, a `jsonpath` filter over the events) and
  outputs read from the items. Needs a public or containerized endpoint
  that streams; find one before planning.
- **Tutorial or guide section: search with `QUERY` and `querystring`.**
  A step that sends a structured query in the body (`QUERY`) versus one
  that sends it as the whole query string, and when each fits.
- **Reference-adjacent explainer: credentials for URI-named security
  schemes.** Short, for the few documents that use them: the requirement
  key is the credential's name, written exactly as the document writes it.

---

## Security and Trust

**Status:** Live. The `/security/` page and the homepage "Enterprise
ready" section went up 2026-12-07, with the first post, "Can You Trust a
Tool With Your API Keys?".

**Why it matters:** A workflow runner reads API descriptions and calls
APIs with the reader's credentials. Someone evaluating it for a team, or
approving it, asks where documents and keys go and whether the package
is the code they read, before any feature matters.

**What it covers:** What a tool sends over the network; open source as
auditability; signed releases, provenance, and SBOMs, and how a reader
verifies them; keeping credentials out of output.

**How it connects to UseArazzo:** The toolkit has checkable answers to
each question, on one page. Content here is written for the reader's
question, not the release pipeline: the owner cut a section on pipeline
internals from the first post as insignificant to the reader.

**Backlog / candidate topics:**
- **Guide about security (owner, 2026-12-08).** Evergreen and
  vendor-neutral like every guide: the problem space of trusting a tool
  that calls your APIs (what to ask, how to verify an npm package before
  running it, what provenance and an SBOM do and do not tell you).
  UseArazzo only in Next steps. Needs a search-phrase title.

---

## CLI (cross-cutting)

**Status:** Published 2026-10-10 as an alpha with `validate` (wraps the
Validator). `run-workflow` (wraps the Runner) shipped 2026-12-05,
toolkit#414. `run-operation` and the Discovery commands are ideas
(toolkit #84).
Reference at `/docs/cli/`, release post `2026-10-10-arazzo-cli-on-npm`, Explainers
`validate-arazzo-documents-from-the-command-line` and
`run-arazzo-workflows-from-the-command-line` (2026-12-10).

**Why it matters:** It's the one-command-across-the-toolchain story, and
the concept that ties Parsing, Validating, and Running together for
someone who just wants a command line, not a library.

**What it covers:** `validate` and `run-workflow` today; `run-operation`
and the discovery commands planned (toolkit #84), built on the Validator
and Runner libraries underneath.

**How it connects to UseArazzo:** Genuinely "Built With" the other two
products, unlike Validator or Runner's pages (where that framing was
backwards).

**Backlog / candidate topics:** "Validate Arazzo workflows in CI" (a
tutorial: GitHub Actions step, `--fail-severity`, JSON report as an
artifact) is the obvious first one now that `validate` is real.

**Blog post: the Runner in the CLI (owner, 2026-12-08).** `run-workflow`
got its post on 2026-12-10, drafted by AI and published the same day: `run-arazzo-workflows-from-the-command-line`. Angle: a workflow
that validates is not a workflow that works, and only the API can tell
the two apart. Every command takes one of the two canonical samples by
URL, so it runs as pasted. Not a feature tour of the flags.
