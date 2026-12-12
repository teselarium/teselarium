# Tasks

## 1. Entries with a kind

- [ ] 1.1 Add `kind` to `UserCatalogEntry` in `src/lib/user_catalog/user_catalog_entries.ts`, with `buildUserCollectionEntries` and `buildUserTileEntries` beside `buildUserMosaicEntries`, and verify with unit tests that each kind keeps its entries in order of addition
- [ ] 1.2 Move the browser database to version 3 in `src/lib/core/storage/browser_database.ts`, upgrading each entry to `kind: "mosaic"`, and verify with the memory and IndexedDB upgrade tests that version 1 and version 2 databases open with every entry a mosaic
- [ ] 1.3 Add "entry", "entry kind", "loose tile" and "membership" to the glossary of `docs/teselarium_spec.md`, and verify each definition matches the specs' use
- [ ] 1.4 Update `docs/modules/lib/user_catalog/README.md` ("Entries and provenance") and `docs/modules/lib/core/storage/README.md` (version 3 and its upgrade), and verify the docs name `kind` and the upgrade

## 2. Kind detection and the reference walk

- [ ] 2.1 Add the kind classifier (top-level `mosaic`, `collection`, `mod` mapping, or a `.md` tile) as `src/lib/user_catalog/file_kinds.ts`, and verify with unit tests the kinds of "Kinds are read from the content", including a collection with any name and a YAML file of no kind
- [ ] 2.2 Add the reference walk (`reference_walk.ts`) from mosaics to collections and from collections to tiles over the picked files, and verify with unit tests: a collection brings its tiles, a tile shared by two collections is planned once, loose tiles are found, absolute `url` tiles are not followed, and the files in a recognized mod's folder are neither tiles nor other kinds ("Tile type file of a mod")
- [ ] 2.3 Extend `planImport` to rows per mosaic, collection, loose tile and mod, with collection rows carrying their tile rows and summary, and the statuses `not-collection`, `not-tile` and `not-importable`, and verify with unit tests each scenario of "Import review", "A collection brings its tiles", "Tiles of several collections", "Loose tiles" and "Mods are recognized"
- [ ] 2.4 Extend the warnings of "References that will not open" to a collection's relative tile paths, and verify with a unit test the "Collection with a missing tile" scenario
- [ ] 2.5 Extend `applyReview` so a checked collection applies its new and changed tiles, and conflicts of its tiles follow their choices, and verify with unit tests that the database changes hold the collection, its tiles and one version each
- [ ] 2.6 Make `planUpdate` load a picked file as the entry's kind, and verify with unit tests the "Update a collection's file" scenario and a file that became another kind
- [ ] 2.7 Document the classifier, the walk and the new review rows in `docs/modules/lib/user_catalog/README.md` ("The review"), and verify the status table lists every status

## 3. Removal and export of each kind

- [ ] 3.1 Add `membership.ts` (which collections list a tile, from collection indexes), and plan the removal of a collection (entry and file only) and of a tile, and verify with unit tests that a removed collection keeps its tiles
- [ ] 3.2 Add the collection archive in `entry_archives.ts`, reusing the zip writer of `folder_archive.ts`, and verify with unit tests the "Collection with stored and remote tiles" scenario and the `.zip`'s name for a folder and a single file
- [ ] 3.3 Document removal and the collection export in `docs/modules/lib/user_catalog/README.md`, and verify the README's example still compiles in its test

## 4. Catalog and engine API

- [ ] 4.1 Add `tiles` and the user collections to the catalog in `src/lib/core/engine/catalog.ts`, with `provenance` on collection and tile entries, and verify with `catalog.test.ts` each scenario of the `catalog` delta
- [ ] 4.2 Make every `userCatalog.*` request that names an entry take `{ kind, entry }` in `user_catalog_methods.ts` (`save` as `{ kind, content, entry?, copiedFrom? }`), resolving `entry` by its kind and refusing kinds a method does not take, and verify with `user_catalog_methods.test.ts` the scenarios of "User catalog request params", "Save request" and "History and folder export requests"
- [ ] 4.3 Extend the test API's scripted catalog with `tiles` and a `provenance` on any entry, and verify with its unit tests the scenarios of the `mod-tests` delta
- [ ] 4.4 Update `default_mods/mod_api.d.ts` (catalog `tiles`, every entry's `provenance`, the `{ kind, entry }` params), set `MOD_API_VERSION` to `0.4.0`, add the `0.4.0` entry to `mod_api_surface.test.ts` and a version note to the engine README that says what breaks, and verify `npm run build` passes `mod_api_types.test.ts` and the surface guard
- [ ] 4.5 Move every shipped, sample and test mod's `api` range, and `TEST_MOD_API_RANGE` in `src/test/fixture_mods.ts` and `e2e/mod_routes.ts`, to `^0.4.0`, and verify `npm run test` and `npm run test:e2e` report no API range question
- [ ] 4.6 Make the mosaic explorer and the mosaic viewer send `{ kind: "mosaic", entry }` in their `userCatalog.*` requests, and verify their cases pass, "Remove in a viewer case" included
- [ ] 4.7 Document `catalog.list`'s `tiles` and the new params in `docs/modules/lib/core/engine/README.md` and `docs/mod_plugin_spec.md`, and verify each documented param matches `mod_api.d.ts`

## 5. App dialogs and Settings

- [ ] 5.1 Retitle the import dialog "Import", read `.md` files, and render the new rows, kinds, statuses, collection summaries and nested tile conflicts in `src/main/user_catalog/ImportDialog.tsx` and `ReviewList.tsx`, and verify with `ImportDialog.test.tsx` a folder with a mosaic, a collection with tiles, a loose tile and a mod
- [ ] 5.2 Give the new statuses their badge variants in `review_statuses.ts` ("Not a collection" and "Not a tile" destructive, "Not importable yet" outline), and verify with the theme's contrast test in light and dark
- [ ] 5.3 Retitle the add dialog "Add by URL" and add a remote entry of the detected kind in `AddMosaicDialog.tsx`, refusing mod files, and verify with unit tests the scenarios of "Add by URL" and "Mods cannot be added by URL yet"
- [ ] 5.4 Make the remove dialog name a tile's collections, and the export dialog export tiles and collections, and verify with `CatalogEntryDialogs.test.tsx` the "Tile of a collection" and "Tile exported" scenarios
- [ ] 5.5 Count each kind in Settings' Catalog group and make "Remove all" remove every kind, and verify with unit tests the scenarios of "Your catalog in Settings" and "Remove all"
- [ ] 5.6 Add e2e tests of the import dialog with every kind on a 360×740 viewport, checking that it does not scroll sideways and that its targets are at least 32px, and verify they pass in `npm run test:e2e`
- [ ] 5.7 Update the user catalog section of `docs/modules/main/README.md`, and verify it names the new dialog titles

## 6. Collection explorer and viewer

- [ ] 6.1 Move the mosaic explorer's toolbar into a shared part of `default_mods/ui/` and use it in both explorers, and verify the mosaic explorer's cases still pass and `ui/*.test.ts` covers the part
- [ ] 6.2 Move the mosaic viewer's provenance section into a shared user entry section in `default_mods/ui/`, taking the entry's kind and its buttons, and verify the mosaic viewer's cases still pass and `ui/*.test.ts` covers the part
- [ ] 6.3 Add "Import…", "Add by URL…", the place badges and `Added by you` to `default_mods/collection_explorer/`, with cases for each, and verify the cases pass in "Default mods ship their tests"
- [ ] 6.4 Add the user collection buttons and provenance to `default_mods/collection_viewer/` with the shared user entry section, reading the target's entry from `catalog.list`, with cases for a stored, a remote and an instance collection, and verify the cases pass
- [ ] 6.5 Add e2e tests in `e2e/default_mods.spec.ts`: importing a collection from the collection explorer lists it without a reload; the badges and buttons on a 360×740 viewport; the badges' contrast in light and dark; removing it from the viewer keeps its tiles. Verify they pass
- [ ] 6.6 Update `docs/modules/tiles/explorer/README.md`, `docs/modules/mosaics/viewer/README.md` and `default_mods/README.md` (shared parts table), and verify they describe the new buttons and parts

## 7. Release and verification

- [ ] 7.1 Add `.changeset/unified-import.md` with a minor bump (the mod API takes a minor bump to `0.4.0`) and a one-line summary: "Import and add tile collections and tiles, with the mosaics that use them, in one import"
- [ ] 7.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify each passes
