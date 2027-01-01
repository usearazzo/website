# CLAUDE.md

Project context for AI assistants working on the UseArazzo website.

## Project Overview

Jekyll static site for UseArazzo — a JavaScript/TypeScript toolkit for Arazzo, the OpenAPI
Initiative's specification for multi-step API workflows. Hosted on GitHub Pages at
`https://usearazzo.com/`.

Three products (the toolkit is pre-1.0; APIs may change before the stable release):
- **CLI** — `@usearazzo/cli`, one command-line interface across the toolchain, binary `usearazzo`.
  **Published as an alpha (2026-10-10) with `validate`** (wraps the Validator's `validateURI`);
  **`run-workflow` shipped in 1.0.1-alpha.42 (2026-12-05, toolkit#414)** and wraps the Runner
  (`-w`, `--inputs` JSON or file, `--server [source=]url`, `--verbose`, `--json`, `-f format[=file]`
  (toolkit#501, 1.0.1-alpha.52, 2026-12-29: replaced `-r` here and `-o` in `validate`, whose "could not finish" code became 2),
  `--timeout`, `--max-steps`, secrets masked; exits 0 completed or ended, 1 failed, 2 could not
  run, 130 Ctrl-C; config key `runner.load` / `runner.execute`). Both take `<document>`, never
  `<uri>`. **The site shows only commands that exist** (owner, 2026-12-05): `run-operation` and the
  Discovery commands (toolkit#84, #82) were removed from `/cli/`, `llms.txt`, and the reference.
  `/cli/` sections (2026-12-06, owner: running sections then bare command list was odd): Overview,
  Installation, then one section per command under a "Commands" sidebar group (`#validate`,
  `#run-workflow`: purpose, usage line, demo, key options, link to its reference section), In CI
  (cards only for what applies to every command), Built With, FAQ. The CLI reference sidebar groups entries under
  "Commands" and "General" (toc items with `group`; `code: true` shows a command in monospace,
  `_layouts/reference.html` and `.page-sidebar-group` in `main.css`). The built-in input check of
  `run-workflow` needs three optional `@hyperjump` packages; an in-place upgrade or a
  later `npm install` of other packages left them out once, and the run then warns and skips the check.
  Reference at `/docs/cli/`, called the "CLI reference" everywhere (a CLI has no API; its primary CTA
  is "Read the CLI reference"); every output on it and on `/cli/` was captured from the npm copy
  (1.0.1-alpha.6) on 2026-10-10. alpha.7 followed the same day with identical `src/`, so the
  outputs still hold (a final review re-ran them all against alpha.7 on 2026-10-10). Known quirk: a YAML syntax error has `code: 0`, so stylish output
  leaves its code column blank.
- **Validator** — `@usearazzo/validator`, **published as an alpha** (2026-10-04). Semantic
  validation and linting for Arazzo documents, LSP-compatible diagnostics, opt-in JSON Schema
  validation. Its product page sells the idea and hands the details to `/docs/validator/`, the API
  reference; the page's terminal demo is real `@usearazzo/cli` output (same two runs as `/cli/`).
- **Runner** — `@usearazzo/runner`, **published as an alpha** (1.0.1-alpha.10, announced on the site
  2026-10-25). Programmatic only. Since 1.0.1-alpha.11 (2026-10-25, toolkit#271) the entry point is the
  `ArazzoRunner` facade (`load(uri, options)` then `execute(workflowId, options)`), documented in
  `/docs/runner/#arazzo-runner`; `/runner/` shows the facade only. The four building blocks it wires
  (`DocumentRegistry` → `OpenAPIOperationExecutor` → `StepExecutor` → `WorkflowExecutor`) stay public. No "Coming next" anywhere: the owner removed every coming-next section and sentence from the
  site, the READMEs, and the org profile (2026-10-25); Reference at `/docs/runner/`; its outputs were
  captured on 2026-10-25 against the `swaggerapi/petstore3:1.0.28` container (the image the toolkit's
  e2e test pins), because the public petstore3.swagger.io answers every `placeOrder` with a 500.
  Sample: `https://usearazzo.com/petstore-order.arazzo.yaml` (moved to the site root 2026-12-05 so
  examples carry a short URL; its source is `_includes/samples/petstore-order.arazzo.yaml`, rendered by
  the stub `petstore-order.arazzo.yaml` and by a second stub at the old
  `assets/reference/runner/petstore-order.arazzo.yaml`, kept because the toolkit READMEs on GitHub and
  npm link there; edit only the `_includes` copy, and keep the stubs free of a trailing newline or the
  output stops being byte-identical. Since 2026-12-05 it also runs against the public
  petstore3.swagger.io, which answers `placeOrder` with 200 again. Its three body conditions were
  rewritten 2026-12-05 from JavaScript property access (`$response.body.id`, which the Runner accepts
  but Arazzo does not define) to JSON Pointers (`$response.body#/id`), line count unchanged.
  `/petstore-order-broken.arazzo.yaml` (a plain static file at the root) is the same workflow with one
  warning (line 126, `stepId: verify order`) and one error (line 132, `output.orderId`). Its line 146 reads `orderStatus` from `placeOrder` (2026-12-22): the renamed step can't be named in an expression, and since alpha.50 the Validator reports a `$steps` reference to a missing step, which would be a third problem. The `/validator/`
  and `/cli/` terminal demos validate it and then the fixed file (`No problems found`) by their live
  URLs, captured 2026-12-05. Regenerate it with sed from the `_includes` copy if that file changes, and
  re-capture both demos. **These two files are the site's canonical samples** (owner, 2026-12-05):
  examples that only read a document use their live URL, so they run as pasted; a bare
  `petstore-order.arazzo.yaml` only where the file is the reader's own (CI, a project, a downloaded
  copy they edit). The CLI, Validator, and Runner references and the three product pages follow this.
  The parser and resolver references, the parsing and resolving guides, and the two tutorials keep
  `adopt-a-pet` / `onboarding` on purpose: their examples need local source descriptions, `$ref`s,
  and cycles. The homepage hero, its "How it works" pipeline, and the getting started guide use the
  order workflow too since 2026-12-05 (`find-a-pet` and its `run.mjs` were deleted; their old URLs under `/assets/guides/getting-started/` and the guide's `#get-the-sample` anchor now 404, accepted because nothing on the site links them). The public
  Petstore answers `placeOrder` again, so `/runner/` dropped its Docker step.
  Dated posts are left as written. It was the toolkit fixture, source URL made
  absolute, the `sessionToken` workflow output dropped: the Petstore labels a plain-text login body
  `application/json`, so `$response.body` is undefined). Findings from that run: the Runner does not
  apply `default`s from a workflow's `inputs` schema; a missing entry file threw ApiDOM's
  `ResolveError`, not a runner error (fixed in 1.0.1-alpha.18, toolkit#272: now `DocumentLoadError`);
  the README's sample URL `ui.usearazzo.com` does not resolve in DNS.
  **Since 1.0.1-alpha.29 (2026-11-11, toolkit#346, breaking) `executeOptions` is a map keyed by the
  source description name of the entry document** (`{ petstoreAPI: { server } }`; the old flat bag
  throws `source-description-not-found`), and `securities` is a typed option given per API. alpha.28
  (toolkit#343) added the `reference` load option for document retrieval, kept separate from API
  calls. Reference sections `#document-retrieval`, `#source-options`, `#authentication` (with
  `#securities` and `#request-interceptor` under it); `/runner/` has a short `#authentication`
  section. Every claim there was run against the npm copies on 2026-11-11 with local servers
  (mutual TLS with openssl certificates). Findings: a bare `new FileResolver()` in a private
  `resolve.resolvers` list cannot load a local document, it needs `fileAllowList`; a wrong
  credential form is sent broken, not dropped (`basicAuth: 'user:pass'` gives `Basic Og==`). An authenticating proxy through a custom `httpClient` (undici `ProxyAgent`) was run too.
  The 2026-10-26 post's example was updated to the keyed shape the same day (owner: "fix everything").
  The reference's Document retrieval section opens with the two HTTP stacks (API calls: `httpClient`,
  global `fetch`; documents: ApiDOM reference's Axios resolver, 15 s timeout, five redirects, a
  per-process cache of six documents for two minutes) and lists `resolverOpts` (`#retrieval-options`).
- **References document the public surface, not every export** (owner, 2026-12-06: maintaining every exported symbol is counter-productive). `@usearazzo/runner` exports about 29 internal pieces (assemblers, normalizers, resolvers, indexes, `AssemblerError`, `ExtractionError`, ...) that the reference deliberately leaves out; do not add them to make the list complete.
- **The Runner reference is five pages since 2026-12-05** (owner asked; it was 17,900 words and 59 headings, too long for a person and past what agents' fetch tools read whole): `/docs/runner/` (overview: install, quick start, exports, `ArazzoRunner`, document retrieval, the four building blocks, `DocumentRegistry`, versions), `/workflows/` (`WorkflowExecutor`, control flow, composing, inheritance, cancellation), `/connecting-to-apis/` (options per API, `OpenAPIOperationExecutor`: server, HTTP client, authentication, standalone; first published as `/servers-and-authentication/` and renamed minutes later with no redirect, and `StepExecutor` moved to `/workflows/`, so every topic on the page fits its name), `/observability/`, `/errors/`. Sub-pages are `_reference/runner-<name>.md` with `permalink`, `order`, and `nav_title`; `_layouts/reference.html` turns a package with several pages into a page list in the sidebar (the current page's `toc` under it), a fifth breadcrumb level, the section as H1, and Previous / Next links. `llms.txt` lists the sub-pages under their overview. **Old links keep working**: the overview ends with a script mapping every moved anchor (43 of them) to its new page, because the npm READMEs that link `/docs/runner/#authentication` and the like cannot change; keep the map when moving a section again. Section names below still describe where content lives, now on these pages.
- **Observability, 2026-11-19 (toolkit#355, #356, #362, released as 1.0.1-alpha.34).** The runner
  reference has an `#observability` section (the toolkit README links to it) with `#observer`,
  `#events`, `#request-events`, `#redactor`, and `#locations`, plus `captureBodies`, `observer`,
  and `sourceMap` rows in the option tables and `location` / `values` on the result records ("Records
  never hold request or response data" was dropped: `values` holds what a criterion read, a whole
  body only as `[body]`). Every output was captured from the alpha.34 code on 2026-11-19 against
  `swaggerapi/petstore3:1.0.28`, run on port 8081 because 8080 was taken on the capture machine;
  the page shows 8080. Findings: an `async` observer that rejects is ignored by the runner, so Node's
  unhandled-rejection handling ends the process (the page says to catch); the Petstore serves its
  OpenAPI document on one line, so operation ranges sit on line 0. `/runner/` mentions the observer
  in its trace card and in one FAQ entry; `llms.txt` has an Observability bullet.
- **Product page structure, 2026-11-11 (owner's requests).** `/runner/` has an `#authentication`
  section telling the fallback order (execute options, request interceptor, custom HTTP client)
  with sidebar sub-entries; `/validator/` has "From Your Code" (`#code`) beside "From the
  Terminal", with real `validateURI` output for the terminal demo's document, and a short
  Installation; `/cli/` lists its command groups as sidebar sub-entries. Sidebar sub-entries use the
  reference layout's markup (`<div class="pl-3 space-y-2 mt-2">`, links `text-gray-500 text-xs`).
  The validator reference intro points at the CLI. FAQs were extended with practical questions
  (Runner 15, CLI 11, Validator 9 entries; the Runner's 15th, on logging a run, added 2026-11-19), every answer run against the npm copies first; the
  owner asks for these as "how do I" questions (server, server variables, CI, exit codes).

**All five packages are on npm** (parser 2026-09-08; resolver 2026-09-18; validator 2026-10-04; cli 2026-10-10; runner by 2026-10-25). For any future package, verify with
`curl -s -o /dev/null -w "%{http_code}" https://registry.npmjs.org/@usearazzo/<pkg>` rather than
trusting `"private": false` in a `package.json`, which only means publish*able*. Never add
`npm install` instructions, "Published" badges, or `npmjs.com/package/@usearazzo/*` links (they are
dead) for a package until it actually resolves. Link to the monorepo's `packages/<name>` tree instead.

Lower-level packages `@usearazzo/parser` and `@usearazzo/resolver` have no product page by design —
they're for people building their own Arazzo tooling, per the org's own framing. Each has an API
reference page, `/docs/parser/` and `/docs/resolver/` (see "Package reference pages" below).

All three products (plus parser/resolver) live in one monorepo:
[usearazzo/arazzo-toolkit](https://github.com/usearazzo/arazzo-toolkit).

## Not on this site

SpecLynx's product line (Editor, OpenAPI Toolkit, Language Service, ApiDOM) is **not** ported here —
those are SpecLynx products. UseArazzo's own roadmap (Language Service, Editor, VS Code Extension,
GitHub Actions, Agent Skills, MCP Server, MCP Compiler, Arazzo Transformers — see the
[org profile README](https://github.com/usearazzo/.github/blob/main/profile/README.md)) is
unbuilt; don't add product pages for roadmap items ahead of the code.

## Tech Stack

- **Jekyll** via `github-pages` gem (~232)
- **Tailwind CSS** 3.4.17 as a **generated, committed stylesheet** (`assets/css/tailwind.css`,
  ~17 KB), not the Play CDN script. See "Page performance" below for why and how to regenerate
- **Prism.js** v1.29.0 for syntax highlighting (JS, TS, YAML, JSON, Bash); scripts from cdnjs,
  theme CSS self-hosted, both only on pages with `prism: true`
- **Vanilla JavaScript** (no framework)
- **No npm/Node dependencies in the repo** (no `package.json`). Node is needed only to regenerate
  the Tailwind file, via `npx`, when a page gains a class it does not have yet

### Page performance (2026-09-10)
- **Tailwind is a static file.** The Play CDN script (127 KB of JavaScript compiling the page's
  CSS in the browser, render-blocking, "not for production" per Tailwind's docs) held every page
  at ~90 performance with FCP 2.2 s / LCP 2.9 s; the generated file scores 100 with 1.2 s / 1.5 s
  and rendered pixel-identical on /, /docs/, /runner/, and the tutorial. Inputs:
  `tailwind.config.js` (repo root, content globs, excluded from the Jekyll build) and
  `_tailwind/input.css`. **Regenerate whenever a page gains a Tailwind class the file does not
  have yet**, or the class silently does nothing:
  `npx --yes tailwindcss@3.4.17 -c tailwind.config.js -i _tailwind/input.css -o assets/css/tailwind.css --minify`.
  `.github/workflows/tailwind.yml` regenerates on push and PR and fails when the committed file is
  stale. The globs include `assets/js/**` so classes toggled from JavaScript are picked up. The
  `<link>` sits where the CDN `<script>` was, after `main.css` and page stylesheets, so the
  cascade is unchanged. Brand colour utilities (`.text-primary-dark` etc.) are plain rules in
  `main.css`, so Tailwind runs on its default config.
- **Hero images ship as WebP with the PNG kept.** Front matter `image.webp` (optional) names a
  WebP sibling of `image.path`; the guide, tutorial, and post layouts and the docs hub and blog
  index cards render `image.webp | default: image.path`, while `image.path` (PNG) stays the
  Open Graph and JSON-LD image, where WebP support is still patchy. The heroes are flat
  brand-green artwork, so WebP q90 is 16 to 20 KB against 130 to 350 KB PNG. Generate with
  Pillow: `Image.open(p).convert('RGB').save(p[:-4] + '.webp', 'WEBP', quality=90, method=6)`.
  Every post, guide, and tutorial hero has one; a new hero needs the PNG (for OG) and the WebP.
- **No server-side syntax highlighting** (`highlighter: none` plus kramdown
  `syntax_highlighter_opts.disable` in `_config.yml`). Rouge, on by default under `github-pages`,
  wrapped every token of every fenced block in a span, about 800 per docs page and 20 to 45 KB of
  HTML, which Prism then discarded when it re-highlighted in the browser. kramdown still emits
  `<pre><code class="language-x">`, which is all Prism needs; code blocks render identically. Side
  effect: inline `<code>` no longer carries Rouge's `language-plaintext`, so Prism's theme no longer
  touches it and `.post-content code` in `main.css` styles it as written (the override rule that
  fought Rouge was removed).
- **The Prism theme is self-hosted** (`assets/css/prism-tomorrow.min.css`, MIT, provenance in its
  header): a render-blocking stylesheet on a third-party origin cost ~800 ms for 1.3 KB. The
  Prism scripts still come deferred from cdnjs.
- **Prism loads only where `prism: true`**: `head.html` gates the theme CSS and the six scripts on
  it. `_config.yml` defaults set it for posts, tutorials, guides, and reference; `cli`, `validator`,
  and `runner` set it in their own front matter. A new page with code blocks needs the flag or its
  code renders unstyled. Pages without code (home, docs hub, blog index, ecosystem, about, legal)
  skip the cdnjs connection and a render-blocking stylesheet.
- `head.html` preconnects to `cdnjs.cloudflare.com` only when Prism loads. (An interim step
  pinned the Tailwind CDN URL to dodge its per-load 302; the static file made that moot.)

### Analytics (2026-12-06, usearazzo/usearazzo#2)
- **GoatCounter** (`usearazzo.goatcounter.com`), chosen as the simplest free option (Plausible
  has no free plan). One `async` script at the end of `head.html`, rendered only when
  `jekyll.environment == "production"` (GitHub Pages builds in production; `jekyll serve` does not
  count). `/privacy/` describes what it records, taken from GoatCounter's privacy page: totals per
  page, no cookies, no IP stored. That text assumes the per-pageview option in GoatCounter's
  settings stays off (its default); turning it on means rewriting the privacy page.

### Jekyll Plugins
- `jekyll-feed` — RSS feed
- `jekyll-sitemap` — sitemap.xml generation
- `jekyll-seo-tag` — Open Graph, Twitter Cards, canonical URLs, basic JSON-LD

## Build & Serve

```bash
bundle exec jekyll serve        # Dev server (localhost:4000)
bundle exec jekyll build        # Build to _site/
```

## File Structure

```
_config.yml                      # Site config (title, url, baseurl, plugins)
_layouts/
  base.html                      # HTML skeleton: head, nav, content, footer, org schema
  default.html                   # Wraps content in container (inherits base)
  post.html                      # Blog post layout (breadcrumb, byline, TechArticle JSON-LD)
  guide.html                     # Guide layout: product-page two-column shape, sidebar TOC from
                                 # front matter `toc`, "Updated" date, TechArticle + BreadcrumbList
  tutorial.html                  # Tutorial layout: a copy of guide.html with the breadcrumb, JSON-LD,
                                 # and back link pointing at /docs/#tutorials. Keep the two in step
  reference.html                 # Package reference layout: outline sidebar from `toc` (items may
                                 # carry `children`, rendered indented like the Runner page's
                                 # Architecture sub-entries), breadcrumb Home / Docs / Package
                                 # reference, "Updated" date (no version line, see "No concrete versions"),
                                 # npm + Source links, no hero, no author byline, TechArticle
                                 # (about: SoftwareSourceCode) + BreadcrumbList JSON-LD
_includes/
  head.html                      # <head> with seo tag, meta, CDN scripts
  nav.html                       # Responsive navbar with dropdowns
  footer.html                    # Footer with links and social icons
  schema-organization.html       # Organization JSON-LD (included sitewide)
  faq.html, faq-schema.html      # FAQ <dl> and FAQPage JSON-LD from `faq` front matter (product
                                 # pages, guide and tutorial layouts; homepage uses the schema one)
  share-buttons.html             # Social share icons (Bluesky/LinkedIn/Mastodon/X), used on blog posts
_data/
  features.yml                   # The twelve features: homepage cards and footer links (see "Homepage")
_posts/
  YYYY-MM-DD-title.md            # Blog posts (Markdown, rendered with post layout)
_tutorials/
  slug.md                        # Tutorials (Markdown, tutorial layout), output at /docs/tutorials/<slug>/
_guides/
  slug.md                        # Guides (Markdown, guide layout), output at /docs/guides/<slug>/
_reference/
  <package>.md                   # Package API reference (Markdown, reference layout), output at
                                 # /docs/<package>/. One page per published package
assets/guides/<slug>/            # Sample documents a guide's code runs against, served as-is so
                                 # readers can download them; every number in the guide must be
                                 # reproducible from these files
assets/tutorials/<slug>/         # Same for tutorials, plus the finished script the tutorial builds
                                 # (readers download it; keep it byte-identical to the final listing)
pages/
  homepage.html                  # Landing page (permalink: /), see "Homepage" below
  blog.html                      # Blog index (permalink: /blog/); empty-state when site.posts is empty
  docs.html                      # Docs hub (permalink: /docs/), redone 2026-09-10 on the shape of
                                 # stoplight.io/guides at the owner's request: no sidebar,
                                 # full-width page, left-aligned headings and leads like
                                 # speclynx.com's hub since 2026-11-12 (owner; it was centred). Hero gradient band (title, intro, three jump
                                 # pills #guides #tutorials #packages; guides come first), then three bands alternating
                                 # white / #F0F5E7 tint, each a centred heading, one-line lead, and
                                 # a row of compact cards (assets/css/docs.css, loaded via the
                                 # page's `stylesheets` front matter). .docs-grid is a plain
                                 # left-aligned grid (1 / 2 / 3 columns); a short row leaves its
                                 # slots empty (the owner chose this over centred cards and over
                                 # the old full-width image-left card). Tutorial and guide cards: thumbnail
                                 # (16:9 crop of the hero), status badge only when set, title,
                                 # `summary` front matter (one sentence; falls back to
                                 # `description`), one filled button. No "Updated" date on cards.
                                 # Each band fills to three with dashed placeholder cards
                                 # (owner's request 2026-09-10): the first says "More ... on the
                                 # way" with a Discussions link, the rest are aria-hidden ghosts
                                 # shown only at three columns (lg); below that they would just
                                 # add scroll, so docs.css hides them.
                                 # They also cover the zero-guides case, so the old empty-state
                                 # branch is gone.
                                 # Package cards are all static (badge, name, one-line blurb,
                                 # filled "API reference" for published ("CLI reference" on the CLI card), outline "README on
                                 # GitHub" for the rest). No spec
                                 # section: the Ecosystem page's #spec covers it
  ecosystem.html                 # "Arazzo Ecosystem" registry of Arazzo resources: ONE page
                                 # at /ecosystem/ with hash sections in this order: #spec #tools
                                 # #articles #videos #examples #other #curation. Product-page
                                 # sticky sidebar (hidden below lg, like /cli/), hero gradient
                                 # header, full-width bands alternating white / #F0F5E7 tint
                                 # (assets/css/ecosystem.css). YouTube entries are click-to-play
                                 # (2026-10-21): a thumbnail link (i.ytimg.com hqdefault, play
                                 # button in CSS, data-video="<id>") that main.js swaps for a
                                 # youtube-nocookie.com iframe on click. Thirty live embeds froze
                                 # the page; never go back to embedding players up front. Without
                                 # JS the link opens YouTube. Otherwise pure HTML, no JS, no other
                                 # per-entry data-* attributes: a filter bar, star
                                 # picks, JS-computed counts, "recently added", nav pills, nav
                                 # cards, and six sub-pages were all built and removed at the
                                 # owner's request ("simple and easily maintainable"); don't
                                 # reintroduce any unasked. The page was named "Learn" first;
                                 # the owner renamed it Ecosystem. All entry URLs are
                                 # curl-verified before listing; never invent one. Entry
                                 # snippet and acceptance bar in CONTRIBUTING.md. UseArazzo's
                                 # own TOOLS are listed since 2026-12-06 (website#38, owner:
                                 # an authoritative page missing our tools hurts us; agents
                                 # answer from it): one entry per package in its job's group
                                 # (Validator + CLI in Lint & validate, Runner in Run &
                                 # test, Parser + Resolver in Libraries), maker "UseArazzo",
                                 # linking the site page, no badge. Placement rule: in
                                 # the group for their job, together, at the END of the
                                 # group, alphabetical among themselves (never one
                                 # UseArazzo block: agents answer per job). The public
                                 # text promises no position ("no ranking"). A package gets its entry in the change that
                                 # publishes it; roadmap items never. Our own articles,
                                 # guides, and tutorials stay off the page (owner's call,
                                 # same day). Linked in nav and footer.
                                 # Read ECOSYSTEM-REJECTED.md (repo root, excluded from
                                 # the build) before a sweep, and add a row with the reason
                                 # for everything left out: session transcripts are deleted
                                 # after a while, so this file is the only record. Read every
                                 # article in full before listing it; a sample with invalid
                                 # Arazzo (bad runtime expressions) is a reason to reject.
  cli.html                       # CLI product page: validate and run-workflow, both published
  runner.html                    # Runner product page, published; run sample, Coming Next callout, inline SVG
                                 # architecture (the same SVG is in _reference/runner.md; keep the two in step)
  validator.html                 # Validator product page, sidebar nav, published; real CLI demo + install
  about.html                     # Mission, team, track record, "Built on SpecLynx" credit
  privacy.html, terms.html       # Legal pages
tailwind.config.js               # Content globs for the generated Tailwind file; regenerate command
                                 # in its header comment. Excluded from the Jekyll build
_tailwind/input.css              # The three @tailwind directives the generator compiles
.github/workflows/tailwind.yml   # CI: regenerates assets/css/tailwind.css and fails if it is stale
assets/
  css/tailwind.css               # GENERATED, committed. Do not edit by hand; regenerate (see above)
  css/docs.css                   # Docs hub only (bands, cards, placeholders); loaded via front matter
  css/main.css                   # Custom CSS + CSS variables
  css/ast-tree.css               # Tree and graph figures (<figure class="ast">), used by the parsing
                                 # guide, which has no ASCII trees left. Real text, no JS, no images;
                                 # a wide figure scrolls sideways inside itself on phones. Three forms:
                                 # (1) .ast-tree, a nested <ul> drawn top-down with CSS connectors, for
                                 # syntax trees; (2) .ast-tree.ast-side, the same list drawn left to
                                 # right, for document outlines (deep and leafy); (3) an inline SVG in
                                 # .ast-scroll, for documents that point at each other (the cycle
                                 # graph). Node colour names what a node is: ast-cond / ast-rex /
                                 # ast-ptr / ast-lit (grammars), ast-doc (document node), ast-gone
                                 # (dropped field, red dashed). <em> in a node is its position line;
                                 # .ast-problems is the strip of reported problems under a tree.
                                 # Loaded via `stylesheets` front matter. Kramdown passes the block
                                 # through only if the HTML has no blank lines inside it
                                 # No `role` on these figures: the Nu checker rejects a role on a
                                 # <figure> that has a <figcaption>; `aria-label` alone is fine
  js/main.js                     # Mobile menu, lightbox, heading anchors, guide FAQ toggles, line
                                 # numbers for code blocks (put `{: .numbered}` on the line after a
                                 # fenced block; an excerpt adds `data-start="27"`. The gutter is a
                                 # separate element beside <code>, styled in main.css, so Prism and
                                 # copy-paste ignore it; no Prism plugin is loaded for this).
                                 # Loaded ONCE, deferred, from head.html. A second synchronous
                                 # include in footer.html ran every DOMContentLoaded handler
                                 # twice (two FAQ click listeners cancelled each other out);
                                 # it was removed 2026-09-07, do not re-add
  images/                        # Logos (incl. asyncapi-logo.svg), favicons, team/ headshots
robots.txt                       # Sitemap directive (uses Jekyll variables)
llms.txt                         # LLM crawler discovery file
```

## Branding

- Logo: the "Fork" mark (`assets/images/logos/usearazzo-logo.svg`, sourced from
  `usearazzo/branding/svg/fork.svg`) — a square tile depicting "one step splits, two run, they
  rejoin," a metaphor for Arazzo's branching/parallel workflow execution. Variants:
  `usearazzo-logo-light-ui.svg` (white tile, for dark backgrounds like the footer),
  `usearazzo-logo-deep.svg` (moss tile, white glyph), `usearazzo-glyph.svg` (glyph only).
- CSS custom properties: `--color-primary-dark: #17210D` (brand "ink"), `--color-primary-light:
  #3A6B1F` (darkened brand green — the raw "moss" `#6BA543` fails 4.5:1 text contrast on white, and
  even a ~4.8:1-on-paper shade measured under 4.5 in Chrome/Lighthouse's actual renderer, so this
  one carries real margin — verify empirically with Lighthouse's `color-contrast` audit, not just
  the WCAG formula on paper, before trusting a shade close to the 4.5 line), `--color-accent:
  #94C83D` (brand "leaf", decorative only — never body text), `--color-moss: #6BA543` (secondary
  green for gradients/hover).
- Favicons were rasterized from `fork.svg` via `google-chrome --headless --screenshot` — see git
  history for the exact commands if regenerating. (Pillow *is* available now, so resizing and
  cropping can be done in Python; ImageMagick and rsvg-convert are still absent.) `favicon.ico` is a hand-built PNG-in-ICO container (Python stdlib `struct`).
- No LaunchList/newsletter widget — SpecLynx's site had one, UseArazzo's doesn't.

## Homepage

**Hero since 2026-12-05 (owner):** eyebrow, H1, lead, credibility line, and CTAs in the left column with the Fork mark on the right (from `xl` up, so the headline stays on one line), and below that row a full-width tabbed terminal: `run` types `npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml` one option per line and shows its verbatim output (26rem panel that follows the newest line; `main.js` treats a prompt spanning several lines as the command), `validate` runs the broken file's URL. Tried and rejected that day: the terminal beside the text (lines wrapped), a stacked hero without the logo, and a condensed result card with a copyable command box ("confusing"). Popular tools (Bun, Turborepo, Step CI, Biome, Redocly Respect) keep the hero short and put long demos in a block of their own.

Reworked 2026-11-13 on the shape of speclynx.com's GTM homepage (owner: "similar things where it applies"). Hero: the eyebrow and H1 span the full width above the two columns so each sentence is one line from `md` up (`.hero-title-wide`; beside the terminal it wrapped to four lines), then "Get started" (the getting started guide) and "GitHub" CTAs, and a tabbed terminal (`data-terminal-tabs`, tabs `run` / `validate`) in place of the logo; `run` is the first tab (owner: run is primary) and is a real Node REPL session (owner's idea, 2026-11-13): import, `ArazzoRunner.load`, `execute`, then `result.status` and `result.outputs`, captured against the public Petstore with 1.0.1-alpha.29 and the guide's fixed `find-a-pet.arazzo.yaml` (feed the REPL one line at a time, it does not wait for an `await` on piped stdin). The `undefined` lines the REPL prints after each `const` and the welcome banner are left out ("lot of noise"). Rejected on the way: a bare `node run.mjs` with step ticks ("doesn't demonstrate anything") and `cat run.mjs` plus its output ("a lot of noise"). `validate` is the guide's captured output. Sections are left-aligned, never centred. "How it works" is one inline SVG pipeline (Describe, Validate, Run, Read the trace; `#how-it-works .pl-*` in `main.css`), four cards whose contents mirror the getting started sample and its run, with a stacked variant below `lg`; a first version of four small icons over HTML captions was replaced as too weak. "The tools" is one bordered list of rows, including Parser and Resolver rows that link to their references. "Community" pairs "Built in the open" with "Get help from the maintainers". No testimonials until there are real, attributed quotes. Not ported: SpecLynx's featured-product panel. Compatibility and Roadmap stay; the roadmap is the same compact row list as the tools (eight big cards outweighed the five tools that exist). The `validate` tab shows only the run with the two errors (a second "No problems found" run left the terminal empty). The `run` session ends with `result.steps.map(...)` and `result.outputs`, so the hero's "what happened at each step" is shown. The `<title>` ("The Foundational OS for Arazzo API Workflows") is the owner's, leave it. No "we" in homepage copy (owner). `.border-primary-dark` / `.border-primary-light` were used on several pages but defined nowhere until this pass; they are plain rules in `main.css` now.

**Homepage FAQ (2026-11-19, usearazzo/usearazzo#2 item 16).** The last section, `#faq`, after Community. Fourteen short questions (reshaped 2026-11-19 on the pattern of vaultaire.app's homepage FAQ: answer in the first words, one fact per question, a worry question about keys leaving the machine; the section has its own card look, `.home-faq-*` in `main.css`, and a `HowTo` JSON-LD block mirrors the "How it works" pipeline; before that the list was cut from seventeen the same day, owner: too many for a homepage; the server override and step failure questions stay on the Runner page, three others were folded into neighbouring answers) phrased the way an agent choosing a tool asks them (task questions first). They live in the page's `faq` front matter (the guide format: Markdown answers, root-relative links), and that one list renders the visible `<dl>`, the `FAQPage` JSON-LD, and the "Frequently asked questions" section of `llms.txt`, so edit the front matter only. "How is UseArazzo different from other Arazzo tools?" names no other tool and links `/ecosystem/#tools` (owner's choice; keeps the no product-vs-product rule). "Who is behind UseArazzo?" carries the one SpecLynx mention outside About (owner asked for the question, 2026-11-19).

The FAQ list was tested on 2026-11-19 with seven agents (three listing questions blind, four judging the homepage text with and without the FAQ; one model family, so weak evidence). All four picked UseArazzo either way. They asked for running in CI, server override, failure behaviour, Runner feature coverage, and validation depth, which were added. "Production ready, even as alphas" is the owner's claim; agents read it as contradicting "APIs may change", so the answer adds "pin an exact version". A bundling question was added and dropped the same day (owner). Open observations, not acted on: all four agents named Redocly's Respect as the main alternative, read "15 years of combined experience" as small, and saw the "How it works" text twice (wide and narrow SVG).

**Feature cards (2026-12-15, owner, on the pattern of vaultaire.app's feature grid).** `#features` (no visible heading or lead, owner: not necessary; the section carries an `aria-label`) sits between "Why API workflows still get improvised" and "How it works" (renamed from "What it does" the same day): twelve cards (`.feat-*` in `main.css`), each with a green top right corner (owner), an outline icon, two or three short sentences checked against the references, and a "Learn more" link (same wording on every card, owner, as on Vaultaire; a `sr-only` span names the subject for screen readers and search engines) to the section that shows the feature. The cards and the footer's Features links (owner, as in Vaultaire's footer) and the Features list in `llms.txt` come from one list, `_data/features.yml`. The org profile README (`usearazzo/.github`, "Features") carries a hand-kept table of the same twelve with shorter texts, so change it too when a feature changes. That README follows the homepage section order since 2026-12-15 (demo, problem, features, how it works, tools, compatibility, enterprise, community), then roadmap and team; its "Enterprise ready" bullets shorten the homepage cards, so keep the claims in step with `/security/`. The footer reads logo and tagline, features, then the link columns on the same four-column grid. There are no pages per feature, on purpose: the links go to the product and reference pages. Titles follow Vaultaire's ("Duress Mode", "Device Sync"): two or three words that name the feature, no slogans or sentences (owner rejected "No more glue code" and "Write the login once" as titles); the text does the selling. The word "deterministic" must stay (owner: it resonates). The set is aimed at workflow practitioners in `AUDIENCE-NOTES.md`; "No private extensions" was dropped as meaningless to someone new to Arazzo. The cards replaced the three "Why UseArazzo" pillars. No "Why UseArazzo" heading anywhere, the org profile included (owner: the reader asks that question and the content answers it). The improvised text was rewritten in plain sentences with a customer refund as the example, because a pet order reads as a toy there; the terminal and the pipeline keep the Petstore.

**Independent coverage (2026-12-15, owner).** `#coverage` ("Tested and reviewed by others", `.ext-*` in `main.css`) sits between Enterprise ready and Community: one wide panel with both scores from API Evangelist's Arazzo Conformance suite (owner: one card, not two), and below it one verbatim quote each from Bruno Pedro (October 2026) and Kin Lane (2026-08-21, owner's choice). It is not called testimonials, because neither author says they use the toolkit; website#42 stays open for real quotes. The scores come from the suite's `docs/data/*.json`, contested cases left out: Runner 14 of 14 (run 2026-11-11, alpha.29; Redocly Respect also has 14, so never say "the only" or "the best" there) and Validator 104 of 127 (run 2026-11-15, alpha.32; 38/44 on 1.0.1, where Jentic ties, plus 66/83 on 1.1.0; the official JSON Schema has 90, the next validator 78). Both moved to the run of 24 December on 2026-12-25 (14 of 14 and 126 of 127, alpha.50; Redocly 124), and the validation score to the rerun of 25 December the same day (126 of 126). Recheck the numbers, the month, and the "more often than any other tool" claim when the suite reruns. Lane's sentence goes on "not the project to pin a pipeline to", so the cut is marked `[…]` and the attribution says it was written before the first npm release, the reason Lane gave; never drop that while the quote stays. Below the quotes, a slim card (owner overlooked a plain line) names the apidays / Platformable API Landscape, which lists UseArazzo under Orchestration and "API protocol/specification tools" (checked in its page source 2026-12-15); its description of UseArazzo is not quoted, because it came from our side. Text sizes follow speclynx.com's testimonials (quote at 16px normal weight, serif quote mark, the rest 14px); the quote is in italics and a card holds only the quote and its attribution, which also carries our context ("On picking the UseArazzo Runner as one of the three"). Our own sentence under a quote read as part of it, and a semibold quote, a card heading, and a green note box were all rejected (owner); larger bold quotes took too much space, and a single three-column panel was tried and rejected. The section has the pale green `#F0F5E7` ground (owner: too much white), Community is grey, and the FAQ white.

**Node.js on the homepage (2026-12-26).** Enterprise ready ends with a slim full-width card under the four (`.en-slim`, no figure: a small official Node.js logo that links to nodejs.org (owner asked for it; `assets/images/logos/nodejs-logo.svg`, `nodejsDark.svg` from nodejs.org, never recolour or redraw it, keep the link), a title, one sentence linking the older Node.js post, and five small version pills 18 to 26), and the FAQ has a fifteenth entry, "Which Node.js versions does UseArazzo run on?". A full card with the Node.js logo and version hexagons was built first and judged too prominent: the four cards answer "can I trust this?", a runtime requirement answers "can I install this?", and it outweighed the security cards. Keep it slim. The same fact is in the JSON-LD: `softwareRequirements` ("Node.js 18 or newer") in the three `SoftwareApplication` blocks and `runtimePlatform` in the reference layout. Dropping Node.js 18 in the toolkit means changing all of these. The logo rule: the OpenJS Foundation trademark policy (2021-01-12) allows a logo only as a link to the project's home page, official file, unmodified; a logo promoting a product on a website needs written permission.

**No roadmap on the homepage (2026-12-15, owner).** The "On the roadmap" section was removed: eight unbuilt items outweighed the tools that exist. The list lives in the org profile README, linked from "Built in the open" in Community, and in `llms.txt`, where it tells agents what does not exist yet. Mentions of a homepage roadmap elsewhere in this file are history.

**Enterprise ready and `/security/` (2026-12-07, owner: the homepage lacked trust, security, and compliance; modelled on sourcemeta.com's "Enterprise Ready" and jentic-api-scorecard's README section).** The homepage has a section `#enterprise` between Compatibility and Roadmap: four white cards on the grey ground (documents stay in your environment, auditable, signed releases, open standard), each led by a small inline SVG figure (`.en-*` in `main.css`, the pipeline's palette, `aria-hidden` because the card text carries the meaning; the terminal figure is real `npm audit signatures` output for a project installing `@usearazzo/cli` alpha.44), and a button to `/security/`. A first version was a dark ink band with text-only cards; the owner found the green ground questionable and asked for visuals. Roadmap, Community, and FAQ swapped their white / grey grounds to keep alternating. The cards lead to `/security/` (`pages/security.html`, on the product-page shape since the owner asked for it to be nicer: sidebar, a facts row `.sec-facts`, a data-flow figure and a four-stage release pipeline figure that reuse the `.en-*` figure styles and scroll sideways on a phone (`.sec-scroll`), every command run on the page shown in the one terminal-window style (three static `.terminal` blocks, no `code-block`, so the page needs no `prism: true`; the owner caught two styles side by side), the what-ships table, SLSA Build Level 3 cards, verify commands, the SBOM and its three limits, reporting). A review of toolkit#442 (2026-12-07) corrected the wording: the GitHub attestation says the publish workflow attested the bytes the registry serves, not that it built them, and until toolkit#442 both provenances named the commit before the version bump (alpha.44's names `ce4ffb8`, built from `6523cdb`). #442 fixes that: `release.yml` runs on `main` (test, bump, tag), then starts itself on the new tag, and that run publishes, so the provenance names the tagged, built commit. One click still releases and the npm trusted publisher stays `release.yml`. Footer Legal column and `llms.txt` link it. **The page is the single source for the supply chain detail** (owner, 2026-12-07: no second copy to maintain): the toolkit's `.github/SECURITY.md` keeps only supported versions, the reporting address, and a short paragraph linking here. `security.txt` at the repo root renders `/.well-known/security.txt` (RFC 9116; `Expires` is computed as build time plus 180 days, so it renews on every push). **The signing claims (SLSA Build Level 3, GitHub build provenance, signed SPDX SBOM, `publish.yml`) come from toolkit#442 and became true with 1.0.1-alpha.45 (2026-12-07)**. The page's `npm audit signatures` block is real output, captured 2026-12-07 in an empty directory with `@usearazzo/cli` 1.0.1-alpha.44 (110 packages, 50 with attestations; the counts move with the dependency tree, re-capture when they do). The `gh attestation verify` output block is real too: captured 2026-12-07 against 1.0.1-alpha.45, the first release through the new pipeline (toolkit run 47882597458), with gh 2.106.1 run from a scratch copy because the machine's gh 2.45 has no `attestation` command (it prints nothing without a TTY; `script -qec` captured it). The SBOM extraction command was run as well (110 packages), and both a wrong `--signer-workflow` and a tampered tarball exit 1. That release was verified end to end the same day: ten attestations (provenance and SBOM for each of five packages), all signed by `publish.yml` at the tag and naming the tagged commit `932acb2`; release assets identical to the attested SBOMs; OSV-Scanner clean. Checked 2026-12-07: no telemetry or update-check dependency in any package; `npm audit signatures` verifies today's packages. Not claimed, on purpose: FIPS (the toolkit does no cryptography of its own), containers, paid support. Owner's decisions 2026-12-07: the heading stays "Enterprise ready"; no support card yet (support may later come as part of donations); the branch goes live only after the first signed release. The level is self-assessed and the page says so.

## Compare pages (2026-12-15, owner)

`/compare/` (`pages/compare.html`) and one page per tool at `/compare/usearazzo-vs-<tool>/` (the `compare` collection in `_compare/`, `_layouts/compare.html`): Redocly CLI, Jentic, Spectral, Speakeasy openapi, libopenapi. This replaces the old habit of never comparing products. Linked from the footer's Compare block, the homepage (`#coverage` and the FAQ), `/validator/`, `/runner/`, and `llms.txt`; and, since the section grew to six pages, the header menu (after Docs; owner).

- **Every score comes from API Evangelist's published Arazzo Conformance results**, cited with date and tested version on each page (the exception to "No concrete versions"). Scores live only in `_data/compare.yml`. The rank column is UseArazzo's own, by total documents judged correctly (the suite publishes no ranking), and the page says so; the pages are built on the newest published run, and the owner wants its date said clearly: the month in headings and score boxes, past tense, plus the line that new releases would score differently. Never write the first place as a present fact. For running workflows UseArazzo ties with Redocly, so never claim first place alone there. Never publish a score from a local rerun. When the suite publishes a new run, update the data file (append to `runs`, which feeds the history table at `/compare/#history`), the numbers in the pages' prose and FAQs, and the homepage `#coverage` rings. The pages moved to the run of 21 December 2026 on 2026-12-22 (same tool versions as November; UseArazzo 100, Redocly 74, after six expected answers were corrected); the execution results were still those of 11 November. On 2026-12-25 they moved to the run of 24 December, published after api-evangelist/arazzo-conformance#3 updated the suite's tools: UseArazzo 126, Redocly 124, Speakeasy 121, Jentic 39 (its 1.1.0 results now count as declined), Spectral and libopenapi 38; workflows 14, 14, Jentic 12, libopenapi 13. Later that day validation moved to the run of 25 December (api-evangelist/arazzo-conformance#4, proposed by UseArazzo and disclosed in the history note: the 1.0.1 pet-coupons example is contested, so 126 documents are scored instead of 127; no score changed). The execution results stay those of 24 December. The history table keeps every published run, two in one month included (owner, 2026-12-25). The results table sorts by `rank`; `tools` stays in the matrix's column order (runs are rows and tools are columns, so the table grows downwards; each run links to its file in the suite's `results/`).
- UseArazzo's score was measured with `--json-schema-validation`, which is off by default; the compare pages say so. The homepage `#coverage` section is a forked line since 2026-12-22 (`.ext-fork`, after the Fork logo: it splits, passes the test and the listing on the left and the reviews on the right, and joins again; the scores are ring charts whose dash length is `326.7 * score / total`; owner: four equal cards read odd, and slim rows were rejected before that); its results card links only to `/compare/`, which carries that note and the link to the suite.
- Features come from each project's own docs or from running it. The "Catches ..." rows were run on 2026-12-15 (one mistake at a time in `petstore-order.arazzo.yaml`): UseArazzo missed a misspelt `operationId` and a reference to a step that does not exist. Since 1.0.1-alpha.50 it reports both (run 2026-12-22, codes 9050310 and 9160100), and the pages say so.
- **One feature table feeds all pages** (owner, 2026-12-22). `matrix` in `_data/compare.yml` is the table on `/compare/`, and each tool page starts with the same rows, showing UseArazzo and its own tool. Add a feature there, never by hand on the tool pages. Rows with `running: true` are skipped for tools that do not run workflows. A page's `rows` hold only what the matrix lacks (under "More about UseArazzo and ..."), and its `hints` replace the hint of a matrix row by `id`.
- Source description rows (run 2026-12-22): UseArazzo says "no" to AsyncAPI, because one lookup rule is not support (owner). Redocly's OpenTelemetry "no" was checked by capturing what `respect` 2.98.0 sends: one "command ran" usage event per run, nothing per workflow or step.
- Page order follows vaultaire.app/compare/vaultaire-vs-obscura/ (owner): feature table, results, the main differences, "Where X Is the Better Fit", "Bottom Line" (two verdict cards and a "Use both" strip), then the try-it box, Sources, FAQ, and More Comparisons last. A "Which One to Choose" block at the top was replaced by it. Every page says when the other tool is the better choice. No logos, names only, with a non-affiliation line.
- On the Jentic page and in the tables, Jentic's runner is the Python one; its TypeScript runner is unreleased.

## Header "Get started" button

The header has no "Open Source" dropdown since 2026-11-13 (owner, as on speclynx.com): the GitHub icon covers it on desktop and a plain "GitHub" link in the mobile menu; Discussions stays in the footer and the homepage Community section.

`_includes/nav.html` ends with a "Get started" button linking to `/docs/guides/getting-started/` (owner, 2026-11-12, as on speclynx.com). It is `.nav-cta` (brand green `--color-primary-light`: the owner found black wrong beside the logo). Since 2026-11-13 `.primary-cta` is the same green sitewide, with ink as its hover state; no primary button is black. On desktop it shows from `lg` up only, because between 768px and 1023px the nav has no room and it wrapped; the mobile menu carries it as its last item.

## Page sidebars on mobile

Ported from speclynx.com (website#27). Every sidebar (product pages, ecosystem, guide, tutorial, reference layouts) is `<aside class="page-sidebar">` with a `.page-sidebar-toggle` button and `nav#page-sidebar-nav.page-sidebar-nav`, inside a `flex flex-col lg:flex-row` wrapper. From `lg` up it is the sticky left column. Below `lg` it is a sticky "On this page" bar under the header that expands into the same nav and names the section in view; `main.js` handles toggling, `aria-current="location"`, closing on link click, outside click, or Escape, and sets `--page-sidebar-bar` for anchor offsets. Never hide a sidebar with `hidden lg:block` again. `html, body` use `overflow-x: clip`, not `hidden` (hidden makes body its own scroller and breaks window scroll events and sticky); body is `min-h-full`, and the lightbox locks scrolling on `<html>`.

## Inline Links in Body Text

Use `class="text-primary-light underline hover:no-underline"` for links inside paragraphs. This ensures links are distinguishable by more than color alone (Lighthouse accessibility requirement).

## Heading Anchors

JavaScript in `main.js` auto-generates `#` anchor links on headings with IDs and on first headings inside sections with IDs. Uses `:scope >` selector to avoid duplicates from nested sections.

`scroll-margin-top: 80px` on `[id]` elements prevents anchors from hiding under the sticky header.

## AEO (Answer Engine Optimization)

### Schema.org JSON-LD Structured Data
- **Organization** — sitewide via `_includes/schema-organization.html` (name, logo, email, sameAs). Carries `"@id"` (the site root URL) so other JSON-LD blocks can reference it, e.g. blog posts' `"publisher": { "@id": ... }`
- **SoftwareApplication** — on `/validator/`, `/runner/`, and (since the package published
  2026-10-10) `/cli/` (category, license, author).
- **BreadcrumbList** — on each product page (Home > Product Name)
- **Person** — on About page (both co-founders with jobTitle, URLs, sameAs)
- **FAQPage** — on each product page
- **WebSite/WebPage** — auto-generated by `jekyll-seo-tag`

### FAQ Sections
Each product page has a visible FAQ section at the bottom with matching `FAQPage` JSON-LD. Since
2026-12-06 (website#15) both come from the page's `faq` front matter, the guide format (Markdown
answers, root-relative links), through `_includes/faq.html` (the collapsible `<dl>`, parameter
`class`) and `_includes/faq-schema.html` (the JSON-LD). Guides and tutorials use the same two
includes; the homepage uses only the schema include, because its list has its own card look. Edit
the front matter only. Questions name the product and Arazzo ("Which Arazzo versions does the
UseArazzo CLI support?", never "does it"), because each JSON-LD question is read on its own.
Answers go through kramdown, so prose apostrophes come out curly; code spans keep straight quotes.

### robots.txt / llms.txt
Both use Jekyll front matter (`layout: none`) so Liquid variables resolve.

### install.md (2026-12-31)
- `/install.md` is a set of steps a coding agent executes to set up the CLI and validate a project's
  Arazzo documents. The format is Mintlify's proposal (https://github.com/mintlify/install-md), not a
  standard; never call it one in site copy. `/setup.md` serves the same bytes for those who guess that
  name. Link only to `/install.md`.
- **Single source: `_includes/install.md`.** The stubs `install.txt` and `setup.txt` at the root render
  it through `permalink`. They are `.txt` on purpose: a root `.md` file without front matter also
  becomes an HTML page at `/install/` and a sitemap entry, and one with front matter is served as HTML.
  Keep the stubs free of a trailing newline. The include passes through Liquid, so wrap any `{{ }}` or
  `{% %}` in `raw` tags.
- **Everything in it is safe to run without asking.** It never runs the user's workflows, edits their
  files, or adds CI; those are offered in the final report. The one workflow it runs is the sample,
  from an empty temporary directory, because the CLI reads the project's configuration file from the
  current directory (a `runner` key made for the project stopped the sample with exit code 2).
- **Keep `@latest` and `--no-js-config` in its commands.** Without `@latest`, `npx` uses a copy in the
  project's `node_modules`, and an old one printed `No problems found` for a document with an error.
  Without `--no-js-config`, `validate` runs the code of the project's `usearazzo.config.mjs`.
- Check it whenever CLI commands, exit codes, output, or Node.js requirements change: run every
  command in it, then give it to a fresh agent in a throwaway project.

### Answer-engine polish (2026-12-06, usearazzo/usearazzo#2 item 13, modelled on vaultaire.app)
- **`robots.txt` mirrors Vaultaire's**: `User-agent: *` plus the same fifteen named crawlers in the
  same order (Vaultaire's fourteen plus `Applebot-Extended`), each `Allow: /` with
  `Content-Signal: search=yes, ai-input=yes, ai-train=yes` (owner chose all yes). No `Disallow`:
  Vaultaire's `/go/` is their own redirect path. A crawler that matches a named group ignores the
  `*` group, so any future `Disallow` must be repeated in every named group.
- **`llms-full.txt` is a quick-answer inventory, not full text** (owner's choice; Vaultaire's is the
  same shape). One entry per guide, tutorial, and reference page from the page's `answer` front
  matter (`query`, the question it answers; `text`, a short answer that leads with the answer;
  `related`, root-relative paths). A docs page without `answer` is left out, so **a new guide,
  tutorial, or reference page needs an `answer`**, checked against the page like any other copy.
  `llms.txt` ends with a "Discovery files" section linking it, the sitemap, and the feed.
- **Guide `sources`** (optional front matter, list of `{title, url}`): primary sources the guide
  rests on (specifications, RFCs, release notes), rendered as a "Sources" section after the FAQ with
  a sidebar link, and as `citation` in the TechArticle JSON-LD. Five guides have one; getting
  started has none. Every URL curl-checked; no tool repositories. A guide `answer` follows the
  vendor-neutral rule: it names no UseArazzo package (`related` links the reference instead).
- **Tutorial HowTo**: a toc item with `step: "<one-line instruction>"` becomes a `HowToStep` in a
  `HowTo` JSON-LD block (`_layouts/tutorial.html`); "The end result" and "Next steps" carry no
  `step`. Google retired HowTo rich results in 2023, so the Rich Results Test does not show it; it
  is for other answer engines.
- TechArticle blocks (guide, tutorial, reference, post layouts) carry `mainEntityOfPage`.
- `head.html` has `{% feed_meta %}` (the feed's `<link rel="alternate">`).
- The default `image` in `_config.yml` is a hash with width, height, and alt, so pages without a
  hero send `og:image:width/height/alt` and `twitter:image:alt`. A page's own `image` hash merges
  over it key by key, so a hero must set `path`, `width`, `height`, and `alt`, or it inherits the
  Fork mark's size and alt.

## Blog

- Posts live in `_posts/` as Markdown with permalink `/blog/:title/` (set via `collections.posts` in `_config.yml`)
- Front matter: `title`, `description`, `date`, `image` (`path`/`width`/`height`/`alt`/`caption`); optional `author`/`author_url`/`author_link` overrides. `image` is required — templates assume it.
- **Every post must have a catchy hero image** — brand colors (the greens above), no photography, no logo/wordmark in the image itself.
- **Post prose is written by humans.** AI assistants build blog infrastructure and hero images but never draft or rewrite article content.
- **Author is always a Person, never the Organization.** Defaults to Vladimír Gorej via `_config.yml` front matter defaults; UseArazzo appears only as `publisher` in JSON-LD. Byline links to `/about/#vladimir-gorej`.
- The parser release announcement is a Field notes post, `_posts/2026-09-08-arazzo-parser-on-npm.md`,
  drafted 2026-09-08 (dated today so it shows in a plain `jekyll serve`; the owner sets the real
  date and file name before pushing). It names the release in the title and first paragraph, then the field
  notes (why the parser shipped first, the five bugs the docs turned up, what alpha means), and
  links the tutorial as the next step. Publish it a few days after the tutorial, never before.
- The resolver release announcement, `_posts/2026-09-21-arazzo-resolver-on-npm.md`, was DRAFTED by AI
  on 2026-09-21 at the owner's request, on the parser post's template (same title pattern, same five
  sections). Angle: resolving is three jobs, a schema's identity (`$id`) is not its location (which
  bites dereferencing and bundling alike: five of the issues are bundle-only, #536 #540 #541 sit in
  the `$id` lookup both share, #550 #551 #554 #555 are dereference-only), and the ten
  speclynx/apidom issues (#530 #531 #535 #536 #537 #540 #541 #546 in 5.2.5, #550 #551 in 5.2.6; #554
  #555 still open) it took, starting from a review comment on toolkit#157 that found the bundle fixture
  enshrining the bug (toolkit#158). Every claim is sourced from those issues, the toolkit PRs, and the
  resolver reference; the prose is the owner's to rewrite before publishing. An early draft confessed
  that the resolver has no tutorial yet; the owner cut it ("why would I market this"). Lead with what
  the reader can do: the post points at the API reference as the place to start and says nothing about
  what is missing. Hero is a sibling of
  the parser hero (two slabs lit), exported through the hero skill's own Chrome pipeline. (Headless
  Chrome hung for a while mid-session because of stray headless processes; resvg via
  `@resvg/resvg-js` rendered the same SVG to within 95 differing pixels and is a usable fallback.)
  The parser post's "a tutorial the day it lands" sentence is about the Validator and the Runner
  ("Each"), not the resolver, so the resolver post owes no apology for having no tutorial.
- The validator release announcement, `_posts/2026-10-06-arazzo-validator-on-npm.md`, was DRAFTED by AI
  on 2026-10-06 at the owner's request, on the resolver post's template. Angle: an empty diagnostics
  list has to mean something; findings grouped as silence (toolkit#202 1.1.0 schema skipped, #204
  README promised an external `$ref` check), noise (#17 Reusable Objects; #16 OpenAPI misdetection was
  cut, the owner has never seen it happen in practice), and reach (#201 `['*']` allow list). "What comes next" carries
  the owner's rule roadmap (runtime expressions in position, criteria, JSONPath/Pointers,
  operationIds against source descriptions, #197; goal: catch as much as possible without running
  against real APIs) and the CLI as coming soon (#7 removed the validator's own CLI). Hero is the
  third slab sibling (all three lit, check mark on top). Prose is the owner's to rewrite.
- The CLI release announcement, `_posts/2026-10-10-arazzo-cli-on-npm.md`, was DRAFTED by AI on
  2026-10-10 at the owner's request, on the validator post's template. Angle: a command line is a
  contract. Sourced from toolkit #220 (the PR), #7 (validator CLI removed), #84 (CLI proposal), #219
  (JS config deferred: it would run code from the cwd). Facts in it were run against the npm copy:
  exit codes, `--fail-severity`, `--max-problems` never masking a failure, `-o` refusing the input
  (symlinks too), `--help` in ~0.11 s. The 64 KB pipe-truncation test is the PR's claim. Hero is the
  fourth slab sibling (dark terminal tile with a prompt on top). Prose is the owner's to rewrite.
  The 2026-08-18 and validator posts still say the CLI is a sketch / coming soon: dated history, left
  as written.
- The Validator-gets-a-CLI post, `_posts/2026-10-11-validate-arazzo-documents-from-the-command-line.md`,
  DRAFTED by AI on 2026-10-10 at the owner's request, for his LinkedIn announcement the next day.
  Dated 2026-10-11 and held back from the 2026-10-10 push so it does not go live a day early
  (GitHub Pages only builds on push, and Jekyll hides future posts; preview with `--future`). Explainer for workflow
  practitioners, separate from the CLI release post (which is about the CLI existing). Problem first:
  the Ubiquiti manual-review story (moved here from the CLI post, sourced from his 2021 GitHub
  Actions post), then a workflow that is valid YAML and passes JSON Schema (`semanticValidation:
  false`, `jsonSchemaValidation: true` prints `No problems found`) but has two one-character
  mistakes (`goto` to `adopt-pets`, `$response.body#status`), both caught by `validate`. Every
  output is from a real run. Hero: the validator slab inside a terminal window. No wordmark image
  (owner). Prose is the owner's to rewrite.
- The runner release post, `_posts/2026-10-26-arazzo-runner-on-npm.md`, DRAFTED by AI on 2026-10-25/26 at the
  owner's request and published 2026-10-26. A first draft built around spec gaps and wire bugs was rejected
  ("the article is bad"); the owner wanted the story instead: how UseArazzo started, the groundwork before it
  (spec diff and ten upstream issues, parser, resolver, validator; the CLI shipped alongside), the Runner as
  the culmination, and an honest alpha (four releases from 2026-10-22, #259 #265 #271, open #272, #97). No
  "we" (owner dislikes it), no future plans. Origin lines come only from the August post and the About page.
  "251 commits across the UseArazzo organization (not counting bots)" was counted 2026-10-25 over the five
  org repos (not the spec fork). Hero is the fifth slab sibling (dark top tile, three checked steps).
- The state of the ecosystem post, `_posts/2026-11-27-state-of-the-arazzo-ecosystem.md`, DRAFTED by AI
  on 2026-11-27 at the owner's request, reviewed with the clarity skill, published the same day. A
  sequel to the 2026-08-22 ecosystem post: it checks that post's two gaps (Arazzo 1.1 support,
  provider-published examples) against the page three months on. Every number was counted on
  2026-11-27: the page per section (198 listed, 55 on 22 August at commit `d832721`), the 45 live
  GitHub tool repositories through the GitHub API (age, language, owner type, last push), and 1.1
  support from a README read of those repositories only (tools hosted elsewhere were not checked).
  The agents count (18 of 66 articles, 13 of 35 videos) is a keyword match on the page's own titles
  and notes. A link check of every URL for the post found four dead entries, removed that day and
  recorded in `ECOSYSTEM-REJECTED.md`, leaving 194. The post does not say the toolkit is unlisted:
  website#38 proposes listing UseArazzo's own toolkit on the page (AI assistants reading the page
  omit it). Hero is a sibling of the August plants with one dashed empty plot, no Fork mark.
- The trust post, `_posts/2026-12-07-can-you-trust-a-tool-with-your-api-keys.md`, DRAFTED by AI
  on 2026-12-07 at the owner's request, not yet reviewed by him and not pushed. A first draft,
  "What Does a Verified npm Package Actually Prove?", was rejected: it was about npm provenance, and
  the owner wanted the reader's problem to be "how can I trust this?" with the post convincing them
  they can trust UseArazzo. The post answers an evaluator's questions one by one (where documents and
  keys go, open source, signed releases, the SBOM, what is not claimed,
  reporting), each with something to check. The wrong-commit finding (alpha.44's provenance names
  `ce4ffb8`, its `gitHead` is `6523cdb`) was a section first and the owner cut it: "completely
  insignificant to user". Keep pipeline internals out of trust copy. Its core, at the owner's request, is
  `#how-do-i-verify...`: three steps run as written on 2026-12-07 in an empty directory (`npm pack` plus
  `gh attestation verify`, `npm install --ignore-scripts` plus `npm audit signatures`, then `npx
  usearazzo validate`), so no UseArazzo code runs before it is verified. Commands were run 2026-12-07; the `npm audit signatures` and `gh attestation verify`
  outputs are the `/security/` captures. Title: "Can You Trust a Tool With Your API Keys?" (owner: "holds" suggested a vault, and the toolkit
  only uses keys). Hero: a shield around a row of workflow steps, a key going into one step (owner: the hero must show trust and security;
  a first hero of a sealed package and commits was replaced). Prose is
  the owner's to rewrite; the date and file name are his to set.
- The Runner-gets-a-CLI post, `_posts/2026-12-10-run-arazzo-workflows-from-the-command-line.md`, DRAFTED by AI
  on 2026-12-10 at the owner's request, reviewed with the clarity skill, published the same day. The sequel to the
  2026-10-11 validator post. Angle (the catalog asked for problem first, no flag tour): a valid
  workflow is not yet a working one, and only the API can tell. **Examples in a post must be
  executable as pasted** (owner, 2026-12-10): a first draft carried its own 41-line workflow the
  reader had to save (a `201` criterion where the Petstore answers `200`), and the owner pointed at
  the canonical samples instead. So every command takes one of the two root files by URL: validate
  and run the fixed one, run the broken one (fails at step 5, `got 400`), `--verbose` shows the
  request that sent the unparsed expression as the order id, `validate` names line 132, and
  `validate && run-workflow` stops before any order is placed. Every output was captured 2026-12-10
  from the npm copy (1.0.1-alpha.47) in an empty directory. Hero: the validator-in-a-terminal
  sibling, three steps in the window, two checked and one with a play triangle. The LinkedIn
  variant with the wordmark is in the owner's Downloads, not in the repo.
- The OpenAPI 3.2 post, `_posts/2026-12-15-can-your-arazzo-workflows-run-against-openapi-3-2.md`, DRAFTED by AI
  on 2026-12-15 at the owner's request (problem first), not yet reviewed by him and not pushed. Angle: a
  tool that reads a 3.2 description is not yet a tool that can call the API. It added two static samples
  under the post's own path, `assets/blog/<slug>/` (owner, 2026-12-15: a post's samples are hosted on the
  site but nested under the post, not at the root; first use of `assets/blog/`): `echo.openapi.yaml` (OpenAPI 3.2.0, four operations of the public httpbingo.org:
  `query`, `PURGE` under `additionalOperations`, an `in: querystring` parameter, a `text/event-stream`
  response with `itemSchema`) and `echo.arazzo.yaml` (Arazzo 1.1.0, workflow `tourOpenAPI32`, source
  description by relative URL). Outputs were captured 2026-12-15 from the npm copy (1.0.1-alpha.48), with
  `npx` in an empty directory against the live URLs, once the samples were pushed (`54ae996`). The "before" excerpts are real runs of 1.0.1-alpha.47
  on the same files: `listPets` sent `GET /get` with no query string and got `200`, `PURGE` stopped the
  run (`Invalid operation pointer`, exit 2), the event stream came back as `<binary body>`; `QUERY`
  already worked there. Run against a local test server the same day, all holding: a JSON `querystring` percent-encoded as one value, `operationPath` to `/paths/{path}/additionalOperations/{method}`, JSON Lines / NDJSON / JSON text sequences read as arrays, a credential keyed by a security requirement's URI (given in `.usearazzo.yaml`, masked in output), and an OpenAPI `$self` as the base of a relative `$ref`. A clarity review-mode pass was applied (the echo service returns no pets, so the post must not speak of a list; the `QUERY` section was folded into the run section). Also run: `validate` fetches the source description (seen in a local server's log) but no rule reads it, so the post must not say the Validator "never opens" it (toolkit#463's description says so and is wrong); `openapi: 3.2.1` passes the same; a step naming its querystring
  parameter differently sends the same request. The stream limit in the post links OAI/Arazzo-Specification#684 (filed 2026-12-15 for the post: Arazzo 1.1.0 does not say what `$response.body` is for a sequential media type or when a step on an open-ended stream completes; the step `timeout` only fails a step) and toolkit#464. Owner's cuts that day: no AsyncAPI mention, no "none of its rules look inside it yet" about the Validator (softens the position). Hero (owner's brief, after a first hero of four glyph tiles was rejected as bad): the Fork mark, a play
  button, and a document sheet reading "OpenAPI 3.2", on the getting started hero's shape.
- The Node.js versions post, `_posts/2026-12-25-can-you-run-arazzo-workflows-on-an-older-node-js.md`, DRAFTED by AI
  on 2026-12-25 at the owner's request, reviewed with the clarity skill (a subagent in review mode), published the same day. Angle (owner): libraries often support only the newest Node.js, following its end-of-life calendar,
  while enterprises stay on old versions for whatever reason; UseArazzo runs on versions far past end of
  life. A first title, "Why Does npx Say No Matching Version Found?", was rejected as not problem first:
  the npm error is a symptom and sits inside the post as the toolkit's own example. End-of-life dates are
  from the `nodejs/Release` schedule (18: 2025-04-30, 20: 2026-04-30). It describes toolkit#495 (closes #494), which was OPEN and unreleased that day, so the first captures came from a scratch registry. #495 was released as 1.0.1-alpha.51 that evening, and the
  post's commands were rerun against the real npm copy on Node.js 16.16, 18.17.1, 20.19.1, and 26.13.1 before the push:
  same outputs.
  They were captured from the PR branch (`be60bfd`) built locally and published as a fake next alpha to a
  throwaway Verdaccio registry that proxies npm, so `npx @usearazzo/cli` ran for real on Node.js 16.16,
  18.0.0, 18.17.1, 20.19.1, 22.14.0, 23.11.0, 24.22.3, and 26.13.1. The "before" outputs are the published alpha.50
  on real npm (`ETARGET` on 20.19.1 and 22.14.0; with `@latest`: the `ora` SyntaxError on 18, `File is not
  defined` loading the Runner on 18, `allowedTypes.intersection` and `registerHooks` on 20.19.1). The
  cause table was run with `npm-pick-manifest` on the published metadata; asking for `latest` by name
  gets past the error. Not run, taken from the PR: the progress line below 20.10, imports of a JavaScript
  configuration resolving from the project, and the `Blob` patch itself (only its effect was run). npm 8
  and 9 (Node.js 16 and 18) only warned on alpha.50 instead of `ETARGET`; the post does not go into that.
  Hero: the OpenAPI 3.2 hero's sibling (Fork mark, play button, a panel reading Node.js with tiles 18, 20,
  22, 24, 26; a first version stopped at 24 and read as if 26 were unsupported).
- `pages/blog.html` shows an empty-state card when `site.posts` is empty — keep that branch working when adding the first post (it's an `{% if latest %}...{% else %}...{% endif %}` guard).

## Docs and guides

- `/docs/` is the single entry point for reading material, modelled on Redocly's `/docs` hub but
  deliberately one tree, not two: guides live at `/docs/guides/<slug>/` (Jekyll `guides`
  collection in `_guides/`), and future per-package reference pages would slot in at
  `/docs/<package>/` beside them. The owner chose `/docs/guides/` over a top-level `/guides/` so
  the hub is the real parent (breadcrumbs, JSON-LD) and the nav needs only one `Docs` link.
- Breadcrumb on a guide is Home / Docs / Guides / Title, with Guides linking to `/docs/#guides`
  (there is no separate guides index page). The JSON-LD `BreadcrumbList` mirrors it.
- Guides are reachable from the footer's Resources column (`Guides`, pointing at `/docs/#guides`)
  and the `Docs` nav link. The homepage does not feature guides: a homepage section was built and
  removed at the owner's request in favour of the footer link.
- A guide is evergreen and undated in the reader's eyes: the layout shows "Updated" (from
  `last_modified_at`, falling back to `date`) rather than a publish date. Guides are not in the
  RSS feed.
- Guide front matter: `title`, `description`, optional `summary` (one sentence for the docs hub
  card; the card falls back to `description`), `date`, `image` (`path`/`width`/`height`/`alt`,
  optional `caption`), optional `last_modified_at`, optional `status` (rendered as a badge, e.g.
  `Draft`), optional `lead` (Markdown for the paragraph under the title, so an expression can be
  inline code there; `description` stays plain text for meta and cards), and `toc` (list of `{id, title}`) which drives the sidebar. Heading IDs in the Markdown
  must match the `toc` ids (`## Heading {#id}`). Optional `faq` (list of `{question, answer}`;
  answers are Markdown block scalars and may carry inline code, lists, and short fenced examples,
  rendered with the `.post-content` styles; front matter is not run through Liquid, so write
  internal links as plain root-relative Markdown links, `[text](/blog/slug/)`, and the layout
  prefixes `site.baseurl`) renders a collapsible `<dl>` FAQ section after the body (a button in each `<dt>` toggles its `<dd>` via `main.js`; without JS every answer shows), a `FAQ` sidebar link, and
  a matching `FAQPage` JSON-LD from the same strings (Markdown rendered then stripped to plain
  text, entities unescaped), so visible text and schema cannot drift.
  Phrase questions the way someone would ask an LLM or search engine ("How do I parse an Arazzo
  document in JavaScript?"), and lead each answer with the direct answer.
- **Every guide has a hero image**, same rules and pipeline as blog posts (`blog-hero-image`
  skill, brand greens, no photography, no logo), saved in `assets/images/guides/`. The layout and
  the hub card both assume `image` is set.
- Guide audience (redefined by the owner 2026-09-22, on stoplight.io/guides' precedent, where
  "What is OpenAPI?" is a guide): **a guide is evergreen reading for either audience.** Problem-space
  guides for tool builders (editor plugins, linters, generators, agents) and definitional guides for
  practitioners ("What is an API workflow?") both belong in `_guides/`. What decides guide versus
  blog post is shelf life, not audience: a piece that should stay current, carry an "Updated" date,
  and be landed on for years is a guide; a piece tied to a moment (a release, a finding) is a post.
  The old rule ("not people merely writing Arazzo documents; that is blog territory") is withdrawn.
- The parsing guide's three formerly-pending toolkit changes have all landed on the toolkit's
  `main` and are in the published `@usearazzo/parser` 1.0.1-alpha.0: shared source descriptions are
  parsed once and distinguished from true cycles (usearazzo/arazzo-toolkit#139, merged as #142),
  `ParseError` is exported from the package entry (#140, merged as #141), and `resolve.baseURI`
  works for object and inline input (#137, merged as #138). All three were re-verified by running
  the guide's samples against the package on 2026-09-08. The reference page documents the same
  behaviour.
- Guides follow the blog authorship rule: prose is the founders'. AI may build scaffolding,
  outline, and first drafts from site copy and package READMEs, but final text is theirs.
- **Guides are vendor-neutral** (owner decision 2026-09-20). A guide describes the problems and the
  ideal results, whichever tool produces them. UseArazzo packages appear only at the end: in
  "Next steps", and in the last FAQ entry, whose answer leads with the neutral advice and then names
  the package as "one option" (owner, 2026-09-21: Next steps already names it, so the FAQ may too). The parsing guide was rewritten this way: its old
  "How @usearazzo/parser approaches it" section (install line, `parseArazzo` samples, strict/tolerant
  code, grammar ASTs, the cycle tree) became the neutral checklist "What a good parser gives you"
  (`#a-good-parse`), and the two package-specific FAQ entries ("How do I parse an Arazzo document in
  JavaScript or TypeScript?", "Which Arazzo versions does @usearazzo/parser support?") were removed.
  Its reference-worthy FACTS (not its walkthrough) were folded into `/docs/parser/` on 2026-09-21,
  each re-run against `@usearazzo/parser` 1.0.1-alpha.4: "Tolerant parsing" (`#tolerant`, the
  strict/tolerant table and the broken sample), "Other file extensions" (`#file-extensions`, a
  `resolve.resolverOpts.fileAllowList`, a list of regexes that replaces the default and also governs source descriptions; ApiDOM assigns `resolverOpts` onto every resolver, so no custom `FileResolver` is needed), the criterion AST node table plus the two
  operand-boundary rules, how versions are read, and the not-yet-parsed sources (OpenAPI 3.2.x and
  AsyncAPI give a result with no `api` and an `error` annotation "Could not find a parser..."). Not
  A Markdown table whose corner header cell is empty fails Lighthouse's `td-has-header` audit; name
  the corner cell ("Behaviour"). Not folded because not verified: the old claim that a badly damaged inline string falls through to
  the URI path (a damaged inline string parsed fine in tolerant mode).
  The removed material is the seed for tutorials, recoverable from `git show d461165:_guides/arazzo-document-parsing.md`:
  (1) parse a document from a file, URL, string, or object (plus versions), (2) report problems in a
  broken document with line numbers (tolerant mode, source maps; uses
  `adopt-a-pet.broken.arazzo.yaml`), (3) check every runtime expression and criterion in a workflow.
  "The network" is already the dependencies tutorial. The two dropped FAQ questions belong on
  tutorial (1) too. "How do I parse an Arazzo document in JavaScript or TypeScript?" went back into
  the guide as its last FAQ entry (it was parked on the dependencies tutorial for a day); the
  "Which Arazzo versions does @usearazzo/parser support?" entry stays out.
  The broken-sample figure was checked against the published parser on 2026-09-20 (tolerant mode,
  source maps): the error annotation spans lines 27 to 32 (one-based), and the `adopt` step keeps
  only `stepId`; `operationId` AND `parameters` are lost. The old guide's claim that only the
  damaged line was dropped was wrong. The AST figures are illustrative and the guide says so: node
  names are not any parser's types.
  The opening figure's line ranges were checked against the published parser on 2026-09-21. The
  parser reports the document, the workflow, and the last step as ending at line 33, character 0
  (the position after the final newline of a 32-line file); the figure says "to 32", which is the
  last line a reader sees.
  Condition claims were run against `@usearazzo/parser` and `@swaggerexpert/arazzo-criterion` 1.0.1
  the same day: a chained comparison fails, `$request.query.a=b == 1` fails, `&&` binds tighter
  than `||`. `$response.body#/a=b == 1` ALSO fails (the grammar's operand excludes `=`), although
  the owner's article and Arazzo-Specification#518 say the pointer form works; a pointer token may
  itself contain ` == 1`: `@swaggerexpert/arazzo-runtime-expression` accepts the whole string as one
  expression with pointer `/a=b == 1`, so the pointer form is exactly as ambiguous as the query form
  and the library is right to refuse it. The guide says so (2026-09-21), and names the verified way
  out: a `jsonpath` criterion, since RFC 9535 quotes member names (`$.pets[?@['a=b'] == 1]`, checked
  with `@swaggerexpert/jsonpath`). The article and both issues were corrected the same day. The guide's sample files stay under `assets/guides/arazzo-document-parsing/`; copy
  what a tutorial needs into its own `assets/tutorials/<slug>/`.
- **The getting started guide** was rewritten 2026-12-05 (owner: "commands that people can copy and just run"): five steps on the two root files by URL, validate broken (1 warning, 1 error), compare with fixed, `run-workflow`, check before you run (the broken file places a real order, then fails at step 5 with `got 400`; `validate ... && run-workflow ...` stops first), Gate CI. No code step (owner: dropped; Next steps points at `/runner/` and `/validator/#code`). What follows describes the 2026-11-12 version and is history.
- **The getting started guide** (`_guides/getting-started.md`, `/docs/guides/getting-started/`,
  drafted by AI 2026-11-12 at the owner's request, on the shape of speclynx.com's; prose is the
  owner's). It is the first guide (`order: 1`; the hub and `llms.txt` sort guides by `order`, guides
  without one follow; `featured: true` gives its hub card a pale green ground (no outline), a
  "Start here" label, and a "Get started" button, `.docs-card-featured` in `docs.css`; a full-width dark
  card was built first and judged too much, owner's request) and **the one exception to "guides are vendor-neutral"**: it is the canonical
  getting-started path and the target for every future "Get started" CTA (the homepage hero was held
  back until it existed). The docs hub, footer, and `llms.txt` list Guides before Tutorials since
  the same day (owner). One file, six steps: a two-step read-only workflow against the public
  Petstore (`findPetsByStatus`, `getPetById`; read-only because the public server answers
  `placeOrder` with a 500) with two one-character mistakes (`in: paths` on line 39,
  `$response.body#name` on line 44), CLI `validate`, fix, CI, `ArazzoRunner`, then `validateURI` as
  a guard before the run. Samples in `assets/guides/getting-started/` (`find-a-pet.arazzo.yaml` is
  the BROKEN file the reader fixes; `run.mjs` is the finished script, keep it byte-identical to the
  step 6 listing). Every output was captured on 2026-11-12 from the npm copies (1.0.1-alpha.29). Its hero is the Fork mark, a play button, and an open book, at the owner's request: the one hero that carries the logo.
  Findings: the Runner on the broken file sends the first request and throws `ResolverError` at the
  second step (the motivation for step 6); `validate` does not catch a misspelt `operationId` or a
  `$steps.<unknown>` reference; `validateURI` returns diagnostics in a different order from the CLI.
- **The "What Is an API?" guide** (`_guides/what-is-an-api.md`, drafted by AI 2026-11-13; prose is
  the owner's) is the bottom rung of the guide ladder in `CONCEPT-CATALOG.md`. Rules from the owner:
  it is NOT the OpenAPI guide (OpenAPI gets its own, so no excerpt here, only a mention), and it
  must not read as if REST were all an API is. Petstore data is mutable, so name no pet beyond the
  two captured ones (99, and 987654321 for the 404). The captures use `curl --http1.1` so the request and response
  blocks come from one run (plain `curl` negotiates HTTP/2, whose request has no text form).
- **The "What Is OpenAPI?" guide** (`_guides/what-is-openapi.md`, drafted by AI 2026-11-19; prose is
  the owner's) is rung 2 of the ladder, `order: 3`. It finds guide 1's call (`GET /pet/99`) in the
  Petstore's own description, captured 2026-11-19 and saved as
  `assets/guides/what-is-openapi/petstore.openapi.json` (as served) and `.yaml` (PyYAML conversion,
  `sort_keys=False`); the counts on the page (13 paths, 19 operations, 6 schemas) come from that file.
  The excerpts are trimmed (tags, XML) and the page says so. The owner approved a full "OpenAPI and
  Swagger" section (`#swagger`): Swagger as the format's first name and a tool family, the donor
  never named. Dates come from the specification's own revision history (3.2.0). The body names
  neither Arazzo nor UseArazzo; both appear only in the last FAQ answer and Next steps. Guide 1 links
  to it from its contract section, Next steps, and the "API description" FAQ answer. The FAQ answer
  "How do I check that an OpenAPI description is valid?" names the SpecLynx CLI
  (`npx @speclynx/cli validate`, run against 1.5.4 on 2026-11-19) as "one option". This is a
  temporary exception to "SpecLynx only on About" (owner, 2026-11-19): **replace it with the
  UseArazzo CLI once `usearazzo validate` handles OpenAPI documents.** The page says nothing about
  that plan. When rung 3
  ("What Is an API Workflow?") lands, point this guide's `#limits` section and Next steps at it.
- **The "What Is AsyncAPI?" guide** (`_guides/what-is-asyncapi.md`, drafted by AI 2026-11-21; prose is
  the owner's) is a side rung beside rung 2, `order: 4` (owner's choices that day: Streetlights sample
  with a real capture, side rung, Arazzo only at the end, version 3 sample with version 2 explained).
  The sample is the AsyncAPI project's own `examples/streetlights-mqtt-asyncapi.yml` (3.1.0), fetched
  from `asyncapi/spec` master on 2026-11-21 and saved byte-identical as
  `assets/guides/what-is-asyncapi/streetlights-mqtt.asyncapi.yaml`; the counts on the page (4 channels,
  4 operations, 3 messages, 4 schemas) come from it. Both message captures (the valid one and
  `{"lumens": "bright"}`) were real runs through `test.mosquitto.org`, re-captured 2026-11-24 with
  `-q 1` on `mosquitto_sub` (it plays the described application, whose receive operation carries the
  `qos: 1` binding; a first capture on 2026-11-21 had it on `mosquitto_pub`, the wrong side), with
  `mosquitto_pub` / `mosquitto_sub` 2.1.4 from the `eclipse-mosquitto:2` Docker image (no Mosquitto
  clients on the machine); the page shows the bare commands. The version 2 excerpt is the same example
  at the `v2.6.0` tag. Dates come from the spec repository's tags and releases (1.0.0 2017-09-20,
  2.0.0 2019-09-11, 3.0.0 2023-12-05, 3.1.0 2026-01-31) and the Linux Foundation post (2021-03-30);
  "have always been confusing" is quoted from the 3.0.0 release notes. The project was started in
  2016 (first commits 2016-11-18); 2017 is version 1.0. A three-agent review on 2026-11-24 (facts,
  style, reader) reshaped the page: a "why write it down" paragraph, the versions section retitled
  "AsyncAPI 2 or 3: which one are you reading?", and the workflow hand-over told from a tester's side
  (send `turnOn`, wait for a measurement, check `lumens`), because "the street is dark, so turn it
  on" is the application's own logic and made the gap look invented. The FAQ has eleven entries to
  match the OpenAPI guide (owner). The body names neither Arazzo
  nor UseArazzo; the last FAQ answer and Next steps say only that Arazzo 1.1 can point at an AsyncAPI
  document. **Never claim UseArazzo handles AsyncAPI** until the compatibility table says so. The FAQ
  answer on validating names AsyncAPI Studio and the AsyncAPI CLI's `validate` command without any
  output: the CLI could not be run in the session (permission denied), so quote no output until it is.
  Its hero and the OpenAPI guide's are siblings, and each carries the format's name as text on the
  sheet (owner, 2026-11-21, chosen over embedding the formats' logos). The validating FAQ stays on
  AsyncAPI's own tools because the SpecLynx CLI validates AsyncAPI 2.x only and the sample is 3.1.0;
  revisit when that changes. Run on 2026-11-26 with `@speclynx/cli` 1.5.4: the AsyncAPI project's
  own `v2.6.0` Streetlights example gets three errors on its OAuth flows that the 2.6 specification
  does not back (`tokenUrl` demanded on `implicit`, `authorizationUrl` on `password` and
  `clientCredentials`), and any 3.x document, even a broken one, prints `No problems found` with
  exit code 0. Filed as speclynx/api-languageservice#124 and #125. Do not name the SpecLynx CLI
  on this page until both are fixed.
  The page tells readers how to get the clients (owner, 2026-11-26: "I don't have that on my
  computer"): `apt` and Homebrew lines (package names checked, installs not run) and a collapsed
  Docker option, the form the captures were really made with (also re-run with the 2.0.18 clients,
  the version apt ships; Ctrl+C stops the container without `-it`). The collapsible is
  `<details markdown="1">`, styled by `.post-content details` in `main.css`, the first on the site.
  The same day: "Where X stops" became "The limits of X" in both guides (it read as the format
  ending), and the event-driven section gained a webhook paragraph (AsyncAPI covers HTTP through
  its bindings; the spec itself never says "webhook").
  A review in the Clarity skill's review mode (website#36, addyosmani/clarity v0.2.1, read from a
  scratch clone, installed afterwards) was applied the same day: the webhook format fact stated once, the
  "read along" line moved above the install lines, unsupported "most" claims softened, the converter
  named (`asyncapi/converter-js`, converts 2.x to 3.0.0), both guides' leads ending "the limits of
  the format" ("its limits" had no clear owner).
  The owner is one of the AsyncAPI specification's maintainers (3.1.0 release notes); the page does
  not say so. The OpenAPI guide links to it from `#limits`, Next steps, and the REST FAQ answer; guide
  1 links from its event-driven bullet.
- **The "Streaming JSON" guide** (`_guides/streaming-json.md`, `order: 5`, drafted by AI 2026-12-16 at
  the owner's request; prose is the owner's). JSON Lines, NDJSON, JSON text sequences, and Server-Sent
  Events, organised around one question: where does one item end? Vendor-neutral; UseArazzo appears only
  in Next steps. Its samples (`assets/guides/streaming-json/`: `server.mjs`, `readers.mjs`, `read.mjs`,
  `naive.mjs`, `resume.mjs`, `chat.mjs`; the server's `POST /chat` and `chat.mjs` back the `#chat` section, added 2026-12-20 because the owner was building a chat and the guide had no working example) produce every output on the page except the two opening ones, which come
  from Claude's and Ollama's documentation. Run 2026-12-16 on Node 22.15.0 and 24.10 with the same
  output; re-run them when a sample changes. Reviewed the same day by three agents (facts, reader, style);
  the opening's answer (Server-Sent Events for a chat over POST) is the owner's choice. `resume.mjs` needs Node's `--experimental-eventsource` flag. A second review on 2026-12-20 (a fact-check agent and a first-time reader agent, after the owner
  said passages "didn't click") drove these rules for this guide: every function in a listing is printed or
  named with what it returns before it is used, every failure shows its input before the error, and
  `readEvents` is printed in full. Owner's choices that day: the opening keeps "four formats", both the JSON
  text sequences reader and `readEvents` stay printed, the errors section lives inside `#chat` (its
  `#errors` anchor kept), and the title names all four formats while `seo_title` names three to fit 70
  characters. `POST /chat` takes `?fail=2` (an `error` event) and `?cut=2` (the stream ends mid-event). Published 2026-12-20 (`edbb396`,
  `f167e9d`), then re-tested from the live site: fresh download, all 22 outputs on both Node versions, every
  link 200, Nu checker clean (run locally with `vnu-jar`, both online checkers were down), Lighthouse 99 / 100 /
  100 / 92 mobile. It is a 27 minute read by the layout's count, which includes code; the owner accepted that.
  A second reader agent on the two rewritten sections added the raw `error` event, the status check, the
  `data: {}` note, and browser code (`AbortController`, `getReader()`), both run in Node, not in a browser.
- **Lighthouse SEO is 92 on every page, on purpose** (owner, 2026-12-20: "keep it"). The only failed audit is
  `robots-txt`: Lighthouse does not know `Content-Signal` and counts each line as an unknown directive.
  vaultaire.app scores the same 92 for the same reason (measured that day). Do not remove the lines to get 100. IANA had neither
  `application/jsonl` nor `application/x-ndjson` that day. Its `#arazzo` section (owner asked
  2026-12-20 for a tie to Arazzo) says a stream reaches a workflow as an array of items if the tool follows
  OpenAPI 3.2's wording, that Arazzo 1.1 leaves this open (OAI/Arazzo-Specification#684), and that an endless
  stream has no defined end; it names no tool. `chat.openapi.yaml` and `chat.arazzo.yaml` (workflow `readChat`)
  describe the sample server; the Next steps command runs them with the CLI (run 2026-12-20, 1.0.1-alpha.49:
  four steps pass, an event's `data` stays a string, a step waits for the stream to end). Guides and tutorials accept `seo_title` since this guide.
- **The resolving guide** (`_guides/arazzo-document-resolving.md`, drafted by AI 2026-09-22 at the
  owner's request; prose is theirs) is the parsing guide's sibling and, on the owner's instruction,
  names `@usearazzo/resolver` exactly once, as the first Next steps bullet (the parser guide's
  pattern), and nowhere else, not in the body or the FAQ (the owner first asked for no mention at
  all, then added the Next steps line). Angle: an Arazzo document looks like one file and stops being self-contained as soon as its
  `inputs` use the JSON Schema `$ref` keyword ("compound document" means only the ONE bundled file
  that embeds several schemas, never files spread about; the owner caught that misuse). **Terms are
  the toolkit's taxonomy** (owner, 2026-09-22): resolve = compute the reference set, the graph of
  files the workflow consists of; bundle; dereference (also inlining, inline bundling); URI
  resolution is the mechanical step under all three, not a job. "Resolving" is called out as the
  loose word and used only in the title. The word "resolver" does not appear (it is as loose as
  "resolving" and echoes the package name). Identity (`$id`) is not location; a bundle is only a
  bundle if you can move it. Samples under
  `assets/guides/arazzo-document-resolving/` (`adopt-a-pet.arazzo.yaml` with `inputs: $ref:
  ./schemas/adoption.yaml`, `schemas/adoption.yaml` pointing at `schemas/adopter.yaml`, which points
  at itself; `petstore.openapi.yaml` only so the source description resolves;
  `adopt-a-pet.identities.arazzo.yaml`, the same workflow with schemas embedded under
  `components.inputs` carrying `$id`s, one nested and relative, showing lookup by identity with no
  fetch: its reference set is one file, verified against the published resolver). Every output was
  produced by running the samples through the published resolver 1.0.1-alpha.4 in scratch: the
  resolve set is three files (the source description is not in it), the bundle hoists both schemas
  into `components.inputs` with relative `$id`s and `$ref`s unchanged, and a schema given
  `$id: https://example.com/schemas/adoption.yaml` makes `./adopter.yaml` fail with
  `Error while reading file "https://example.com/schemas/adopter.yaml"`. The hand-rolled
  dereferencer in "Doing it by hand" was run too: on the self-referencing schema it never returns
  (async recursion, no stack overflow). The dereferenced YAML in the guide is illustrative (a comment
  marks the loop) because the exact rendering of a cycle is tool-specific.
- **No concrete versions on the site** (owner decision 2026-09-08). Product pages, the parser
  reference, `llms.txt`, and blog posts say "alpha" or "published", never `1.0.1-alpha.1`: a number
  goes stale with the next release and the npm page already carries it. The reference layout has
  no "Documents version" line and no `version` in its JSON-LD; `package` front matter carries
  `name`, `npm`, `github` only. `softwareVersion` was removed from the Validator and Runner
  `SoftwareApplication` blocks for the same reason. This file may cite versions; it is internal.
- **Package reference pages** (`_reference/<package>.md`, `/docs/<package>/`) exist only for
  packages that resolve on npm. Front matter: `title` (the search title, "Arazzo Parser API Reference:
  @usearazzo/parser", which with the ` | UseArazzo` suffix stays under 60 characters; website#21: a bare
  package name made a poor Google result. The H1, sidebar heading, breadcrumb JSON-LD, and the
  `llms.txt` loop render `package.name` instead), `description` (leads with what the package does,
  then "Every function, option, and error of <package>", within 160 characters; the longer intro
  sits in `lead`), `date`,
  optional `last_modified_at`, `status` (`Published`), `package` (`name`, `version`, `npm`,
  `github`), and `toc` (list of `{id, title, children?}`). Heading IDs use `{#id}` and must match.
  The reference is the site's copy, edited from the package README, not mirrored: when the two
  diverge, the source of truth is the package's `types/*.d.ts` and `src/`, and every claim on the
  page was checked against them (the old README misquoted the `ParseError` message, for example).
  Bump `last_modified_at` when re-verifying against a new release. The package README, in turn, is
  a front door on purpose (~90 lines: what it parses, an at-a-glance table, install, one document
  example and one grammar example, links to the reference and the guide, supported versions, the
  toolkit) with the UseArazzo logo hot-linked from
  `https://usearazzo.com/assets/images/logos/usearazzo-logo.svg`. No License section: the badge,
  `package.json`, and the shipped LICENSE file cover it. Do not grow it back into a manual.
- **The resolver reference** (`_reference/resolver.md`, built 2026-09-18 at the owner's request while
  `@usearazzo/resolver` still 404ed on npm; it published the same day, and the page's main claims
  were then re-run against the registry copy). Every output on the page was captured from a run of the
  toolkit's `main` (1.0.1-alpha.2) against scratch samples on 2026-09-18. Findings from that run:
  Arazzo and OpenAPI 3.1 bundling keeps schema `$ref`s as written and adds `$id` to the hoisted
  schema (the README's "references are repointed" holds only for Reference Objects and 2.0
  schemas); OpenAPI 3.0 inlines external Path Items; `cause` can be ApiDOM's own `ResolveError`,
  a different class from the exported one; a dereferenced target gets a distinct top-level element
  per reference site but shares everything beneath it (so the result is a DAG even without cycles,
  never call it a tree); `continueOnError` (under `dereference` for dereference and resolve, under
  `bundle` for bundle) skips unresolvable `$ref`s but an unresolvable Arazzo Reusable Object
  reference still throws; `sourceDescriptions: true` works only through `dereferenceArazzo(path)`. Through the
  `Element` functions and both resolve functions the `petstore` member comes back holding the
  Arazzo document again: an ApiDOM bug (a nested source description inherits the caller's
  `dereference.refSet`, and each strategy traverses `refSet.rootRef.value`), reproducible with
  `dereferenceArazzo(path, { dereference: { refSet: new ReferenceSet(), strategyOpts } })`. The
  Filed as speclynx/apidom#551; the `continueOnError` gap for Reusable Objects is
  speclynx/apidom#550. **On the owner's instruction (2026-09-18) the page assumes both fixes**,
  the same way the tutorial assumed toolkit#148: it says source descriptions work through the
  `Element` and resolve functions (the set then also holds the documents behind them) and that
  `continueOnError` skips unresolvable Reusable Objects too. None of that is true of the
  published 1.0.1-alpha.2. **Resolved 2026-09-21:** `1.0.1-alpha.4` (published 2026-09-19) carries ApiDOM
  5.2.6 with both fixes, and both reproductions were re-run against the npm copy: `continueOnError`
  collects the unresolvable Reusable Object, and `resolveArazzo` with `sourceDescriptions: true`
  returns the Arazzo document plus `petstore.openapi.yaml` as `openApi3_1`. The page's wording now
  matches the published package.
- Unpublished packages keep their reference in the README on GitHub. The docs hub links to it; do
  not mirror README content onto the site ahead of publishing.
- No search box and no newsletter on the docs hub. Both are speculative UI for a hub this size.
- **Tutorials are a separate Docs section, not a blog post type** (owner decision 2026-09-08, built
  the same day once `@usearazzo/parser` resolved on npm). They live in the `tutorials` collection at
  `/docs/tutorials/<slug>/`, a sibling of Guides, with the guide lifecycle: same front matter
  (`title`, `description`, `date`, `image`, optional `last_modified_at`, `status`, `toc`, `faq`),
  "Updated" date, `status` badge, sample files under `assets/tutorials/<slug>/`, hero in
  `assets/images/tutorials/`, not in the RSS feed. Hub band above Guides,
  footer link, and an `llms.txt` loop. A tutorial is one use case, one package, verb-first steps,
  runnable end to end, finishable in one sitting, every command real today. A guide unpacks a
  problem space and shows the DIY route. No empty-state section in the hub: the section loops
  `site.tutorials` unguarded, so the first tutorial must stay. The blog does not carry tutorials
  and its types stay Explainer and Field notes; a package release gets a Field notes post that
  links the tutorial as its next step, and a companion post beyond that only when the tutorial's
  context turned up an angle worth its own piece.
- The first tutorial, "List Every Document an Arazzo Workflow Depends On"
  (`_tutorials/list-arazzo-workflow-dependencies.md`), builds a 71-line `inventory.mjs` that parses
  an entry document with `sourceDescriptions: true` and prints a Mermaid graph of the documents it
  reaches (stdout), with problems on stderr keyed by source description name (source maps and
  positions were in an earlier draft and dropped at the owner's request as not adding value; the
  reference is linked from Next steps instead). There is no text-tree step: the owner
  asked for the graph as the end result and then for the text trees to go, so the walk emits
  Mermaid from the first recursive step and the diagnostics section only adds stderr and the
  exit code. Nothing the reader writes gets deleted later. The page shows the rendered graph as an
  inline SVG in the Runner diagram's light palette (the Graph tab's initial content; Mermaid loads
  only when the reader runs the micro-app, see below) with the Mermaid source in the next tab.
  Every output block was captured from a real run against the published 1.0.1-alpha.1 on
  2026-09-08 (only the scratch directory in error messages was replaced by `/home/you/inventory`).
  The chosen problem is deliberately document-level (the network of source descriptions), not
  expressions or criteria, and needs no dereferencing, so `@usearazzo/resolver` is never in the
  path. Rejected candidates: an `operationId` cross-check (needs dereferenced OpenAPI and is the
  Validator's job) and a step dependency graph (expression parsing, not document parsing).
- **The second tutorial, "Parse and Validate Arazzo Runtime Expressions"**
  (`_tutorials/parse-arazzo-runtime-expressions.md`, drafted 2026-09-30, reshaped through
  2026-10-01 from the catalog's "the strings" item). The owner wanted a SIMPLE tutorial teaching
  ONE thing, runtime expressions, with an end result that is "a heureka moment". Final shape:
  - **End result = a playground micro-app** modelled on the dependencies one
    (`assets/js/tutorials/parse-arazzo-runtime-expressions.js`, `.rex-demo` rules in `main.css`): a
    text field, any runtime expression in, its syntax tree out in the site's tree-figure markup
    (built generically from the AST: one node per object, label = type, body = `value` or the field
    it hangs from, one leaf per scalar field, Pointer/Token nodes `ast-ptr`), or a caret with
    `does not parse from offset N`. Browser build from unpkg on first use, pinned to
    `1.0.1-alpha.5` with SRI (byte-identical to the alpha.2 build the first tutorial pins). Static
    initial content is the tree of `$steps.find-pet.outputs.petId`, identical to what the JS
    renders. The page copy does not mention unpkg (owner).
  - **Steps:** parse one expression (tree figure repeated under the JSON output), tell valid from
    invalid (`result.maxMatched` caret, broken-expression figure), run it on a document (four h3
    parts), then **Where parsing ends** (`#where-parsing-ends`), the only place document validation
    appears, opening with the owner's point that a valid expression is not automatically one that
    belongs where it sits: line 36 of the sample, `$response.body#/id` as a parameter value, parses
    and is wrong. That is "Arazzo document validation", the
    Validator's job (owner's wording rule: never bare "validation" for the whole-document kind).
  - **The script** (`check-expressions.mjs`, 34 lines): typed tree with
    `sourceMap: true, strict: false`, reports `adopt-a-pet.arazzo.yaml:30:17  invalid runtime
    expression` / the expression / a caret line, ends `1 problem` or `no problems`. It walks ONE
    position, step `outputs`, and says so ("this is a demonstration"; owner, 2026-10-01: "limit it
    to single, it is for demonstration only"). Outputs are always expressions, so the script has
    no constant-or-expression logic. If parameter values or operationIds ever come back, decide
    with the parser, never `startsWith('$')` (owner: "stupid when we have a parser"): parses =
    expression, `maxMatched === 0` = constant, starts then breaks = mistake.
  - **What `maxMatched` is, and how the page words it** (owner caught this after publishing,
    2026-10-01): it is where the last fully matched piece ended, NOT the character that differs.
    The grammar reads `.outputs.` as one literal, so `$steps.find-pet.output.petId`,
    `...outputz.petId`, and `$steps.find-pet.outputs` all report 15, the dot. Only when the failing
    piece is one character (`$response.body#name`, a stray `}`) does the caret sit on it. So the
    page never says "exact spot/character" or "first character the grammar could not accept"; it
    says "where it stops parsing" and "where the part that does not parse begins", and the step
    has a paragraph explaining why the caret is under the dot.
  - **Sample:** Arazzo 1.1.0, rendered `{: .numbered}`; line 30 `#name` (reported), line 36
    (a parameter, never visited; the closing section sends the reader to paste it into the
    playground to see that it parses). The published grammar is 1.1.0's (`$self`, `$message.*` parse; ids
    are `identifier-strict`). Every output was captured from real runs against 1.0.1-alpha.5.
  - **Cut along the way, do not bring back:** a 98-line whole-document walker; a four-position
    walk with a constants rule; an allow-list
    "position" step with a before/after-request diagram (owner agreed that mixing document
    validation into a parsing tutorial was the weak point; an agent review of that step is why its
    prose was first tightened, then the step removed); a quoted-source-line codeframe (fs read,
    "heavy"); a tracing aside and an `expected` strip from `trace.inferExpectations()` (the engine
    abbreviates terminals, `"$me..."`; filed as swaggerexpert/arazzo-runtime-expression#192, add the
    strip back to the playground when fixed); a nine-node outline figure; plain-text reports as the
    end result.
  - **Prose** is in the owner's voice from his 2017 posts (question bridges, "Let's", "Well,",
    "Notice", "So there it is", we/you, no first person singular), still his to edit. The lead
    paragraph uses the optional Markdown `lead` front matter so the expression is quiet inline
    code (`.page-lead code`).
- **A tutorial talks about our tools, not the tools they are built on** (owner, 2026-10-01). No
  upstream package names, repositories, or issues on a tutorial page; the API reference is where a
  wrapped package is credited.
- **A tutorial's headline must be something people search for before they know the package
  exists** (owner, 2026-09-22). A parser getting-started tutorial was drafted and cut that day for
  failing this; readers who already hold the package have the README and the reference. Tutorials
  are planned from `CONCEPT-CATALOG.md`'s Parsing backlog, not from the reference's table of contents.
- **The tutorial's "The end result" is a micro-app** (built 2026-09-09 at the owner's request). The
  static graph, Mermaid text, and stderr for the samples sit in three tabs (Graph / Mermaid source /
  Standard error) inside a form with a URL input. Submitting a URL loads the parser's UMD browser
  build (`dist/arazzo-parser.browser.min.js`, ~410 KB gzipped) and Mermaid (~1 MB gzipped) from
  unpkg **on demand, never in `head.html`**, runs the same walk as `inventory.mjs` (ported in
  `assets/js/tutorials/list-arazzo-workflow-dependencies.js`; keep the two in step), and replaces
  the tabs with the live result. Loader, error box (parser `ParseError` cause chain, CORS hint,
  60 s timeout), and a 700 ms minimum status time are deliberate. This is the only page with
  remote scripts outside the sitewide CDN set, and the `src` URLs are **pinned to exact versions
  with SRI hashes** (an exception to "No concrete versions": a `src` attribute is not copy, and the
  pin plus hash is what keeps the page working when a new release changes behaviour). To bump:
  change the version in both `data-*-src` attributes and recompute
  `openssl dgst -sha384 -binary <file> | base64`. The sample URL is written root-relative and made
  absolute against the page's own origin at runtime, so it is same-origin on localhost, 127.0.0.1,
  and production alike (an absolute `site.url` value failed with a CORS error on a local server).
  It travels in `data-dep-demo-sample` on the input, not `value`: a relative string in the
  `value` of a `type="url"` input is invalid HTML (the Nu checker flags it), and the script
  prefills the field from the attribute.
  The browser build is not documented in the package README or the reference page, so the page
  uses it without teaching it as an install path. Headless Chrome in the Claude Code sandbox has no
  outbound network: external URLs (raw GitHub, which sends `access-control-allow-origin: *`) can
  only be verified in a real browser.
- **Relative entry paths**: the published alphas (1.0.1-alpha.0 and .1) record a relative entry
  path unchanged as `retrievalURI`, so relative source description URLs resolve to `/samples/...`
  and fail (usearazzo/arazzo-toolkit#147). The fix, PR #148, resolves relative paths against the
  working directory. On the owner's instruction (2026-09-08) the tutorial and its shipped script
  assume that fix: no `path.resolve`, no FAQ entry about it. `1.0.1-alpha.2` (published
  2026-09-08, now `latest`) contains #148, so the tutorial's publish gate is met.

## Product content accuracy

This is real, currently-shipping (or currently-not-shipping) software. When updating product pages:
- Don't add commands, flags, or install instructions that don't exist in the actual package —
  check `arazzo-toolkit/packages/{cli,validator,runner}/README.md` and `package.json` first.
- Keep the "not yet published" framing on a product page until that package actually resolves
  on the npm registry. All three products resolve now (Runner since 2026-10-25 on the site).
- **Package metadata does not belong on product pages.** Node engine floors, transitive dependency
  versions, and similar install-time detail live in the README and `package.json`, where someone
  installing will look. A product page introduces a product to someone evaluating it. README parity
  is not the goal; three additions were reverted for exactly this reason.
- Product page copy is checked against the package README, but the README is not automatically
  right. Both the `docs/rules.md` link (a 404) and the "private" framing came from READMEs.
- **The compatibility table lives in three places and must stay identical**: the homepage
  `#compatibility` section, `llms.txt`, and the org profile README
  (`usearazzo/.github/profile/README.md`). Current facts (2026-09-03): Arazzo 1.1.0, 1.0.1, and
  1.0.0 workflow documents validate and run, except the 1.1.0 features listed in
  `_reference/runner.md` under `#arazzo-1-1` (2027-01-01; every claim about running 1.1 links there,
  so update that list when the Runner gains one). Arazzo documents as source descriptions validate and
  run (the Runner has supported `$sourceDescriptions.<name>.<workflowId>` cross-document
  references since arazzo-toolkit#73). OpenAPI 3.2.x, 3.1.x, 3.0.x, and 2.0 source descriptions
  validate and run (3.2.x since arazzo-toolkit#463, 2026-12-13; the compatibility tables list
  OpenAPI versions newest first). AsyncAPI source descriptions do neither, and get an explicit
  "no / no" row so the gap is stated rather than implied. The "Supported versions" lists on `/validator/` and
  `/runner/`, the Validator FAQ (visible and JSON-LD), and every toolkit package README must list
  the same Arazzo versions. Compatibility changes are pushed directly to `main` in all repos.

## Writing style

- **The owner's voice is written down in the `owner-voice` skill** (`.claude/skills/owner-voice/`).
  Load it before drafting any post, guide, or tutorial prose. It is distilled from his vladimirgorej.com
  posts from 2022 and earlier (owner, 2026-10-10).
- **The `clarity` skill is the last review pass over drafted prose** (`.claude/skills/clarity/`,
  added 2026-11-26 through website#36; a copy of addyosmani/clarity v0.2.1, MIT). Use its review
  mode after `owner-voice` has shaped the draft. Its local section lists the house rules that
  outrank it (short sentences, the owner's bridges, question headings, bold-label lists); keep that
  section when updating the copy.
- **`description` front matter is at most 160 characters** (2026-10-02; Bing Webmaster Tools flags
  longer ones as an SEO error, and Google truncates them). It becomes the meta description and the
  JSON-LD `description`. On guides, tutorials, and reference pages the layout also shows it as the
  intro paragraph unless `lead` is set, so a page whose intro is longer than 160 characters keeps
  that text in `lead` and a short `description`. Quote a value that contains `: ` or YAML breaks
  and the page silently drops out of the build (the Runner page did). Blog posts were left over
  the limit because their copy is the owner's: parser post 175, resolver post 191, evolution post 162.
  Measure every page with the live sitemap before calling it done.
- **`<title>` is at most 70 characters including the suffix** (` | UseArazzo`, ` | UseArazzo Blog`,
  ` | UseArazzo Docs`); Bing's Site Scan flags longer ones (2026-10-03: /runner/ at 73 and the
  Improvised post at 87). A post whose owner-written `title` is too long gets an optional
  `seo_title` front matter key, used only in `<title>` by `head.html`; the H1, Open Graph, and
  JSON-LD keep `title`.
- **Every `<img>` has non-empty `alt`.** Bing counts `alt=""` as missing (14 of 15 pages flagged
  2026-10-03). Card thumbnails sit in `aria-hidden` links, so they take the item's `image.alt` at no
  cost to screen readers; the nav and footer logos carry `alt="UseArazzo logo"` plus
  `aria-hidden="true"` so the link still reads as just "UseArazzo".
- **No em dashes or en dashes in site copy.** `pages/`, `_includes/`, `_layouts/`, `llms.txt`, and
  `README.md` were swept clean of all 58 occurrences. Rephrase with a colon, comma, semicolon,
  parentheses, or a sentence split. Hyphens inside compound words ("command-line", "step-by-step")
  are fine. Check with `grep -rn "&mdash;\|—\|&ndash;\|–" pages/ _includes/ _layouts/ llms.txt README.md`
  before calling copy done. This file is internal notes and is exempt.
- Prefer periods over semicolons when both work; a semicolon joining two loosely related clauses
  reads as odd.
- Lead with what the reader can do, not with what is missing. "For now the Validator runs from a
  checkout" beats "There is nothing to install yet".
- The upstream org profile README uses em dashes heavily, so strip them when porting from it.

## Product page conventions

The three product pages share a shape. Keep them parallel when editing one.

- **The Node.js requirement is stated where a reader installs** (owner, 2026-12-25), the one exception to "Package metadata does not belong on product pages". The npm error the site quoted for one day (`ETARGET`, `No matching version found for @usearazzo/<package>@*`) is gone from the pages: since 1.0.1-alpha.51 the CLI declares no `engines` and names the version it needs itself (toolkit#495). A library installed with a newer npm on a Node.js outside its `engines` can still hit it until a stable version ships.

- **Minimum Node.js is 18, and 22.15 or newer is recommended, on the entire site** (owner, 2026-12-25; toolkit#495, released in 1.0.1-alpha.51: the four libraries declare `>=18.0.0`, the CLI declares nothing). This replaces "22.15.0 or newer, except 23" of 2026-12-05. What a newer version adds (20.10: the live line; 22.15 and 23.5: `@usearazzo/*` imports of a JavaScript configuration) is in the CLI reference only. `_guides/streaming-json.md` keeps 22.15.0, for its own sample scripts. CI snippets keep `node-version: 22`.
- **Status badge ladder**: `Published` / `In development` / `Idea`. Since every package is published
  (2026-10-25), the owner removed the `Published` badges from the homepage cards, the product page H1s,
  the docs hub package cards, and the reference pages (no `status` front matter): one badge everywhere
  says nothing. Since 2026-12-05 `/cli/` lists only shipped commands, without badges. `Coming soon` marks a preview of something
  unbuilt on a published page (no current use outside the dated 2026-10-06 validator post).
- **Status callout** directly under the intro paragraph (`bg-[#F0F5E7] border-l-4 border-primary-light`),
  stating plainly what does not exist.
- **CTA pair**: "View source on GitHub" (primary) and "Follow Discussions" (secondary), both
  pointing at real destinations, never npm.
- **"Availability"**, not "Installation", while nothing is installable. An install heading promises
  a command that does not exist.
- **A published product page** (the Validator since 2026-10-04, the CLI since 2026-10-10) drops the status callout, pairs
  "Read the API reference" (primary; "Read the CLI reference" on `/cli/`) with "View source on GitHub" (secondary), and has an
  "Installation" section with the real `npm install` line. It sells the idea and hands every
  option and edge case to its `/docs/<package>/` reference instead of repeating the README. The
  rules above apply to any future unpublished product.
- **"Rest of the Toolkit"** for the sibling-product cards. "Built With" is only correct on `/cli/`,
  which is genuinely built with the other two (the Validator today, the Runner once published); on `/validator/` and `/runner/` it was backwards.
  Each of those pages ends with an "Under the hood, X uses ..." line naming the real dependency.
- **First FAQ is "How do I install the UseArazzo <Product>?"**, answered with the real command (it was
  "can I install this today?" while packages were unpublished; changed 2026-12-06, website#15).
- **SpecLynx is not mentioned on product pages.** It appears only in the About page's "Built on
  SpecLynx" section (and its `llms.txt` mirror), where it is founder lineage rather than a
  dependency note. The org's public members are `char0n` and `frantuma`, so "our own API tooling
  foundation" is accurate.
- **Never call an unpublished package "private".** `"private": true` in `package.json` is a publish
  guard; the source is public in the monorepo like everything else.

### Product page layout

`<main class="flex-1 min-w-0 max-w-4xl px-6 py-12">` — the **`min-w-0` is load-bearing**. Flex
children default to `min-width: auto`, so a wide `<pre>` refuses to shrink and pushes the column
past the viewport, which `overflow-x: hidden` on `html` then clips instead of scrolling. Without it
every product page loses the right edge of its prose below roughly 500px, and `.code-block`'s
`overflow-x: auto` can never fire. Verify at 420px after touching these pages.

### Diagrams

The Runner's architecture diagram is **inline SVG** in `pages/runner.html`, not an image: real text,
brand palette, `role="img"` with `<title>`/`<desc>`. There is no mermaid runtime on the site (the
one exception is loaded on demand by the dependencies tutorial's micro-app), so do not paste
rendered mermaid screenshots (they also mangle `<br/>` labels into run-on text). The old
`.architecture-box` / `.architecture-box-highlight` rules in `main.css` are now unused.

## Important Notes

- No mention of SmartBear or Swagger as company names in ApiDOM-adjacent content beyond what's
  already public (the founders' own Swagger contribution history on the About page is fine — that's
  founder biography, not proprietary company detail).
- **The site is live on the custom domain: `baseurl: ""`, `url: "https://usearazzo.com"`, with a
  `CNAME` of `usearazzo.com`.** These are the correct values; do not "restore" the old project-page
  pair (`baseurl: "/website"`, `url: "https://usearazzo.github.io"`), which is what an earlier
  version of this file documented as current. `usearazzo.github.io/website/` now 301s to the custom
  domain.
  - If you ever do test on the project URL again, note that the config and the `CNAME` have to move
    together. With a `CNAME` present, GitHub applies the custom domain as soon as DNS verifies, so a
    `/website` baseurl makes every real URL 404 at the domain root and serves GitHub Pages' default
    "Page not found" page instead.
  - That mismatch is not just a broken-links problem. It happened for a window on 2026-08-13
    (`CNAME` added in `0e1d355`, baseurl fixed later the same day in `7471ebe`), and Google crawled
    `usearazzo.com` during it, found only GitHub's 404 page, and cached **GitHub's Octocat as the
    site favicon** in search results and Search Console. The live favicon chain has been verified
    correct since (`/favicon.ico` is a valid ICO with 16/32/48px entries, Googlebot gets a 200,
    nothing is blocked in `robots.txt`); only Google's cache is stale. The fix is Request Indexing
    on the home page in Search Console plus patience, and **never renaming `/favicon.ico`**, since a
    moved favicon URL restarts Google's refresh clock.
- Never hardcode a root-relative path. Always `{{ '/path/' | relative_url }}` for `href`/`src`, and
  `{{ '/path/' | absolute_url }}` inside JSON-LD, which needs absolute URLs. A non-empty `baseurl`
  is what exposes these; three were found and fixed this way (`/favicon.ico`, the footer logo link,
  and `site.webmanifest`'s `id`/`start_url`).
- No confirmed LinkedIn/X/Twitter accounts for UseArazzo — footer/nav only link GitHub + email until
  real accounts exist. Don't add social icons speculatively.
