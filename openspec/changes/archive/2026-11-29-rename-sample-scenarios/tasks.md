# Tasks

## 1. Scenario names in the specs

- [x] 1.1 Rename the 70 scenarios of design D3 in `openspec/specs/`, editing only their `#### Scenario:` lines, each in its spec and requirement. Verify:
  - `openspec validate --specs` passes;
  - `git diff --stat openspec/specs` shows only the 18 specs of D3;
  - `git diff openspec/specs | grep '^[-+]' | grep -v '^[-+][-+]'` holds only `#### Scenario:` lines, 70 removed and 70 added, matching D3.
- [x] 1.2 Check that no other scenario name of a core spec names a shipped sample: list the `#### Scenario:` lines outside `openspec/specs/sample-*/` that mention `nobel`, `laureate`, `country map`, `flashcards`, `book list` or `sample`, and verify that only the names kept in D3 are left.

## 2. Tests named after the scenarios

- [x] 2.1 Rename the tests named after each scenario of D3 in `src/`, `e2e/` and `default_mods/`, following design D2: the test file decides the spec when an old name is shared, and a detail after `: ` is kept. Verify that `rg -F` finds no old name of D3 as a test title (`it("`, `test("`) in those folders, and that each new name is found as a test title wherever its old name was.
- [x] 2.2 Check that the two mentions of "Laureates on the map" in `docs/modules/lib/mosaic/README.md` and `docs/modules/mosaics/README.md` are the sample mosaic's title, not the scenario's name, and leave them. Verify that no file in `docs/` names an old scenario name of D3 as a scenario.

## 3. Unit test helpers

- [x] 3.1 Rename `src/test/sample_mods.ts` to `src/test/fixture_mods.ts` and `src/test/sample_files.ts` to `src/test/app_files.ts` with `git mv`, update every import, and update the comments that call them "sample" (design D4). Verify that `rg "sample_mods|sample_files" src build e2e` finds nothing.
- [x] 3.2 Rename the constants and functions of design D4, and their comments, in `src/test/fixture_mods.ts` and every file that uses them. Verify:
  - `rg "\bSAMPLE_[A-Z_]+\b|buildSampleCoversDecision|serveMismatchedSampleMod|mismatched_sample" src` finds nothing;
  - `npx tsc -b` passes;
  - `npm run test` passes.

## 4. Changeset and verification

- [x] 4.1 Add `.changeset/rename-sample-scenarios.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "Spec scenarios and tests no longer carry the shipped samples' names." Verify with `npx changeset status`.
- [x] 4.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change renames instance-content tests and scenarios of mod API specs, also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass, and that the number of tests in each run is the same as before the change.

## Workflow follow-up

- Archive the change once it is reviewed. With `skip_specs: true`, archiving applies no delta: the main specs already hold the new names.
