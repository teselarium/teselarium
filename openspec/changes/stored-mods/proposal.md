# Proposal

## Why

After `unified-import` and `stored-media`, the import recognizes mod files but cannot import them, so a user who writes or downloads a mod must host it on a site before the app can list it. A folder that holds a mod with its mosaic and collection should come in whole, like a folder with only a mosaic and a collection.

This is the third of five changes (`unified-import`, `stored-media`, `stored-mods`, `tile-explorer`, `collection-editor`), and needs the first two.

## What Changes

- The user catalog holds a fourth kind of entry, `mod`. The import imports mod files instead of listing them as "Not importable yet".
- A mod brings its files: its entrypoint, its test file, its tile type file, its library files without `npm`, and its default mosaic. It also brings the files in its folder that a mod may load as assets: images, media, fonts and stylesheets. A mosaic's relative `mod` that names a picked mod joins that mod, at the same root.
- A stored mod runs as a mod from another site does: it gets only the permissions the user allows (see `site-consent`), and the app delivers its code, as it does for every mod.
- A stored mod's assets reach its frame as `blob:` URLs of the frame, as stored media do. A new mount context key, `context.mod.assets`, maps each asset's path inside the mod's folder to its URL, because a mod builds asset URLs from `context.mod.source` at run time, after the app could replace them.
- "Add by URL…" adds remote mods. `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` take `mod`. Exporting a stored mod downloads a `.zip` of its folder's stored files. Removing a mod removes its stored files and forgets the site decisions remembered for it.
- The catalog's `mods` end with the user's mods. The mod explorer gets "Import…", "Add by URL…", the place badges and "Added by you". The mod viewer updates, exports and removes user mods.
- Settings counts the user's mods.

Mod API: a patch bump, the next after `stored-media` (`0.3.3` in the roadmap's order). `context.mod.assets`, mod entries' `provenance`, and the `mod` param of the `userCatalog.*` requests are additions. A mod that loads assets from `context.mod.source` keeps working wherever it is served from; only a stored copy of it needs `context.mod.assets`.

Phones and color schemes: the mod explorer's toolbar and badges are the shared parts the collection and mosaic explorers use, with their phone layout and contrast in light and dark. The mod viewer's buttons follow the collection viewer's phone rules.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `user-catalog`: the kind `mod`; the import dialog keeps the files a mod brings; a mod brings its files, and the other files of its folder are not imported; add, update, export and remove for mods; removal forgets the mod's site decisions.
- `catalog`: the user's mods join the catalog's mods.
- `mod-engine-api`: mod entries' `provenance`; the `mod` param of the `userCatalog.*` requests.
- `browser-media`: the kinds of a mod's assets: fonts and stylesheets, besides stored media.
- `mod-sandbox`: stored mods follow the rules of mods from other sites; their assets reach the frame as `blob:` URLs and `context.mod.assets`.
- `mod-tests`: the scripted catalog takes mods' `provenance`.
- `mod-api-version`: the version's next patch.
- `default-mods`: the mod explorer imports, adds and marks user mods; the mod viewer updates, exports and removes them.
- `app-settings`: the Catalog group counts the user's mods.

## Impact

- `src/lib/user_catalog/`: the mod kind in the classifier, the reference walk and the review; mod archives; removal of a mod's files.
- `src/lib/core/engine/` and `src/lib/core/sandbox/`: catalog mods, request params, the asset delivery and `context.mod.assets`.
- `src/lib/core/permissions/`: forgetting a removed mod's decisions.
- `src/main/user_catalog/`: the review's mod rows, Settings' counts.
- `default_mods/mod_api.d.ts`, `default_mods/mod_explorer/`, `default_mods/mod_viewer/`.
- Docs: user catalog, engine and sandbox READMEs, `docs/mod_plugin_spec.md` (assets of a stored mod), the mod explorer's and viewer's docs.
