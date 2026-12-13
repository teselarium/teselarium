# Design

## Context

The user catalog (`src/lib/user_catalog/`) is pure domain logic over mosaic entries: their provenance, the review that plans an import or an update, the versions, the saves and the folder archive. The app's dialogs (`src/main/user_catalog/`) apply its plans to the browser database (`src/lib/core/storage/`, IndexedDB `teselarium` version 2: `files`, `userCatalog`, `versions`). Stored files are read at `teselarium-browser:` addresses by the files module, wherever the app reads a file, so the collection and tile loaders already read stored files with no change.

The engine's `userCatalog.*` methods take `{ mosaic }`, and `catalog.ts` joins user entries into `catalog.mosaics` only. `catalog.list` already answers collection entries as `{ source, listedBy, place }`.

## Goals / Non-Goals

**Goals:**

- One user catalog and one import for mosaics, collections and tiles, so the explorers stay thin and send the same requests.
- A model that the later changes extend without reshaping it: media files (`stored-media`), mods (`stored-mods`), a tile explorer (`tile-explorer`) and collection editing (`collection-editor`).

**Non-Goals:**

- Media and other binary files: images stay ignored, as today, until `stored-media`.
- Importing mods: they are only recognized.
- History, saving and editing of collections and tiles: their versions are kept from this change on, but the dialogs that show and restore them come with `collection-editor`.
- Copying remote tiles into an exported collection.

## Decisions

### One catalog of entries with a kind

`UserCatalogEntry` gains `kind: "mosaic" | "collection" | "tile"`. The provenance, the sync state, the versions and the matching rules stay the same for every kind.

*Alternative:* a parallel user catalog per kind. Rejected: it would copy the review, the versions, the dialogs and the engine methods, and two copies drift apart. With one catalog, `stored-mods` adds the kind `mod`.

### Kind detection by content

A `.yaml` or `.yml` file's top-level mapping decides its kind: `mosaic`, `collection` or `mod`. A `.md` file is a tile. Each is then loaded with its real loader (mosaic, collection index, tile, mod file), through its `file:///` address, as the review does for mosaics today, so the review gives the loaders' messages.

*Alternative:* detect by file name (`collection.yaml`, `mod_conf.yaml`). Rejected: collection and mosaic files can have any name.

### The reference walk

The review walks references inside the picked files only:

```
 picked files --classify--> mosaics, collections, tiles, mods
 mosaic  --collection (relative)--> picked collection?  -> same root, own row
 mosaic  --mod (relative)--------> picked mod?          -> recognized, not imported
 collection --tile path (relative)--> picked tile?      -> imported with the collection
 tile not reached from any collection                   -> loose tile, own row
```

The files in a mod file's folder and below belong to that mod, so a mod's tile type file or `README.md` is never read as a loose tile. Relative references resolve against each file's path inside the picked folder, which is the path it gets at the root, so they keep resolving once stored. An absolute `url` in a collection is never followed: it is not a picked file.

### Membership is read, not stored

Which collections list a tile is read from the collection files and never stored. The collection file is the only source of truth, so an update, a save or an import of a collection cannot leave a stale membership behind. Removing a collection removes only its entry and file. Removing a tile asks the catalog's collection indexes, which are read without loading tiles, which collections list its address.

### Review rows

`ImportReview.rows` hold one row per mosaic, collection, loose tile and mod file. A collection row carries `tiles: ImportReviewRow[]`, the rows of the tiles it lists, and a summary counted from them. Checking a collection row applies its tiles with status `new` or `changed`. A tile in conflict is shown under its collection with its conflict choices, and the collection can be applied while that tile has no choice yet: the tile then changes nothing. A tile that two collections list is planned once and referenced by both rows. `ImportStatus` gains `not-collection`, `not-tile` and `not-importable`; the `invalid` status keeps "Not a mosaic".

A picked file that matches a stored entry, by folder name and path, is that entry's update and is loaded as the entry's kind, as `userCatalog.update` does, so a file that became another kind is "Not a <kind>".

### Storage

The database moves to version 3. The upgrade gives each existing entry `kind: "mosaic"`. Files and versions keep their form, so tiles and collections get versions from their import on, under the same pruning rules. Mod files are not stored. Tiles keep versions although no dialog shows a tile's history yet: they cost little, and a future tile editor finds them ready.

### API shape

Every `userCatalog.*` request that names an entry takes `{ kind, entry }`: `update`, `export`, `remove`, `history`, `save` (`{ kind, content, entry?, copiedFrom? }`) and `add` (both optional, the dialog detects the kind when `kind` is absent). The engine resolves `entry` with the rules of its kind: a collection folder means its `collection.yaml`, and a tile is resolved as a tile location. Each method says which kinds it takes: `history` and `save` take `mosaic` until `collection-editor`, and `stored-mods` adds `mod` where it applies. `catalog.list` gains `tiles`, and every mod, collection and tile entry gets `provenance`, `null` unless the user listed it.

*Alternative:* one param per kind (`{ mosaic }`, `{ collection }`, `{ tile }`), which keeps today's `{ mosaic }` working. Rejected: each method would check that exactly one of several keys is given, each new kind would add a key, and a new collection would need a `collection: null` marker in `save` to differ from a new mosaic. The project has no mod outside this repository, so a clear shape wins over compatibility, and the version says so.

*Alternative:* `{ entry }` alone. Rejected: the kind decides how a relative reference resolves, so the caller must say it.

### Mod API version

The new params break mods that send `{ mosaic }`, so the mod API takes a minor bump to `0.4.0`, as the engine README's rule asks, and the app a minor bump too. The shipped, sample and test mods move to `^0.4.0`, and `TEST_MOD_API_RANGE` with them. The other four changes only add to the API and take the next free patch when applied. Their specs assume the roadmap's order: `stored-media` `0.4.1`, `stored-mods` `0.4.2`, `tile-explorer` `0.4.3`, `collection-editor` `0.4.4`. A change applied out of this order renumbers its `mod-api-version` delta to the next free patch, and records it in the engine README's version notes.

### Collection export

`userCatalog.export` with `collection` reuses `buildFolderArchive`'s zip writer. The archive holds the collection's file and each tile it lists by a relative `path` that is stored at its root, at paths relative to the collection's folder. Tiles listed by `url`, or stored at another root, stay as written in the collection file. The `.zip`'s name is the collection's folder in its provenance path, or the file's name without its extension for a collection imported alone.

### Modules of the user catalog

`src/lib/user_catalog/` gains one module per job, each pure and tested alone: `file_kinds.ts` (a picked file's kind from its content), `reference_walk.ts` (which picked files a mosaic or a collection brings), `membership.ts` (which collections list a tile, read from collection indexes) and `entry_archives.ts` (the `.zip` of a collection, reusing the zip writer of `folder_archive.ts`). `import_review.ts` composes them into the review's rows, and stays the only module that knows the review's statuses.

### Explorers and viewers

The collection explorer gets the mosaic explorer's toolbar and place badges from the shared parts in `default_mods/ui/`. If the mosaic explorer's toolbar has no shared part yet, this change moves it there, so both explorers use one part. The collection viewer reads its target's catalog entry from `catalog.list` to know whether it is a user collection and to show its provenance. The mosaic viewer's "Where it comes from" section (`mosaic_viewer/src/provenance_section.ts`), with its provenance, its Update, Export and Remove buttons and its message after a removal, moves to `default_mods/ui/` as one user entry section, which takes the entry's kind and the buttons that kind offers. The mosaic and collection viewers use it, and `stored-mods` and `tile-explorer` reuse it for the mod and tile viewers.

## Risks / Trade-offs

- [A large folder means many tiles to read and parse in the review] → Only `.md` files that a collection lists or that sit loose are parsed, with the tile loader's 6-at-a-time limit. The review shows progress while it loads. The 1 MB limit per file stays.
- [A loose tile in a folder of notes may not be wanted] → Loose tiles are checked when new, as other new rows are. The user unchecks them in the review.
- [Removing a tile breaks the collections that list it] → The confirmation names them. The collections report the tile missing as an issue, as for any missing tile.
- [Tiles imported before `stored-media` show no images] → That is the state of tiles today. The review says nothing about images until `stored-media`, which then imports them.
- [A tab open on version 2 blocks the upgrade to version 3] → The `versionchange` handling of version 2 closes the older connection and asks it to reload.

## Migration Plan

The database upgrade from version 2 to 3 sets `kind: "mosaic"` on every entry, in the upgrade's transaction. There is no rollback: an older app opening version 3 fails to open the database and lists no stored entry, as when the storage cannot be used.
