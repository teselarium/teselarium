# Tasks

## 1. One scenario per behavior

- [x] 1.1 Edit the scenarios of design D1 in `openspec/specs/default-mods/spec.md`, `openspec/specs/catalog/spec.md` and `openspec/specs/sample-mosaics/spec.md`, and nothing else in those files. Verify:
  - `openspec validate --specs` passes;
  - `git diff openspec/specs` changes only the scenarios of D1;
  - each new scenario name appears once across `openspec/specs/`.
- [x] 1.2 Make the tests in `e2e/default_mods.spec.ts` follow D1:
  - the three "Explorer lists the catalog's …" tests are untagged, run on the test catalog, and compare with its entries, read from `src/test/registries/test_instance_catalog.ts`;
  - the three "Vanilla config lists …" tests stay `@instance-content`, compare with the vanilla catalog through `e2e/vanilla_catalog.ts`, and check that selecting an entry opens its viewer;
  - "Explorer requests no tile" runs on the test catalog;
  - before removing the tests of the removed scenarios, check that each of their assertions is in a kept test.

  Verify with `npx playwright test e2e/default_mods.spec.ts` and `E2E_RUN=instance-content npx playwright test e2e/default_mods.spec.ts`, and that no test title of a removed scenario is left.
- [x] 1.3 In `src/main/instance_catalog.instance_content.test.ts`, remove "No sample default mosaic", and make "Vanilla lists" stop checking default mosaics, which "No default mosaic listed" checks. Verify with `npm run test:instance-content`.

## 2. Convention

- [x] 2.1 Replace the two last items of "Tests" in `docs/code_conventions.md` with the text of design D2. Verify that the section still names no project path, and that the "Tests" section of `docs/releasing.md` and the principles agree with it.

## 3. Names

- [x] 3.1 Rename the eleven test titles of design D3, and their test functions' names. Verify that `npm run test` passes with the same number of tests, and that a search of test titles in `src/`, `e2e/` and `default_mods/` for `nobel`, `laureate`, `country map`, `flashcards`, `book list` and `sample` finds only:
  - the instance-content tests and their helpers;
  - the kept names of `rename-sample-scenarios` (the former `sample_collection` key, "Run with the sample tiles", "… without the samples");
  - the titles that name the book list fixture, as D3 does;
  - the guards' own tests in `src/test/app_files.test.ts`, `e2e/instance_content_guard.spec.ts` and `src/test/instance_content_reads.test.ts`, which are about the samples.
- [x] 3.2 Change the three comments of design D3. Verify that `npm run test` passes, and that the book list fixture's tests that read `main.js` still pass.

## 4. Disk guard

- [x] 4.1 Add `src/test/instance_content_reads.test.ts` (design D4). Its matching function's cases are:
  - `"public/samples/mods"`;
  - `join(PUBLIC, "samples")`;
  - `path.resolve(dir, "../public", "pages")`;
  - `"../src/main/instance_catalog.ts"`;
  - not matching: `"lib/core/engine/instance_catalog.ts"`, `"src/test/registries/test_instance_catalog.ts"` and `"/samples/"` as a URL path in a request.

  A test runs it on the files of D4 and fails with the files that match outside the allowed list. Verify:
  - `npm run test` passes;
  - a scratch file `src/test/scratch.test.ts` that reads `public/samples/` makes it fail, naming the file (then delete it).

## 5. Changeset and verification

- [x] 5.1 Add `.changeset/tidy-instance-content-tests.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "Tests check each behavior once, and no test reads instance content from disk." Verify with `npx changeset status`.
- [x] 5.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change touches instance-content tests, also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass.

## Workflow follow-up

- Archive the change once it is reviewed. With `skip_specs: true`, archiving applies no delta: the main specs already hold the edits.
