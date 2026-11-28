# Tasks

## 1. The vanilla catalog's tests

- [x] 1.1 In `src/main/instance_catalog.instance_content.test.ts`, split the tests along the two requirements:
  - `catalog`, "Vanilla instance catalog": "Vanilla lists" checks that every entry is a file under `samples/` and that none is a default mod, a fixture, a mod's collection or a default mosaic; "No default mosaic listed" checks that no default mosaic of the catalog's mods is listed.
  - `sample-mosaics`, "Samples in the vanilla catalog": two new tests, "Vanilla lists the samples" and "No sample default mosaic", hold the exact list and order the old ones had.

  Verify with `npm run test:instance-content`.

## 2. Tests of the reworded scenarios

- [x] 2.1 For each reworded scenario of `catalog`, `mod-stage`, `mod-sandbox`, `recently-used`, `mosaic-editing`, `mosaic-loading`, `collection-loading`, `collection-validation`, `tile-loading`, `tile-validation`, `mod-check` and `tile-bodies` (see their deltas), find the unit and e2e tests named after it (`rg` with the scenario's name in `src/` and `e2e/`). Check that each test does what the new steps say, on fixtures. A test that asserts a sample's title, score, field or address moves to a fixture with the property the step names. Where a step now gives a neutral address, such as `./mods/notes`, the test uses it. Verify with `npm run test` and `npx playwright test e2e/mod_stage.spec.ts e2e/mod_sandbox.spec.ts`.
- [x] 2.2 Do the same for the reworded scenarios of `default-mods`. The vanilla config scenarios ("Vanilla explorer lists the sample", "Vanilla explorer lists the flashcards sample", "Select the flashcards sample", "Vanilla explorer lists the country map sample", "Vanilla explorer lists the books after the laureates" and "Only the sample mosaics") are `@instance-content` tests that compare with the vanilla catalog's entries, read from it, not with the samples' titles or descriptions. The other scenarios' tests use the test catalog's fixtures. Verify with `npx playwright test e2e/default_mods.spec.ts` and `npm run test:e2e:instance-content`, including the 412×915 and 360×740 viewport tests.

## 3. Changeset and verification

- [x] 3.1 Add `.changeset/isolate-core-specs-from-instance-content.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "The core specs no longer name the shipped samples." Verify with `npx changeset status`.
- [x] 3.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change touches the instance-content tests, also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass.

## Workflow follow-up

- Archive the change once it is reviewed.
- Then propose the change that renames the scenarios, and their tests, that still mention a sample, and the unit fixture constants in `src/test/sample_mods.ts`.
