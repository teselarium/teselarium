# Proposal

## Why

Tests in the default runs read content that an instance owner may replace: the sample mods, collections and mosaics, the vanilla catalog, and the shipped pages. Editing any of them breaks tests that check no such thing.

This is the fourth change on the problem, after `centralize-test-sample-references`, `isolate-tests-from-samples` and `decouple-e2e-from-shipped-pages`. Each one fixed the tests it found, and new coupled tests came after it. The lint rule from `isolate-tests-from-samples` blocks imports of `e2e/sample_mod.ts`, but the new tests write the `./samples/...` addresses directly. `add-github-links` then added About and Home tests that read the shipped pages. Nothing in the test runs stops this, and the specs invite it: their scenarios name the samples' titles, scores and fields, and the tests are named after those scenarios.

## What Changes

- **A name for it.** *Instance content* is what an instance owner may replace: pages, samples and catalog entries. The default mods, the theme and the icons are parts of the app.
- **Test-owned fixtures.** The e2e tests get a small set of neutral mods, a collection and mosaics (one with aliases, one with long titles), served from `e2e/test_mods/`. They replace the samples in the stage bar, combination list, sidebar, user catalog, settings and default mod tests.
- **The test catalog in the default run.** The e2e builds of the default run list the test-owned entries in place of the vanilla catalog, so no test can borrow a catalog entry's address. One build with the vanilla catalog serves the instance-content tests.
- **Guards.** In the default runs, no test can read instance content, unless it serves that file itself:
  - in e2e, a shared fixture fails any test that loads a sample, and answers the shipped pages' addresses with neutral test-owned pages;
  - in unit tests, `fetchAppFile` refuses the samples and pages.

  The instance-content tests are exempt.
- **Fewer duplicate tests.** Each coupled test keeps only what the unit tests cannot see. About four e2e tests are dropped because unit tests already prove them, about four are trimmed, and about 25 move to fixtures.
- **About and Home pages.** The "links to the repository" tests are dropped, since the pages' wording is the owner's. The About mark tests move to a page the test serves, since they check tinted images. The "Vanilla pages" tests, which open the shipped pages, are tagged as instance-content tests.
- **Rename.** The `@sample` tag becomes `@instance-content`, the `samples` run becomes `instance-content`, and `npm run test:e2e:samples` becomes `npm run test:e2e:instance-content`. The unit tests of instance content (`sample_mod.test.ts`, `instance_catalog.test.ts`) run in the matching unit run, outside `npm run test`.
- **Docs.** Short, general lines:
  - `docs/code_principles.md`: content a product ships for its users to replace counts as an example;
  - `docs/code_conventions.md`: a "Tests" section on instance content, and a Tasks rule for when to run the instance-content tests;
  - `docs/releasing.md`: an updated, plain run table.
- **Specs.** The scenarios of the capabilities below stop naming the samples. Each says which property it needs, such as "a mod whose tile type no tile of the collection matches", in place of a sample's title or score. The behavior they describe does not change.
- Out of scope, for a follow-up change: rewording the scenarios of the other core specs that name the samples (`mod-engine-api`, `catalog`, `collection-loading`, `tile-loading`, `mod-stage`, `mod-loading`, `mosaic-editing`, `mosaic-loading`, `recently-used` and others), and the rest of `default-mods`.

Phone viewport and color schemes: the app's interface and the mods' layout do not change. The phone viewport and both color scheme tests stay, on fixtures instead of the samples.

Mod API version: **none**. No mod API spec changes, and the behavior a mod observes is the same.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `stage-bar`: scenarios name the properties they need instead of the Nobel mosaics, the Book List and Flashcards mods and the laureates' collection.
- `combination-pickers`: scenarios name the properties they need instead of the sample mods, collections and mosaics, and their scores.
- `app-sidebar`: the compact viewport scenarios no longer run the Nobel map mosaic.
- `user-catalog`: scenarios no longer name the sample mosaics and mods.
- `app-settings`: the default mosaics scenarios no longer list the sample mosaics.
- `default-mods`: the explorers', viewers' and user mosaics' scenarios no longer name the samples. The vanilla explorer scenarios check what the vanilla catalog lists, not the samples' wording.

Scenario names stay the same, because a modified requirement keeps its scenarios' names. Some still mention a sample, such as "Laureates on the map", while their steps no longer do.

## Impact

- e2e:
  - new fixtures in `e2e/test_mods/`, and neutral pages in `e2e/test_pages/`;
  - a shared fixture for the guard, `e2e/instance_content_guard.ts`, with its own tests, imported by every spec file;
  - `.oxlintrc.json`, so a spec file cannot skip the guard;
  - `e2e/stage_bar.spec.ts`, `e2e/default_mods.spec.ts`, `e2e/user_catalog.spec.ts`, `e2e/app_sidebar.spec.ts`, `e2e/app_settings.spec.ts`, `e2e/mod_tests.spec.ts` and `e2e/app_pages.spec.ts`;
  - the `@sample` tests in the `sample_*.spec.ts` files and `e2e/default_mods.spec.ts`, which are retagged.
- Unit tests: `src/test/sample_files.ts`, `src/lib/mod/sample_mod.test.ts`, `src/main/instance_catalog.test.ts`, and the Vitest configuration.
- Build and runs: `vite.config.ts` (its e2e modes), `playwright.config.ts`, `e2e/app_servers.ts`, `package.json` and `src/test/registries/test_instance_catalog.ts`.
- Docs: `docs/code_principles.md`, `docs/code_conventions.md` and `docs/releasing.md`.
- The specs listed above, through their deltas.
- No change to the app, its mods, the samples, the pages or the mod API. A patch changeset says that the tests no longer depend on instance content.
