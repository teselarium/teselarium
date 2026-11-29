# Proposal

## Why

The four changes that isolated the tests from instance content left a few incoherences with `docs/code_principles.md`, some of them created by those changes:

- **Duplicate scenarios.** Rewording the vanilla explorer scenarios made scenarios that once named different samples say the same thing. The mod explorer has three scenarios that mean "lists the vanilla catalog's mods, in order", and the collection and mosaic explorers have two each. "The vanilla catalog lists no default mosaic" is stated four times, in `catalog` (twice), `sample-mosaics` and `default-mods`, each with a test. This goes against "Test each behavior once".
- **A convention that contradicts the samples' own specs.** `docs/code_conventions.md` says "A test of instance content checks its structure, not its wording." The rule was meant for the app's checks of the shipped pages, whose wording the owner may change. As written it also rules out the samples' own tests, whose specs describe the samples' contents: their titles, their tiles and the vanilla list.
- **Names the rename missed.** Eleven test titles that are not scenario names still name a sample, such as "Open Book List's page: …", and three comments of the unit test helpers and fixtures call the fixtures "sample".
- **A gap in the guards.** The guards watch requests: `fetchAppFile` in unit tests, and the page's requests in e2e. A test that reads `public/samples/` or `public/pages/` from disk passes both. Nothing does it today, but nothing stops it either.

## What Changes

- **One scenario per behavior.**
  - Each explorer's generic requirement gets one scenario that lists the catalog's entries in order, run on the test catalog.
  - Each explorer's "vanilla config" requirement gets one scenario that the vanilla app lists the vanilla catalog's entries.
  - The other vanilla explorer scenarios are removed.
  - "No default mosaic" is stated only by `catalog`'s "No default mosaic listed".
  - Tests follow their scenarios: they are merged, renamed or removed.
- **The convention says whose tests check wording.** A test of the app that uses instance content checks its structure, not its wording. Only the content's own tests, such as a sample's, check what it says.
- **The last names.** The eleven test titles and the three comments name the fixture or the property instead of a sample.
- **A disk guard.** A unit test fails when a file outside the instance-content tests and their helpers reads `public/samples/` or `public/pages/` from disk. The conventions' "Tests" section names it among the guards.
- The specs are edited in `openspec/specs/` directly, as `rename-sample-scenarios` did. OpenSpec 2.2.0 cannot drop a scenario from a modified requirement. No behavior changes, because each removed scenario repeats one that stays. So the change declares `skip_specs: true`.

Phone viewport and color schemes: no interface or layout changes, so this does not apply.

Mod API version: **none**. No mod API spec changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. Duplicate scenarios are removed or merged, and no behavior changes (`skip_specs: true`). The tasks edit `default-mods`, `catalog` and `sample-mosaics` in `openspec/specs/`.

## Impact

- `openspec/specs/default-mods/spec.md`, `openspec/specs/catalog/spec.md` and `openspec/specs/sample-mosaics/spec.md`: scenarios only.
- `e2e/default_mods.spec.ts` and `src/main/instance_catalog.instance_content.test.ts`: the tests of those scenarios.
- Eleven unit test titles in `src/main/stage/` and `src/lib/`, and comments in `src/test/app_files.ts`, `src/test/test_launches.ts` and `src/test/fixtures/mods/book_list/main.js`.
- A new unit test for the disk guard.
- `docs/code_conventions.md`, "Tests".
- No change to the app, its mods, the samples or the mod API. A patch changeset.
