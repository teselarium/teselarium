# Proposal

## Why

The three `isolate-*-from-instance-content` changes made the specs' scenario steps neutral, but they had to keep the scenario names: a modified requirement keeps its scenarios' names. So 70 scenarios in 18 core specs are still named after the samples, such as "Laureates on the map" or "Sample mosaic", while their steps no longer mention them. The tests are named after the scenarios, so a reader who finds "Laureates on the map" in a test expects the Nobel sample and finds a fixture.

The unit test helpers have the same problem. `src/test/sample_mods.ts` and its `SAMPLE_*` constants name the book list fixture of `src/test/fixtures/`, not the shipped sample. `src/test/sample_files.ts` serves the fixtures, the default mods and `public/`.

## What Changes

- The 70 scenarios get names that say what they check, such as "Mosaic score with aliases" for "Laureates on the map" in `combination-pickers`. The tests named after them get the same names. The mapping is in design.md, and each new name is unique across the specs.
- The scenarios are renamed in `openspec/specs/` directly, not through delta specs. OpenSpec 2.2.0 cannot rename a scenario in a delta: a MODIFIED requirement must keep its scenarios' names, and a requirement cannot be removed and added back under the same name. A rename changes no behavior, so the change declares `skip_specs: true`.
- Requirement names do not change, so no reference to a requirement breaks.
- `src/test/sample_mods.ts` becomes `src/test/fixture_mods.ts`, and its `SAMPLE_*` constants and `buildSampleCoversDecision` get names after the book list fixture, such as `BOOK_LIST_MOD_SOURCE`. `src/test/sample_files.ts` becomes `src/test/app_files.ts`.
- Kept as they are:
  - names where "sample" is not a shipped sample: the former `sample_collection` key ("Empty sample collection", "Sample collection outside the mod folder", "Mod without a sample collection"), the mod viewer's "Run with sample tiles" button ("Run with the sample tiles");
  - the scenarios about running without the samples ("Cases without the samples" and its two siblings);
  - "Declared open covers collections", where "covers" is a verb;
  - `e2e/sample_mod.ts`, which the instance-content tests use for the shipped samples;
  - the `sample-*` specs, which describe the samples;
  - the archived changes.

Phone viewport and color schemes: no interface or layout changes, so this does not apply.

Mod API version: **none**. No behavior changes; some renamed scenarios are in mod API specs, but a scenario's name is not part of the API.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Only scenario names change, which describe no behavior (`skip_specs: true`). The main specs are edited by the tasks.

## Impact

- `openspec/specs/`: scenario names in `collection-loading`, `collection-validation`, `combination-pickers`, `default-mods`, `mod-api-version`, `mod-app-actions`, `mod-check`, `mod-engine-api`, `mod-loading`, `mod-sandbox`, `mod-stage`, `mod-tests`, `mosaic-editing`, `mosaic-loading`, `site-consent`, `stage-bar`, `tile-loading` and `tile-validation`.
- Tests named after those scenarios, in `src/`, `e2e/` and `default_mods/`.
- `src/test/sample_mods.ts` and `src/test/sample_files.ts`, and the about 50 unit test files that import them.
- No change to the app, its mods, the samples or the mod API. A patch changeset says that tests and spec scenarios no longer carry the samples' names.
