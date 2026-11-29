# Tasks

## 1. Test-owned fixtures

- [x] 1.1 Add the Notes and Pins mods to `e2e/test_mods/` (design D6). Notes: type `note`, which needs `title` and `text`. Pins: type `pin`, which needs `place`. Each has a `mod_conf.yaml`, a type file and an entrypoint like the tiles mod's. Give one tile of Three items a `text` field. Verify that `npx playwright test e2e/mod_check.spec.ts` still passes, and that a check of each new mod in the mod viewer, with `serveAppOriginMod`, reports no error.
- [x] 1.2 Add the Pinned items mosaic (Pins + Three items, alias `place <- title`, two `show` lines), and the long-titled mod, collection and mosaic under `e2e/test_mods/long_titles/` (design D6). Add their reference and title constants to `e2e/test_mods.ts`, each with a comment saying what the fixture is for. Verify that each mosaic opens from its run link with no error message, and that Pinned items scores `3/3` in the mosaic list.
- [x] 1.3 List the three mods, the Three items and Labelled tiles collections, and the Labelled items, Pinned items and long-titled mosaics in `src/test/registries/test_instance_catalog.ts`, and update its comment. Verify that `npx playwright test e2e/default_mods.spec.ts e2e/stage_bar.spec.ts` gives the same results as before this task, with a test that counted the test catalog's entries updated to the new count.

## 2. Builds, runs and the rename

- [x] 2.1 In `vite.config.ts`, make the test catalog alias the base of every e2e mode, add the mode `e2e` for the default build, and remove the mode `e2e-test-catalog` (design D3). In `e2e/app_servers.ts`, add `VANILLA_PREVIEW_URL` on port 4176 and remove `TEST_CATALOG_PREVIEW_URL`. Replace each use of `TEST_CATALOG_PREVIEW_URL` in `e2e/` with the default base URL. Verify that `npx vite build --mode e2e` builds, and that `rg TEST_CATALOG_PREVIEW_URL` finds nothing.
- [x] 2.2 Rename the tag `@sample` to `@instance-content` in `e2e/sample_*.spec.ts` and `e2e/default_mods.spec.ts`, and its comments. Verify that `rg "@sample\b" e2e playwright.config.ts` finds nothing, and that `npx playwright test --list --grep @instance-content` lists the 54 tests that `--grep @sample` listed before.
- [x] 2.3 In `playwright.config.ts`, rename the run `samples` to `instance-content`. Add one `instance-content` project per engine with `baseURL: VANILLA_PREVIEW_URL` and `grep: /@instance-content/`, excluded from the other projects. Start the e2e build in every run, and the vanilla build only in the `instance-content` and `full` runs (design D3). Update the config's comments. In `package.json`, rename `test:e2e:samples` to `test:e2e:instance-content`, with `E2E_RUN=instance-content`. Verify:
  - `npx playwright test --list` lists no `@instance-content` test;
  - `E2E_RUN=instance-content npx playwright test --list` lists only them, in the three `instance-content` projects;
  - `E2E_RUN=full npx playwright test --list` lists both kinds.
- [x] 2.4 Update the "Vanilla explorer lists the Nobel laureates", "Vanilla explorer lists the sample mosaics" and "Vanilla default mosaics" tests in `e2e/default_mods.spec.ts` to check what the vanilla catalog lists, read from the catalog as `e2e/vanilla_mosaics.ts` does, and not the samples' titles or descriptions (`default-mods` delta). Verify with `npm run test:e2e:instance-content`.

## 3. Stage bar tests

- [x] 3.1 In "Combination lists" of `e2e/stage_bar.spec.ts`, drop "Country Map's page: its mosaic with aliases, then Without a mosaic", "Search through mosaics: laureates on" and "Hovering the mod capsule requests the tile type files" (design D7). Before dropping "Without a mosaic: Country Map with the laureates, and no mosaic", check that a unit test asserts the run link has no `mosaic`, and add the assertion to `src/main/stage/CombinationLists.test.tsx` if none does. Verify with `npx vitest run src/main/stage` and `npx playwright test e2e/stage_bar.spec.ts --list`.
- [x] 3.2 Move the kept "Combination lists" tests to the fixtures (Pinned items for the aliases, Notes + Three items for the unsaved and tried combinations). Trim "Default order and columns" to the pixel alignment of the columns, and "Sort by Name" to "kept for the next sandbox, reset by a reload". Remove the samples' link and title constants they used. Verify with `npx playwright test e2e/stage_bar.spec.ts -g "Combination lists"`, in the light and the dark color scheme as the tests already do.
- [x] 3.3 Move "Open the mosaic in its viewer" to Labelled items, trimmed to "the viewer opens on that mosaic". Move "The title is readable on a phone", "Capsules never break", "Folds when the capsules do not fit" and "Edit button on a phone" to the long-titled mosaic, reading the widths they need from the bar instead of fixed numbers such as 594px (design D6). Move "Edit the combination", trimmed, to Notes + Three items, and "Items line up on a phone" to `openProbe`. Verify with `npx playwright test e2e/stage_bar.spec.ts`, including its 360×740 and 320×640 viewport tests, and that `rg -i "samples/|nobel|laureate" e2e/stage_bar.spec.ts` finds nothing.

## 4. Default mod tests

- [x] 4.1 Move the `e2e/default_mods.spec.ts` tests that serve a file at a vanilla catalog address to the test catalog's entries: "Select a collection", "Collection explorer shows a failure as an alert", "Viewer switched off", "Open a tile from the list", "Another collection chosen in the stage bar", "Mosaic that cannot be inspected" and "Mosaic viewer switched off". Remove `LAUREATES_COLLECTION_GLOB`, `LAUREATES_BOOKS_COLLECTION_GLOB`, `BOOKS_MOSAIC_REFERENCE` and `MAP_MOSAIC_REFERENCE`. Verify with `npx playwright test e2e/default_mods.spec.ts -g "explorer|viewer"`. The `@instance-content` mosaic viewer tests that used the last two read the vanilla catalog instead (decided while applying).
- [x] 4.2 Point `writeBookListMosaic` and `buildStoredBookListSeed` at the tiles mod, with neutral names. Move "Edit a copy of a sample", "Download a sample from the explorer", "Download from the viewer" and "Card buttons on a phone" to a mosaic of the test catalog. Verify with `npx playwright test e2e/default_mods.spec.ts`, including the 360×740 viewport and both color scheme tests, and that `rg "samples/" e2e/default_mods.spec.ts` finds only `@instance-content` tests and "Cases without the samples".

## 5. Sidebar, user catalog and settings tests

- [x] 5.1 Move the four "Compact viewports" tests of `e2e/app_sidebar.spec.ts` (`openNobelMap`) to a mosaic of the test catalog whose capsules fit beside the icon rail on an 860px window (`app-sidebar` delta). Verify with `npx playwright test e2e/app_sidebar.spec.ts`.
- [x] 5.2 Move "Listed in the stage bar" of `e2e/user_catalog.spec.ts` to a stored mosaic of Tiles with Three items, checking its score once the stored file is read. Replace the `copiedFrom` sample address with a neutral one. Point `buildSettingsSeed` of `e2e/app_settings.spec.ts` at the tiles mod. Verify with `npx playwright test e2e/user_catalog.spec.ts e2e/app_settings.spec.ts`.
- [x] 5.3 In `e2e/mod_tests.spec.ts`, make the "lists the live catalog" case expect the test catalog's first mod. Verify with `npx playwright test e2e/mod_tests.spec.ts`.

## 6. About and Home page tests

- [x] 6.1 In `e2e/app_pages.spec.ts`, drop "Home link opens the repository" and "About link opens the repository". Move the three About mark tests (light, dark and the 360×740 viewport) to a page the test serves with `servePage`, with a tinted image inside a link. Verify with `npx playwright test e2e/app_pages.spec.ts`, and that `rg 'goto\("/#/about"\)' e2e/app_pages.spec.ts` finds only the `@instance-content` "Vanilla pages" test.
- [x] 6.2 Tag the "Vanilla pages" tests `@instance-content`, since they open the shipped pages. Verify that `E2E_RUN=instance-content npx playwright test e2e/app_pages.spec.ts` runs them and passes.

## 7. Unit tests of instance content

- [x] 7.1 Add the `instance-content` Vitest project in `vite.config.ts`: it includes `src/**/*.instance_content.test.{ts,tsx}` and sets `UNIT_RUN=instance-content` in its `test.env`. Exclude that pattern from the `build`, `lib` and `main` projects. Rename `src/lib/mod/sample_mod.test.ts` to `sample_mod.instance_content.test.ts`, and `src/main/instance_catalog.test.ts` to `instance_catalog.instance_content.test.ts`. Make `npm run test` run the default projects, add `test:instance-content`, and add it to `release:check`. Verify that `npm run test` no longer runs those two files and passes, and that `npm run test:instance-content` runs only them and passes.
- [x] 7.2 Replace the sample addresses in `collection_loader.test.ts`, `collection_index.test.ts`, `user_catalog_methods.test.ts` and `catalog.test.ts` with neutral ones, since they are strings that no file backs. Verify with `npx vitest run src/lib`.

## 8. Guards

- [x] 8.1 Add neutral Home, Guides and About index pages in `e2e/test_pages/`, each with a level 1 heading. Add `e2e/instance_content_guard.ts` (design D2). It exports `test` and `expect`, with an automatic fixture that, through `context.route` on the app's origins:
  - answers `/samples/` with HTTP 404, records each request, and fails the test after it, naming each address and `docs/code_conventions.md`, "Tests";
  - answers `/pages/` with the page of `e2e/test_pages/` for that path, or HTTP 404.

  Tests tagged `@instance-content` skip it. Add `e2e/instance_content_guard.spec.ts`:
  - a test that loads a `/samples/` file is marked `test.fail()`, so it passes only when the guard fails it;
  - a test that serves the same address with `page.route` passes;
  - opening `/` shows the test-owned Home page's heading;
  - a test that calls `servePage` sees its own page;
  - an `@instance-content` test sees the shipped files.

  Verify with `npx playwright test e2e/instance_content_guard.spec.ts` and `E2E_RUN=instance-content npx playwright test e2e/instance_content_guard.spec.ts`.
- [x] 8.2 Import `test` from `./instance_content_guard.ts` in every `e2e/*.spec.ts`. Extend the `e2e/**` `no-restricted-imports` rule of `.oxlintrc.json` to refuse the `test` import from `@playwright/test`, except in the guard module, with a message that names it. Verify:
  - `npm run lint` passes;
  - a scratch spec importing `test` from `@playwright/test` fails the lint (then delete it);
  - `npm run test:e2e` passes with the guard on.
- [x] 8.3 Make `fetchAppFile` in `src/test/sample_files.ts` throw for a pathname under `/samples/` or `/pages/` unless `UNIT_RUN` is `instance-content`, with an error that names the address and `docs/code_conventions.md`, "Tests" (design D4). Add unit tests for both cases next to the helper's other tests. Verify that `npm run test` and `npm run test:instance-content` pass.

## 9. Docs

- [x] 9.1 Add to "Tests" in `docs/code_principles.md`, in short general sentences: "Content a product ships for its users to replace, such as samples, pages or default data, counts as an example." Verify that the list keeps its style and that no project path is named.
- [x] 9.2 Add a "Tests" section to `docs/code_conventions.md`, in short general sentences:
  - instance content is what an instance owner may replace: pages, samples and catalog entries;
  - the default test runs never read instance content, and their tests serve their own files, which the guards enforce;
  - a test of instance content checks its structure, not its wording, is tagged `@instance-content` or named `*.instance_content.test.ts`, and runs only when that content changes.

  In "OpenSpec changes > Tasks", replace the `test:e2e:samples` clause of the verification rule: a change that touches instance content or the mod API specs also runs `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that `rg "test:e2e:samples|@sample\b" docs` finds nothing.
- [x] 9.3 Update the runs in `docs/releasing.md` in plain words: the run table with the `instance-content` run, the `@storage` and `@mobile` tags next to `@frames`, the unit instance-content tests in the release checks, and one sentence on why the mod API specs also run the instance-content tests. Verify that each command in the table exists in `package.json`.

## 10. Changeset and verification

- [x] 10.1 Add `.changeset/isolate-tests-from-instance-content.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "The tests no longer depend on the shipped samples, pages and catalog." Verify with `npx changeset status`.
- [x] 10.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change touches the samples' tests, also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass.

## Workflow follow-up

- Archive the change once it is reviewed.
- Propose the follow-up change that rewords the remaining core specs' scenarios that name the samples (proposal, "Out of scope"), using the fixture vocabulary of design D6.
