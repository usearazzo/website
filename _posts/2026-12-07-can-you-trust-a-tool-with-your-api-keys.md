---
title: "Can You Trust a Tool With Your API Keys?"
description: "A workflow runner reads your API descriptions and calls your APIs with your credentials. Here is why you can trust UseArazzo with that, and how to check."
date: 2026-12-07
image:
  path: /assets/images/blog/can-you-trust-a-tool-with-your-api-keys.png
  webp: /assets/images/blog/can-you-trust-a-tool-with-your-api-keys.webp
  width: 1200
  height: 630
  alt: "A green shield on a dark green ground around a row of workflow steps, with a key going into the middle step and the line of steps leading out of the shield"
  caption: "The key goes to the one step that needs it, and nowhere else."
---

A tool that runs API workflows is not a harmless tool. It reads the descriptions of your APIs. It takes your credentials. Then it calls your APIs with them, one step after another.

So before you let such a tool into a project at work, you ask questions. Where do my documents go? Who sees my keys? Is the package I install really the code I read on GitHub? I'd ask the same about any tool.

Until this week, UseArazzo had no good place to answer them. The homepage said nothing about security at all. This post answers the questions one by one. Each answer comes with something you can check yourself, because "trust me" is not an answer.

If you are evaluating UseArazzo for a team, or you are the person who has to approve it, this post was written for you.

## Where do my documents and keys go?

Only where you send them.

Every UseArazzo package runs on your own machine or your CI runner. There is no UseArazzo account, no hosted service, and no telemetry. I checked the dependencies of all five packages as well. None of them sends usage data anywhere.

The packages make two kinds of network calls, and both are yours:

- **Documents you name.** An Arazzo document given by URL is fetched from where it lives, together with the documents it points at. Validating a local document that references only local files makes no network call at all.
- **APIs your workflow calls.** Running a workflow sends its requests to the servers its source descriptions name.

What about the keys? A credential goes only to the API it belongs to, never to another API in the same workflow. And `run-workflow` prints credentials and other secrets as `REDACTED` in every output: stdout, stderr, and report files.

## Can I read what it does?

Yes, every line.

All five packages are licensed under Apache 2.0 and live in one public repository, [usearazzo/arazzo-toolkit](https://github.com/usearazzo/arazzo-toolkit). The pipeline that releases them lives there too. There is no closed component.

That also answers a question people rarely ask aloud: what if UseArazzo goes away? You keep every right to run, fork, and maintain the toolkit. And your workflows are not locked in. Arazzo is an open specification of the OpenAPI Initiative, so an Arazzo document is yours to take to any tool that reads it.

## Is the package on npm built from that code?

Reading the source is worth little if the package on npm was built from something else. So how do you know?

Nobody publishes UseArazzo from a laptop. Every release is built, published, and signed by GitHub Actions. The pipeline holds no npm token and no signing key. Each package carries a signed statement, its **provenance**, naming the repository, the workflow, and the commit it was built from.

That is a claim like any other. Let's check it.

## How do I verify UseArazzo before I run it?

In three steps. No UseArazzo code runs until the last one.

**1. Download the package and verify who signed it.** `npm pack` only downloads the tarball. The [GitHub CLI](https://cli.github.com/) then checks that the toolkit's publish workflow signed those exact bytes:

```bash
mkdir verify-usearazzo && cd verify-usearazzo
npm pack @usearazzo/cli
gh attestation verify usearazzo-cli-*.tgz --repo usearazzo/arazzo-toolkit \
  --signer-workflow usearazzo/arazzo-toolkit/.github/workflows/publish.yml
```

The output ends like this:

```text
✓ Verification succeeded!

The following 1 attestation matched the policy criteria

- Attestation #1
  - Build repo:..... usearazzo/arazzo-toolkit
  - Build workflow:. .github/workflows/release.yml@refs/tags/v1.0.1-alpha.45
  - Signer repo:.... usearazzo/arazzo-toolkit
  - Signer workflow: .github/workflows/publish.yml@refs/tags/v1.0.1-alpha.45
```

I also tried to make it fail. A tampered tarball exits with code 1. So does the right tarball checked against the wrong signer workflow.

**2. Install without running anything, and verify every dependency.** With `--ignore-scripts`, npm unpacks the packages and runs no install script from any of them:

```bash
npm init -y
npm install --ignore-scripts @usearazzo/cli
npm audit signatures
```

```text
audited 110 packages in 1s

110 packages have verified registry signatures

50 packages have verified attestations
```

The first count says every one of the 110 tarballs is the one npm accepted. The second says 50 of them publish provenance, and npm verified each. All UseArazzo packages are among them.

**3. Now run it.**

```bash
npx usearazzo validate https://usearazzo.com/petstore-order.arazzo.yaml
```

```text
No problems found
```

Every check exits with an error when something does not verify. So the same commands work in CI, in front of the step that runs your workflows.

## What else comes in with it?

Installing one package brings in its dependencies, and your security team will want the list.

Every package ships with a signed **SBOM**, a Software Bill of Materials, in the SPDX 2.3 format. It lists every runtime dependency with its version, checksum, and license. It leaves development dependencies out, so a scanner reports only on what you install.

The SBOM is written by `npm sbom`, the command that ships with npm, not by a custom script. For the CLI it lists 110 packages, the same count `npm audit signatures` printed above. I ran a vulnerability scanner over the SBOMs of all five packages. It reported nothing.

You will find the files on each [GitHub release](https://github.com/usearazzo/arazzo-toolkit/releases), and every signed statement on the repository's [attestations page](https://github.com/usearazzo/arazzo-toolkit/attestations).

## What is not claimed?

A security page is easy to fill with badges. Here is what UseArazzo does not claim.

- **No certificate.** The releases meet SLSA v1 Build Level 3 by following the route GitHub documents for it. That level is self-assessed. No auditor has certified it.
- **No FIPS.** The toolkit does no cryptography of its own, so there is nothing to certify.
- **It is an alpha.** APIs may change before the stable release, so pin an exact version.

## What if I find a vulnerability?

Please don't open a public issue. Write to [info@usearazzo.com](mailto:info@usearazzo.com). The report is acknowledged, and the reply says how it will be handled.

## Closing words

So can you trust a tool with your API keys? Not because its author says so. You can trust it when your documents stay with you, the code is open, and every release proves where it came from. UseArazzo now does all three, and none of it needs my word.

Everything in this post, with every command and its full output, is on the new [Security and Supply Chain]({{ '/security/' | relative_url }}) page. Run the commands before you install anything. And if one of them ever fails for you, please tell me.
