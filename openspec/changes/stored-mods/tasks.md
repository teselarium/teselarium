# Tasks

## 1. The mod kind and its files

- [ ] 1.1 Add the kind `mod` to the user catalog entries and catalog builders in `src/lib/user_catalog/`, and verify with unit tests that a user catalog keeps mod entries in order of addition
- [ ] 1.2 Add `src/lib/user_catalog/mod_files.ts`, called by the reference walk for a mod's entrypoint, test file, type file, local library files, default mosaic and folder assets, and a mosaic's relative `mod`, and verify with unit tests the scenarios of "A mod brings its files" and "Import dialog", and of "Kinds of mod assets" in `browser-media`
- [ ] 1.3 Replace the "Not importable yet" status with mod rows ("New", "Changed", "Not a mod" with the mod loader's message), and verify with unit tests the "Invalid mod" scenario
- [ ] 1.4 Plan the update of a mod from its folder, its archive and its removal with its files, and verify with unit tests "Update a mod from its folder", "Mod exported" and "Stored mod removed"
- [ ] 1.5 Add "mod asset" to the glossary of `docs/teselarium_spec.md`, and verify it matches `browser-media`'s "Kinds of mod assets"
- [ ] 1.6 Document the mod kind, its files and its archive in `docs/modules/lib/user_catalog/README.md`, and verify the status table has no "Not importable yet"

## 2. Catalog, engine API and permissions

- [ ] 2.1 Add the user mods to the catalog's mods, with `provenance`, and their default mosaics, in `src/lib/core/engine/catalog.ts`, and verify with `catalog.test.ts` the scenarios of the `catalog` delta
- [ ] 2.2 Accept the kind `mod` in `userCatalog.update`, `export`, `remove` and `add`, resolved as a mod reference, and verify with `user_catalog_methods.test.ts` the scenarios of "User catalog request params"
- [ ] 2.3 Forget a removed mod's remembered site decisions through `src/lib/core/permissions/`, and verify with a unit test "Re-added mod asks again"
- [ ] 2.4 Verify with e2e tests that a stored mod is asked for its declared permissions, as in "Stored mods are mods from another site"

## 3. Assets of stored mods

- [ ] 3.1 Deliver a stored mod's assets with the mount message, reusing the media delivery of `stored-media`, and verify with `sandbox_channel.test.ts` that their buffers are transferred
- [ ] 3.2 Add `engine.assetUrl` to `sandbox_loader.js`, backed by a pure function from the delivered assets and the mod's source, and verify with unit tests "Mod from a site" and "Missing asset"; then verify with e2e tests "Stored icon" and "Asset resolved against the source", which need a real frame
- [ ] 3.3 Add `assetUrl` to the engine object of `default_mods/mod_api.d.ts`, set `MOD_API_VERSION` to the next free patch (`0.4.2` in the roadmap's order), add its surface guard entry and version note, and verify `npm run build` passes the type test and the guard
- [ ] 3.4 Document `engine.assetUrl` as the way to load assets in `docs/mod_plugin_spec.md` ("Assets next to the mod") and the sandbox README, and verify the guide's snippet runs in a test mod's case

## 4. App dialogs and Settings

- [ ] 4.1 Show mod rows with their file counts and warnings in `src/main/user_catalog/ReviewList.tsx`, add "Choose folder…" to the update dialog for a mod, and verify with `ImportDialog.test.tsx` a folder with a mod and its mosaic
- [ ] 4.2 Add mods by URL in the add dialog, and verify with a unit test "Mod added"
- [ ] 4.3 Count mods in Settings' Catalog group, and verify with unit tests the scenarios of "Your catalog in Settings"

## 5. Mod explorer and viewer

- [ ] 5.1 Add the shared toolbar, place badges and `Added by you` to `default_mods/mod_explorer/`, with cases for each, and verify the cases pass in "Default mods ship their tests"
- [ ] 5.2 Add "Update from folder…", "Export", "Remove" and provenance to `default_mods/mod_viewer/` with the shared user entry section, with cases for a stored, a remote and an instance mod, and verify the cases pass
- [ ] 5.3 Add e2e tests in `e2e/default_mods.spec.ts`: importing a folder with a mod and its mosaic lists both, and the mosaic opens; the mod explorer's toolbar and badges on a 360×740 viewport; the badges' contrast in light and dark; the viewer's buttons on a phone. Verify they pass
- [ ] 5.4 Update `docs/modules/mods/explorer/README.md` and `docs/modules/mods/viewer/README.md`, and verify they describe the new buttons

## 6. Release and verification

- [ ] 6.1 Add `.changeset/stored-mods.md` with a patch bump (the mod API takes a patch bump) and a one-line summary: "Import mods from your computer or add them by URL, with the mosaics that use them"
- [ ] 6.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify each passes
