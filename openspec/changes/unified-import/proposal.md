# Proposal

## Why

Only mosaics can be imported or added by URL today, so the user's own tile collections and tiles cannot enter the app. A stored mosaic whose relative `collection` points next to it never opens, because the import ignores every file but the mosaic, and the review can only warn about it. Tiles are not first-class items either: they exist only as files a collection lists.

This change makes the user catalog hold every kind of content a user brings, and makes one import store what belongs together. It is the first of five changes:

1. `unified-import` (this change)
2. `stored-media`: binary files and media of stored tiles
3. `stored-mods`: importing mods
4. `tile-explorer`: exploring, searching and filtering tiles
5. `collection-editor`: making and editing collections

## What Changes

- The user catalog holds entries of three kinds: mosaics, collections and tiles. Each entry is stored in this browser or remote, as mosaics are today.
- The import dialog, titled "Import", reads `.yaml`, `.yml` and `.md` files, and detects each file's kind by its content: a `mosaic` mapping, a `collection` mapping, a `mod` mapping, or a tile.
- The import follows references inside the picked files: a mosaic's relative `collection`, and a collection's tiles. Everything a picked mosaic or collection needs, and the picked files hold, is imported with it, at the same root, so relative references keep resolving.
- Tiles are entries of their own. Which collections list a tile is read from the collection files, never stored. A tile can be in no collection, one or several. Tiles no collection lists are imported as tiles of no collection.
- The review lists one row per mosaic and per collection, and one per tile that no collection lists. A collection's row summarizes its tiles' statuses.
- Mod files are recognized, and listed as mods that cannot be imported yet.
- "Add by URL…" adds a remote mosaic, collection or tile, whose kind is read from the file.
- **BREAKING** (mod API): the `userCatalog.*` requests that name an entry take `{ kind, entry }` in place of `{ mosaic }`: `update`, `export`, `remove`, `history`, `add` (both optional) and `save` (`{ kind, content, entry?, copiedFrom? }`). One shape serves every kind, now and later, instead of one param per kind. Removing a collection keeps its tiles. Removing a tile that collections list warns that they will report it missing. Exporting a stored collection downloads a `.zip` of its file and the tiles stored at its root.
- The catalog gets a `tiles` list, holding the user's tiles, and its `collections` end with the user's collections. Every mod, collection and tile entry gets a `provenance`, `null` unless the user listed it, so all entries have one shape.
- The collection explorer gets "Import…" and "Add by URL…", the "Browser" and "Remote" badges, and the "Added by you" mark. The collection viewer exports and removes user collections.
- Settings counts the user's entries of each kind.

Mod API: a minor bump, `0.3.0` → `0.4.0`, because the `userCatalog.*` params change shape and mods that send `{ mosaic }` break. No mod exists outside this repository, so the shipped, sample and test mods move to `^0.4.0` in the same change, and the default mods send the new params. The catalog's `tiles` list and the entries' `provenance` are additions. The app takes a minor bump too (see the release guide's bump rule). The later changes of the roadmap only add to the API, as patches of `0.4`.

Phones and color schemes: the import and add dialogs keep the phone rules of `user-catalog` (no sideways scroll at 360×740, a list that scrolls inside, 32px targets), now with rows that hold a tile summary. The collection explorer's toolbar and badges reuse the mosaic explorer's, and their phone layout and contrast in light and dark are tested the same way.

## Capabilities

### New Capabilities

None. The import's detection and reference rules belong to `user-catalog`, which owns the import.

### Modified Capabilities

- `user-catalog`: entries of three kinds; the import detects kinds and follows references; review rows per mosaic, collection and loose tile; add by URL, update, export and remove for every kind; mods recognized but not imported; "Remove all" for every kind.
- `catalog`: a `tiles` list; the user's collections and tiles join the catalog.
- `mod-engine-api`: `catalog.list` answers `tiles` and every entry's `provenance`; the `userCatalog.*` requests take `{ kind, entry }`, `userCatalog.save` and `userCatalog.history` included.
- `mod-api-version`: the version is `0.4.0`.
- `mod-tests`: the scripted catalog takes `tiles` and a `provenance` on any entry.
- `default-mods`: the collection explorer imports, adds and marks user collections; the collection viewer exports and removes them; the mosaic viewer's cases check the new params.
- `app-settings`: the Catalog group counts the user's mosaics, collections and tiles.
- `browser-files`: storage that cannot be used lists no stored entry of any kind.

## Impact

- `src/lib/user_catalog/`: entry kinds, kind detection, the reference walk, the review's rows and summaries, export of a collection.
- `src/lib/core/storage/`: database version 3, with the upgrade that gives existing entries the kind `mosaic`.
- `src/lib/core/engine/`: `catalog.ts`, `user_catalog_methods.ts`, the scripted catalog of the test API, `MOD_API_VERSION` and its surface guard.
- `src/main/user_catalog/`: the import, add, remove and export dialogs, and the Settings counts.
- `default_mods/mod_api.d.ts`, `default_mods/collection_explorer/`, `default_mods/collection_viewer/`, `default_mods/mosaic_explorer/` and `default_mods/mosaic_viewer/` (new params), `default_mods/ui/` (the shared toolbar and the user entry section), and the `api` ranges of every shipped, sample and test mod.
- Docs: the glossary of `docs/teselarium_spec.md`, `docs/modules/lib/user_catalog/README.md`, the engine and storage READMEs, the collection explorer's and viewer's docs, `docs/mod_plugin_spec.md`.
