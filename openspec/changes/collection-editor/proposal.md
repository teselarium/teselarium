# Proposal

## Why

After `unified-import` and `tile-explorer`, users can bring tiles in and find them, but a collection can only be changed by editing its file outside the app and importing it again. Users cannot gather tiles they found into a new collection, or add, remove and reorder the tiles of their own collections. Mosaics already have this, with drafts, a form, a YAML tab, a save confirmation and a history. Collections should work the same way.

This is the last of five changes (`unified-import`, `stored-media`, `stored-mods`, `tile-explorer`, `collection-editor`), and needs `unified-import` and `tile-explorer`.

## What Changes

- Collection drafts work as mosaic drafts do: a draft is the collection file's text with the address it will be saved at. It is validated without requesting tiles, edited through a form that keeps the YAML's comments and order, and saved through a confirmation that lists what changes.
- A new tile entry is written as a relative `path` when the tile is stored at the collection's root, under its folder, and as an absolute `url` otherwise, so a collection can list tiles from anywhere, stored or remote. Tiles are never copied.
- Copies of a collection rewrite its relative tile paths as the absolute addresses they resolve to.
- The collection viewer gets "Edit" for a stored collection and "Edit a copy" for any other. Edit mode has a Form tab (title, description, the collection's tiles as the tile explorer's table, with "Move up", "Move down" and "Remove" icon buttons, and "Add tiles…") and a source tab labeled "YAML". "Add tiles…" opens the tile explorer's search, filters and table in the viewer, with checkboxes to pick tiles.
- The tile explorer's table gets a selection column, so the user can select tiles and choose "New collection…", which asks for a title, or "Add to collection…", which offers the user's stored collections. Both go through the save confirmation.
- Collections keep their versions, and the history dialog shows and restores them, as for mosaics.
- Drafts start with one request per kind, named after the user's choice: `collections.draft` and `mosaics.draft` with `mode` `edit` (a stored entry's text), `copy` (a copy's text, its references made absolute) or `new` (the kind's first text). Each answers the draft's text with the `entry` and `copiedFrom` its save takes, so mods no longer make copies or write first texts themselves; the mosaic viewer moves to `mosaics.draft`.
- `collections.inspect` answers the collection file's text as `content`, as `mosaics.inspect` does. New engine methods `collections.validate` and `collections.edit`. `userCatalog.save` and `userCatalog.history` take the kind `collection`.

Mod API: a patch bump, the next after `tile-explorer` (`0.4.4` in the roadmap's order). Four new methods (`collections.draft`, `collections.validate`, `collections.edit`, `mosaics.draft`), `content` in `collections.inspect`'s answer, and the kind `collection` of two requests are additions: every request a mod could send before still answers as before. The test API's answer to `userCatalog.save` becomes "an address or `null`", which accepts every answer it accepted before.

Phones and color schemes: on a 360×740 viewport, edit mode is one column, as the mosaic viewer's is. The tiles' table stacks each row as a full-width block, as the tile explorer's does, with its icon buttons at least 32px square, and the picker stacks the same way. In the tile explorer, each stacked row shows its checkbox first, and the action bar stays at the bottom of the frame, like the save bar in edit mode. A selected row is marked by its checkbox and a background from the theme's tokens, and the icon buttons keep their focus ring, in light and dark. The save confirmation's added and removed tiles use the theme's badges, whose contrast is checked in light and dark.

## Capabilities

### New Capabilities

- `collection-editing`: drafts of collection files, their validation, the form's edits, tile references, the save confirmation, saving stored and new collections, copies and history.

### Modified Capabilities

- `mod-engine-api`: `content` in `collections.inspect`; `collections.draft`, `collections.validate` and `collections.edit`; `mosaics.draft`; `userCatalog.save` and `userCatalog.history` take the kind `collection`.
- `mod-tests`: the scripted answer to `userCatalog.save` is an address or `null`.
- `mod-api-version`: the version's next patch.
- `default-mods`: the collection viewer's edit mode; the tile explorer's selection, "New collection…" and "Add to collection…"; the mosaic viewer starts its drafts with `mosaics.draft`.

## Impact

- `src/lib/files/`: the YAML document core moved from `src/lib/mosaic/`, editing a document rather than a file, so a later tile editor can edit a tile's front matter alone.
- `src/lib/tile/`: collection draft validation and comment-keeping edits, as `src/lib/mosaic/` has for mosaics.
- `src/lib/user_catalog/`: saves, versions and history for collections; the save file name.
- `src/lib/core/engine/`: `collections.draft`, `collections.validate`, `collections.edit`, `mosaics.draft`, and the `collection` param of `userCatalog.save` and `userCatalog.history`.
- `src/main/user_catalog/`: the save confirmation and history dialog for collections.
- `default_mods/collection_viewer/`, `default_mods/tile_explorer/`, `default_mods/mosaic_viewer/` (its drafts start with `mosaics.draft`), `default_mods/ui/` (the tile table moved from the tile explorer, with its selection and actions columns; icon buttons by icon name; the edit parts the mosaic viewer and collection viewer share), `default_mods/mod_api.d.ts`.
- Docs: the glossary of `docs/teselarium_spec.md` (collection draft), tile and user catalog module READMEs, the engine README, `docs/mod_plugin_spec.md`, the collection viewer's and tile explorer's docs.
