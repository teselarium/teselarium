# Design

## Context

See proposal.md, "Why". The facts that shape the approach:

- OpenSpec 2.2.0 checks, at validation and at archive, that a MODIFIED requirement keeps every scenario name of the main spec, and refuses a requirement that a delta both removes and adds. So a delta cannot rename a scenario without renaming its requirement.
- Tests are named after scenarios with the exact name as the test's title, in `it("<name>", ...)` or `test("<name>", ...)`. Some old names are used by several specs, such as "Laureates on the map" (four specs) and "Sample mosaic" (three), so a name alone does not tell which spec a test belongs to.
- `src/test/sample_mods.ts` is imported by about 46 files and `src/test/sample_files.ts` by about 47.

## Goals / Non-Goals

**Goals:**
- No scenario name in a core spec, and no test title, names a shipped sample.
- Every new scenario name is unique across the specs, so each test maps to one scenario.
- The unit test helpers are named after what they serve.

**Non-Goals:**
- Renaming requirements.
- The `sample-*` specs, `e2e/sample_mod.ts` and the instance-content tests that use the samples.
- The archived changes, which record history.
- Strings inside test-owned fixtures, such as a fixture mosaic titled `Laureates on the map`: they are data, not names.

## Decisions

### D1. Rename in the main specs, with `skip_specs: true`

The tasks edit the `#### Scenario:` lines in `openspec/specs/<spec>/spec.md` directly, from the table in D3, and nothing else in those files. A scenario's name describes no behavior, so no delta spec is needed, and the change declares `skip_specs: true`.

*Alternatives:*
- REMOVED and ADDED deltas under new requirement names. Rejected: about 60 requirements would get new names only to rename a scenario, and every reference to them in other specs and in the docs would have to follow.
- Keeping the names. Rejected: the tests would keep sample names on fixture tests.

### D2. Tests follow the scenario, found by spec

A test named after a renamed scenario takes the new name. When the old name is used by several specs, the test file decides the spec: for example, the "Laureates on the map" in `src/main/stage/` or `e2e/stage_bar.spec.ts` is `stage-bar`'s or `combination-pickers`' one, by the requirement its `describe` covers. A test whose title adds a detail after the name, as `"<name>: <detail>"`, keeps the detail, as in "Sample mosaic: Edit a copy, in copy mode", which becomes "Catalog mosaic offers a copy: Edit a copy, in copy mode".

### D3. The scenario names

| Spec | Requirement | Old name | New name |
|---|---|---|---|
| `collection-loading` | Load a tile collection from a location | Load the sample collection | Load the books fixture collection |
| `collection-loading` | Read a collection's index without loading tiles | Index of the sample collection | Index of the books fixture collection |
| `collection-validation` | Validate every tile of a collection | Validate the sample collection | Validate the books fixture collection |
| `collection-validation` | Validation is idempotent | Validate the sample collection twice | Validate the books fixture collection twice |
| `combination-pickers` | Tile-match counts | Laureates without aliases | Mod page score without aliases |
| `combination-pickers` | Mosaics of a pair are marked | Laureates have a mosaic with the country map | Collection with a mosaic for the mod |
| `combination-pickers` | Choosing a mod | Book List on the laureates' map data | Another mod on the mosaic's collection |
| `combination-pickers` | Rows with mosaics open a page | Open Country Map's page | Open a mod's page |
| `combination-pickers` | Scores with aliases | Laureates on the map | Mosaic score with aliases |
| `default-mods` | Mod explorer | Vanilla explorer lists the sample | Vanilla mod explorer lists the catalog's mods |
| `default-mods` | Mod explorer | Vanilla explorer lists the flashcards sample | Vanilla mod explorer lists no other mod |
| `default-mods` | Mod explorer vanilla config | Select the flashcards sample | Select a mod of the vanilla catalog |
| `default-mods` | Mod explorer vanilla config | Vanilla explorer lists the country map sample | Vanilla mod explorer keeps the catalog's order |
| `default-mods` | Mod viewer | View the sample mod | View a mod with a config and a default mosaic |
| `default-mods` | Mod viewer shows the check report | Sample mod passes | Mod with passing tests |
| `default-mods` | Collection explorer | Vanilla explorer lists the Nobel laureates | Vanilla collection explorer lists the catalog's collections |
| `default-mods` | Collection explorer vanilla config | Vanilla explorer lists the books after the laureates | Vanilla collection explorer keeps the catalog's order |
| `default-mods` | Collection viewer | View a sample collection | View a collection |
| `default-mods` | Mosaic explorer | Vanilla explorer lists the sample mosaics | Vanilla mosaic explorer lists the catalog's mosaics |
| `default-mods` | Mosaic explorer vanilla config | Only the sample mosaics | Vanilla mosaic explorer lists no default mosaic |
| `default-mods` | Mosaic viewer | View the laureates' map | View a mosaic with aliases |
| `default-mods` | Mosaic viewer shows its mod and collection | Mod and collection of the laureates' map | Mod and collection of a mosaic |
| `default-mods` | Mosaic explorer shows where mosaics live | Imported and sample mosaics | Imported and catalog mosaics |
| `default-mods` | Mosaic viewer shows where a user mosaic comes from | Sample mosaic | Catalog mosaic has no origin section |
| `default-mods` | Mosaic viewer edits mosaics | Edit a copy of a sample | Edit a copy of a catalog mosaic |
| `default-mods` | What "Download" saves | Download a sample from the explorer | Download a catalog mosaic from the explorer |
| `mod-api-version` | API version in the mount context | Sample mod reads the version | Matching mod reads the version |
| `mod-api-version` | Matching mods start without asking | Sample mod | Matching mod starts |
| `mod-api-version` | Inspect reports the API range | Inspect the sample mod | Inspect a matching mod |
| `mod-app-actions` | The action dialog names the mod | Sample mod asks | A running mod asks |
| `mod-check` | Check a mod | Check the sample mod | Check a passing mod |
| `mod-check` | Bundle check | Sample tile that does not match | Default mosaic tile that does not match |
| `mod-check` | Check a mosaic | Check the laureates' map | Check a mosaic with aliases |
| `mod-engine-api` | Mount context | Sample mount context | Mount context of the book list fixture |
| `mod-engine-api` | Mods receive only tiles of their type | Sample tiles are books | Tiles of the mod's type |
| `mod-engine-api` | Inspect a mod | Inspect the sample mod | Inspect the book list fixture |
| `mod-engine-api` | Inspect a collection | Inspect the sample collection | Inspect the books fixture collection |
| `mod-engine-api` | A mosaic's aliases rename tile fields | Laureates become country tiles | Aliases rename tile fields |
| `mod-engine-api` | Inspect a mosaic | Inspect the laureates' map | Inspect a fixture mosaic |
| `mod-engine-api` | Open a mosaic in a new sandbox | Open the laureates' map | Open a fixture mosaic |
| `mod-loading` | Load a mod from a location | Load the sample book list mod | Load the book list fixture mod |
| `mod-loading` | Permission declarations | Sample show permission | Show permission of the book list fixture |
| `mod-sandbox` | The mod entrypoint is mounted | Sample mod mounts | Mod mounts with its tiles |
| `mod-sandbox` | Content hosts | Sample content hosts | Content hosts of the app's origin |
| `mod-sandbox` | Grant declared permissions to mods from the app's origin | Sample covers are shown | Declared images are shown |
| `mod-sandbox` | Grant a mosaic's show permissions | Covers declared by a mosaic from the app's origin | Images declared by a mosaic from the app's origin |
| `mod-sandbox` | Sites from a mosaic | Covers of the books' mosaic for Flashcards | Sites lines for a mod without permissions |
| `mod-stage` | Open a mosaic from a run link | Laureates on the map | Mosaic run link |
| `mod-stage` | Reload the tiles of a mosaic | Reloaded laureates keep their aliases | Reloaded tiles keep their aliases |
| `mod-stage` | Sites of a mosaic in a run link | Covers kept for another mod | Sites kept for another mod |
| `mod-tests` | Tests run in the check | Sample mod tests pass | Mod tests pass |
| `mosaic-editing` | Hints of a draft | Laureates on the map | Hints with aliases |
| `mosaic-editing` | Copies have absolute references | Copy of a sample mosaic | Copy of a mosaic with a relative mod |
| `mosaic-editing` | A mosaic from a combination | Flashcards with the laureates' books | Combination opened with sites |
| `mosaic-editing` | Title of a mosaic from a combination | Titled after the laureates' books | Titled after the mod and collection |
| `mosaic-loading` | Load a mosaic file from a reference | Sample mosaic | Load a mosaic file |
| `mosaic-loading` | Alias format | Aliases of the laureates | Aliases as written |
| `site-consent` | Allow grants the checked lines | Allowed covers load | Allowed images load |
| `site-consent` | Show without them refuses the listed lines | Run without the covers | Run without the images |
| `stage-bar` | One-row stage bar | Sample mod with its collection | Mod with its collection |
| `stage-bar` | Empty levels are dimmed | Sample mod has no issues | Mod without issues |
| `stage-bar` | Notification of the loaded collection | Sample collection | Collection of three tiles |
| `stage-bar` | Combination capsules | Laureates on the map | Capsules of a catalog mosaic |
| `stage-bar` | Sites chip | Kept covers | Kept sites |
| `stage-bar` | Edit button | Sample mosaic | Catalog mosaic offers a copy |
| `tile-loading` | Load a tile from a location | Load a sample tile | Load a fixture tile |
| `tile-loading` | Parse the frontmatter into metadata | Sample frontmatter | Fixture frontmatter |
| `tile-loading` | Keep the body unchanged | Sample body | Fixture body |
| `tile-validation` | Build a tile validator from a tile type file | Build from the sample book type | Build from the book fixture type |
| `tile-validation` | Validate a tile against a tile type | Matching sample tile | Matching fixture tile |

Kept, because "sample" or "covers" does not mean a shipped sample there: "Empty sample collection", "Sample collection outside the mod folder", "Mod without a sample collection", "Run with the sample tiles", "Cases without the samples", "Collection cases without the samples", "Mosaic cases without the samples" and "Declared open covers collections".

### D4. The unit test helpers

- `src/test/sample_mods.ts` becomes `src/test/fixture_mods.ts`: it builds and serves the fixture mods of `src/test/fixtures/`.
- `src/test/sample_files.ts` becomes `src/test/app_files.ts`: it serves the app's files as the built app does (the fixtures, the default mods and `public/`), and guards the instance content.
- The constants of the book list fixture are named after it:

| Old | New |
|---|---|
| `SAMPLE_MOD_SOURCE` | `BOOK_LIST_MOD_SOURCE` |
| `SAMPLE_ENTRYPOINT` | `BOOK_LIST_ENTRYPOINT` |
| `SAMPLE_TYPE_SOURCE` | `BOOK_TYPE_SOURCE` |
| `SAMPLE_DEFAULT_MOSAIC_SOURCE` | `BOOK_LIST_DEFAULT_MOSAIC_SOURCE` |
| `SAMPLE_COLLECTION_SOURCE` | `BOOKS_COLLECTION_SOURCE` |
| `SAMPLE_TILE_SOURCES` | `BOOK_TILE_SOURCES` |
| `SAMPLE_MOD_REFERENCE` | `BOOK_LIST_MOD_REFERENCE` |
| `SAMPLE_COLLECTION_REFERENCE` | `BOOKS_COLLECTION_REFERENCE` |
| `SAMPLE_MOSAIC_SOURCE` | `BOOKS_MOSAIC_SOURCE` |
| `SAMPLE_MOSAIC_REFERENCE` | `BOOKS_MOSAIC_REFERENCE` |
| `SAMPLE_RUN_HASH` | `BOOK_LIST_RUN_HASH` |
| `SAMPLE_COLLECTION_RUN_HASH` | `BOOK_LIST_COLLECTION_RUN_HASH` |
| `SAMPLE_VIEWER_RUN_HASH` | `BOOK_LIST_VIEWER_RUN_HASH` |
| `SAMPLE_COVERS_PERMISSION` | `BOOK_LIST_COVERS_PERMISSION` |
| `buildSampleCoversDecision` | `buildBookListCoversDecision` |
| `MISMATCHED_SAMPLE_MOD_SOURCE`, at `mods/mismatched_sample/` | `MISMATCHED_DEFAULT_MOSAIC_MOD_SOURCE`, at `mods/mismatched_default_mosaic/` |
| `serveMismatchedSampleMod` | `serveMismatchedDefaultMosaicMod` |

Their comments say "the book list fixture" or "the books fixture collection", as the specs do.

- `src/test/sample_files.test.ts`, the test of `src/test/sample_files.ts`, becomes `src/test/app_files.test.ts`.
- The test files' own constants of the same fixtures follow the same names:

| Old | New | Where |
|---|---|---|
| `SAMPLE_LINK` | `BOOK_LIST_LINK` | `src/test/test_stages.ts` and the files that use it |
| `SAMPLE_COLLECTION` | `BOOKS_COLLECTION` | `src/lib/mod/mod_loader.test.ts` |
| `SAMPLE_COLLECTION_PATH` | `BOOKS_COLLECTION_PATH` | `src/lib/tile/collection_loader.test.ts` |
| `SAMPLE_COLLECTION_URL` | `BOOKS_COLLECTION_URL` | `src/lib/tile/collection_*.test.ts` |
| `SAMPLE_BOOK_FILES` | `BOOK_FILES` | `src/lib/tile/collection_loader.test.ts` |
| `SAMPLE_COVER_URLS` | `BOOK_COVER_URLS` | `src/lib/core/engine/mod_launch.test.ts` |
| `SAMPLE_MOD` | `BOOK_LIST_MOD` | `src/lib/core/permissions/mod_grants.test.ts` |
| `SAMPLE_MOD_FILES` | `BOOK_LIST_MOD_FILES` | `src/lib/core/engine/mod_check_report.test.ts` |
| `SAMPLE_MOSAIC_LINK` | `BOOKS_MOSAIC_LINK` | `src/lib/core/engine/mod_api_surface.test.ts` |
| `SAMPLE_MOSAIC_LISTING` | `BOOKS_MOSAIC_LISTING` | `src/lib/core/stage/stage_controller.test.ts` |
| `SAMPLE_SOURCES` | `BOOK_LIST_SOURCES` | `src/lib/core/sandbox/sandbox_policy.test.ts` |
| `SAMPLE_URL`, a shipped sample mosaic | `SHIPPED_MOSAIC_URL` | `src/test/app_files.test.ts` |

## Risks / Trade-offs

- [Editing main specs outside a delta leaves no delta to review at archive] → The table in D3 is the review: each `#### Scenario:` line that changes is in it, and the tasks check that the specs differ from the table in nothing else.
- [A test keeps an old name] → A task searches `src/`, `e2e/` and `default_mods/` for every old name of D3, and finds none outside the kept list and the archive.
- [An old name that several specs share goes to the wrong scenario] → D2's rule, and a check that each new name is used by at least one test where the old one was.
