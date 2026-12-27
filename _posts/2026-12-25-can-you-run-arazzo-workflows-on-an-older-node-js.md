---
title: "Can You Run Arazzo Workflows on an Older Node.js?"
description: "Many tools run only on the newest Node.js, and many companies cannot upgrade. The UseArazzo CLI now runs on Node.js 18, long past its end of life."
date: 2026-12-25
image:
  path: /assets/images/blog/can-you-run-arazzo-workflows-on-an-older-node-js.png
  webp: /assets/images/blog/can-you-run-arazzo-workflows-on-an-older-node-js.webp
  width: 1200
  height: 630
  alt: "The UseArazzo Fork mark joined by a line to a play button and then to a panel that reads Node.js, with five checked tiles numbered 18, 20, 22, 24 and 26, in bright green on a dark green ground"
  caption: "One command, on the Node.js you already have."
---

If your team runs a Node.js that the rest of the world calls old, this post was written just for you.

Node.js has a calendar. Every long-term support version gets about three years, and then it reaches its **end of life**. Node.js 18 got there on 30 April 2025, and Node.js 20 on 30 April 2026. Today the supported versions are 22, 24 and 26.

Libraries follow that calendar. A new major release of a library often drops the versions of Node.js that have reached their end of life. That's a fair choice for a maintainer. Fewer versions mean fewer tests and newer language features.

A company doesn't move that way. Its Node.js version comes with a base image, a build server, or a list of approved software. Changing it is a project of its own, and usually it isn't yours to start. So the version stays, for whatever reason, long after the calendar says it shouldn't.

Can you still use the tools you want there? For UseArazzo, the answer is now yes. Its CLI runs on Node.js 18 and newer. A week ago it didn't, and that story starts with an error.

## What happens when a tool wants a newer Node.js?

In the best case, you get a clear message. Often you get something else.

Let me show you, and I don't have to look far for an example. Until this week, UseArazzo was one of those tools. Every package declared Node.js 22.15 or newer, except 23.

Then Kin Lane reran his Arazzo Conformance suite at API Evangelist. The suite scores Arazzo tools on a shared set of documents, and this run used the newest version of each tool. [His note about that run](https://github.com/api-evangelist/arazzo-conformance/pull/3#issuecomment-8046293011) had one sentence I didn't expect. On Node.js 22.12, npm could not install UseArazzo at all.

Node.js 22.12 isn't even past its end of life. I reproduced it on Node.js 22.14. Here is the first command of the [UseArazzo CLI]({{ '/cli/' | relative_url }}) there:

```text
$ npx @usearazzo/cli --version
npm error code ETARGET
npm error notarget No matching version found for @usearazzo/cli@*.
npm error notarget In most cases you or one of your dependencies are requesting
npm error notarget a package version that doesn't exist.
```

Read it once more. Nothing in it mentions Node.js. It says that the version doesn't exist.

But the package was there, and so was the version. On Node.js 22.15 the same command printed a version number. Somebody who reads this error has no reason to check `node --version`. They can conclude that the package is gone, and move on.

## Why does npm say the version doesn't exist?

It starts with a field called **`engines`**. What is it?

Every npm package has a `package.json` file that describes it. In its [`engines` field](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#engines), a package says which versions of Node.js it works on. This is what the UseArazzo CLI said:

```json
{
  "engines": {
    "node": ">=22.15.0 <23 || >=24.0.0"
  }
}
```

In plain words: Node.js 22.15 or newer, except 23.

The field is meant as advice. npm reads it during an install and compares it with the Node.js that is running. When the two don't fit, npm prints a warning and installs the package anyway. That's the idea, at least.

Here, three things meet. None of them is a problem on its own.

- **The package declared `engines`.** So on Node.js 22.14, the newest release didn't fit.
- **`npx` asks for any version.** With no version in the command, npm looks for `*`. It tries the release tagged `latest` first. That release doesn't fit the running Node.js, so npm sets it aside and looks for another one that matches `*`.
- **Every release so far is a prerelease**, an alpha in this case. And `*` never matches a prerelease. So nothing is left.

That's how a package with dozens of releases ends up with "no matching version".

I did my homework and asked npm's own version picker, the `npm-pick-manifest` package. I gave it the published metadata of the CLI and Node.js 22.14:

| Metadata | What `*` picks |
| --- | --- |
| As published | `ETARGET` |
| `engines` removed from the latest release | the latest release |
| A stable release with the same `engines` | the stable release |

Notice the last row. With a stable release, npm installs the package and only warns about the Node.js version. The hard error belongs to packages that have published prereleases only. A young package is in exactly that state when people try it for the first time.

There is one more thing in that table for you. Has `npx` given you this error for some other package? Ask for the tag by name, `npx some-package@latest`. Then npm doesn't go looking for `*`, and it installs the release.

## Did the CLI really need Node.js 22.15?

Well, the error was one problem. The requirement behind it was another. So I got past the error with `@latest`, and ran the published packages on older versions of Node.js.

Here is what broke:

| What I tried | What I got | What was behind it |
| --- | --- | --- |
| `validate` on Node.js 18 | `SyntaxError: Invalid regular expression flags` | The library that draws the progress line of `run-workflow` can't be parsed there. The CLI loaded it at startup. |
| Loading the Runner on Node.js 18 | `ReferenceError: File is not defined` | The bundled HTTP client extends the global `File`, which Node.js has since 20. |
| `run-workflow` with a wrong input on Node.js 20 | `Error: allowedTypes.intersection is not a function` | Wording why an input is invalid calls `Set.prototype.intersection`, which Node.js has since 22. |
| A JavaScript configuration file on Node.js 20 | `Error: nodeModule.registerHooks is not a function` | `module.registerHooks` came with Node.js 22.15. |

Four more errors, and none of them names Node.js either.

But notice what is not in the table. Nothing in it is about parsing a document, or about validating one. From Node.js 20 on, nothing in it is about sending the requests of a workflow either. What stood in the way was a progress line, one global that the HTTP client wanted, the wording of one error, and the loading of one kind of configuration file.

So the declared version described the most demanding corner of the toolkit. And everybody paid for it, including the people who would never visit that corner.

## So which Node.js do I need now?

Any version from 18 up to the newest one, which is 26 today. Node.js 18 is twenty months past its end of life, and both commands run on it.

| Node.js | Its state today | `validate` and `run-workflow` |
| --- | --- | --- |
| 18 | End of life since April 2025 | Both run |
| 20 | End of life since April 2026 | Both run |
| 22 | Supported | Both run |
| 24 | Supported | Both run |
| 26 | Supported, the newest | Both run |

So nothing changes at the top. The newest Node.js works as it did before, and the old ones now work too. Node.js 23, the old exception, runs both commands as well.

Here is `validate` on Node.js 18, on [the broken sample]({{ '/petstore-order-broken.arazzo.yaml' | relative_url }}) from the earlier posts. npm prints a few warnings before the first run, and I'll come back to them:

```text
$ node --version
v18.17.1
$ npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml
https://usearazzo.com/petstore-order-broken.arazzo.yaml
  126:17-126:29  warning  9050102  stepId SHOULD match the pattern [A-Za-z0-9_\-]+
  132:20-132:52  error    9060301  Parameter value starting with "$" must be a valid Arazzo Runtime Expression.

✖ 2 problems (1 error, 1 warning)
```

And here is `run-workflow`, on the same Node.js. Five real requests to the public Petstore:

```text
$ npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":"theUser","password":"12345"}'
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order.arazzo.yaml

✔ Step loginUser  GET /user/login  (1197 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step findAvailablePets  GET /pet/findByStatus  (464 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/0/id != null

✔ Step placeOrder  POST /store/order  (114 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/id != null

✔ Step retrieveOrderedPetDetails  GET /pet/{petId}  (170 ms)
  │ success criteria  ✔ $statusCode == 200

✔ Step verifyOrderConfirmation  GET /store/order/{orderId}  (113 ms)
  │ success criteria  ✔ $statusCode == 200
  │                   ✔ $response.body#/status == 'placed'

Summary
  Workflow  authenticateAndOrderPet completed
  Server    https://petstore3.swagger.io
  Steps     5 passed, 5 total
  Criteria  8 passed, 8 total
  Time      2085 ms
  Outputs   petName, petCategory, petId, orderId, orderStatus, orderQuantity
            not set: orderShipDate
```

There it is. I ran both commands on Node.js 18.0, 20.19, 22.14, 23.11, 24.22 and 26.13 too. Apart from the timings, every version printed the same lines.

A wrong input gets its reason on an older Node.js too. Give `username` a number instead of a string. This is Node.js 18 again, and 20, 22, 24 and 26 print the same:

```text
$ npx @usearazzo/cli run-workflow https://usearazzo.com/petstore-order.arazzo.yaml \
    -w authenticateAndOrderPet \
    --inputs '{"username":1,"password":"12345"}'
Running workflow authenticateAndOrderPet
from https://usearazzo.com/petstore-order.arazzo.yaml
Error: the inputs of workflow "authenticateAndOrderPet" fail its "inputs" schema
  /username  Expected a string
```

That's the run that used to end with `allowedTypes.intersection is not a function`.

A promise like "runs on Node.js 18" holds only as long as something checks it. So every change to the toolkit now runs both commands on Node.js 18.0 and 20.10 in CI. On Node.js 16, it checks the message you'll see below.

### A word on npm warnings

On Node.js 18 and 20, npm prints warnings like this one before the first run:

```text
npm warn EBADENGINE Unsupported engine {
npm warn EBADENGINE   package: 'ora@10.0.0',
npm warn EBADENGINE   required: { node: '>=22' },
npm warn EBADENGINE   current: { node: 'v20.19.1', npm: '10.8.2' }
npm warn EBADENGINE }
```

They come from packages the CLI depends on, and they are warnings. The command runs after them, as you saw above. This one is about the library that draws the progress line.

Notice what the warnings tell you, though. On Node.js 18 there were eight of them, and five of those packages ask for Node.js 22 or newer. That's the calendar from the beginning of this post, at work. The CLI stands on those packages and still runs where they say they won't.

### What does a newer Node.js add?

Two small things. Node.js 22.15 or newer stays the recommended version, because there you get everything:

| From Node.js | You also get |
| --- | --- |
| 20.10 | The live line that shows the current step while a workflow runs. |
| 22.15 | A JavaScript configuration file can import `@usearazzo/*` packages that your project hasn't installed. On older versions, install them in the project. |

So an older Node.js doesn't lose a command. It loses a detail.

## What happens on a Node.js older than 18?

The CLI tells you. Here it is on Node.js 16, after the warnings from npm:

```text
$ npx @usearazzo/cli validate https://usearazzo.com/petstore-order.arazzo.yaml
Error: usearazzo needs Node.js 18 or newer (this is 16.16.0); upgrade Node.js
```

One line. It names the version the command needs, the version you have, and what to do about it. Compare it with the error this post started with.

The check is the first thing the command does, before it loads anything else. Let me show you the code. This is the whole file that `npx` starts, without its comment:

```js
#!/usr/bin/env node

if (Number.parseInt(process.versions.node, 10) < 18) {
  process.stderr.write(
    `Error: usearazzo needs Node.js 18 or newer (this is ${process.versions.node}); upgrade Node.js\n`,
  );
  process.exitCode = 2;
} else {
  import('../src/cli.mjs')
    .then(({ program }) => program.parse())
    .catch((error) => {
      console.error(error);
      process.exitCode = 1;
    });
}
```

Quite simple. The file uses nothing that an old Node.js can't parse. The rest of the CLI is imported only after the check has passed. So an old Node.js never reaches the code it would choke on.

## How does one command run on so many versions?

There was no single trick. Each of the four errors got its own small fix:

- **The progress line** is loaded only when a workflow runs. Where it can't be parsed, the run goes on without it.
- **The HTTP client** no longer needs the global `File`. Where Node.js doesn't have it, the client builds on `Blob`, which is there.
- **The reasons for invalid inputs** needed one missing method. `run-workflow` adds it where Node.js doesn't have it.
- **A JavaScript configuration file** loads without `module.registerHooks` too. Its imports are then resolved from your project.

The four fixes have one thing in common. None of them stops you at the door. Three of them ask whether a **feature** exists, right where it is needed. The progress line has to ask for the version number, because code can't ask whether a piece of syntax will parse. But it asks only when a workflow runs, and the run goes on either way.

And the door itself? The CLI no longer declares `engines` at all. It checks the version itself, as you saw in the previous section. It's important to realize why. `engines` is the field that produced "No matching version found". As long as every release is a prerelease, any version in that field can produce it again.

The four libraries behind the CLI keep the field, and now it says Node.js 18. On Node.js 18.0, each of them loads as an ES module and as CommonJS.

## What can a package author take from this?

If you publish a command line tool on npm, three things from this story are yours to keep:

- **`engines` on a prerelease hides the package.** Until you have a stable release, a mismatch doesn't give your user a warning. It gives them "No matching version found".
- **A command can check Node.js itself.** It takes a few lines, and the message can name both versions.
- **Require only what the main job needs.** If one feature needs a newer Node.js, let that feature say so when somebody uses it.

## Closing words

Node.js 22.15 or newer is still the version I recommend. But a recommendation is not a requirement. Upgrading Node.js is a decision for you and your company, and a workflow tool has no business making it for you.

So try it on the Node.js you have:

```sh
npx @usearazzo/cli validate https://usearazzo.com/petstore-order-broken.arazzo.yaml
```

If it doesn't run there, I'd like to hear about it in [Discussions](https://github.com/orgs/usearazzo/discussions). To see everything the two commands can do, start with the [CLI reference]({{ '/docs/cli/' | relative_url }}).
