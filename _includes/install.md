# usearazzo

> A free, open source CLI that validates Arazzo documents and runs the API workflows they describe.

I want you to install UseArazzo for me. Execute all the steps below autonomously.

OBJECTIVE: Get the UseArazzo CLI working on this machine and validate every Arazzo document in this project.

DONE WHEN: The sample document validates with exit code 0, the sample workflow completes with exit code 0 or has failed twice, and I have a report with the validation result of every Arazzo document in this project.

## TODO

- [ ] Check the Node.js version
- [ ] Validate the sample document
- [ ] Run the sample workflow
- [ ] Find and validate the Arazzo documents in this project
- [ ] Report the results

## Rules

- You must not install anything globally or change the Node.js version.
- You must not run any workflow from this project. Running a workflow makes real API calls.
- You must not create, edit or delete files in this project.
- If a command fails in a way this file does not describe, show me its exact output.

## 1. Check the Node.js version

```bash
node --version
```

You need Node.js 18 or newer. 22.15 or newer is recommended. If Node.js is missing or older than 18, stop and tell me.

## 2. Validate the sample document

Run the commands of steps 2 and 3 from an empty temporary directory outside this project. The CLI reads a configuration file from the current directory, and the one of this project must not apply to the sample.

```bash
npx --yes @usearazzo/cli@latest validate https://usearazzo.com/petstore-order.arazzo.yaml
```

You must see `No problems found` and exit code 0. On older Node.js versions npm may print `EBADENGINE` warnings first. You can ignore the warnings, but not an `npm error`.

## 3. Run the sample workflow

This makes five calls to the public Swagger Petstore and places a demo order there. The credentials are sample values.

```bash
npx --yes @usearazzo/cli@latest run-workflow https://usearazzo.com/petstore-order.arazzo.yaml -w authenticateAndOrderPet --inputs '{"username":"theUser","password":"12345"}'
```

You must see `5 passed, 5 total` in the summary and exit code 0. The Petstore is a public demo server, so if the run fails, try it once more. If it fails again, do not run it a third time. Continue with step 4 and tell me in the report that this step did not pass.

## 4. Find and validate the Arazzo documents in this project

Go back to the root directory of this project. Search it for:

- YAML and JSON files whose top-level `arazzo` field is a version, such as `1.0.1`, whatever the file is called
- files named `*.arazzo.yaml`, `*.arazzo.yml` or `*.arazzo.json`, whatever they contain

Skip dependencies and build output, such as `node_modules`.

Validate each one. This also downloads the API descriptions the document names, but calls none of the APIs they describe.

```bash
npx --yes @usearazzo/cli@latest validate --no-js-config "path/to/document.arazzo.yaml"
```

Exit code 0 means no errors, though warnings may be listed. Exit code 1 means the document has errors. Exit code 2 means the CLI could not do its work. Do not fix anything.

If the output has `npm error` lines, the CLI did not run and the document was not checked. Show me that output in the report.

`--no-js-config` keeps the CLI from running JavaScript from this project. If it warns that it skipped a configuration file, say so in the report, because the project's own settings may give a different result.

If there are no Arazzo documents, that is fine. Say so in the report.

## 5. Report the results

Tell me:

- the Node.js version
- whether the sample validated and ran
- each Arazzo document you found, with every reported problem and its line number

Then offer the next step that fits, and wait for my answer:

- Documents with problems: offer to fix them.
- Documents without problems: offer to validate them in CI, following https://usearazzo.com/docs/cli/#ci. Add only the validate step of that example, not the one that runs a workflow.
- No documents: point me to https://usearazzo.com/docs/guides/getting-started/

EXECUTE NOW: Complete the above TODO list to achieve: the sample document validates with exit code 0, the sample workflow completes with exit code 0 or has failed twice, and I have a report with the validation result of every Arazzo document in this project.

For more context, see https://usearazzo.com/llms.txt
