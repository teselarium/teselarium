# Spec Delta

## MODIFIED Requirements

### Requirement: Read the catalog
`catalog.list` SHALL answer the catalog (see `catalog`) as `{ mods, collections, tiles, mosaics }`, each a list in catalog order. Each mod entry SHALL be `{ source, listedBy, place }`, and each collection and tile entry `{ source, listedBy, place, provenance }`, where `source` is the resolved address of its file. Each mosaic entry SHALL be `{ source, listedBy, place, defaultOf, provenance }`, where `defaultOf` is `{ source, title }` of the mod whose default mosaic it is, or `null`. `listedBy` and `place` are as "Who listed an entry and where it lives" in `catalog` says. `provenance` is `null` unless `listedBy` is `"user"` (see "Provenance in the catalog"). Params SHALL be ignored.

#### Scenario: Vanilla catalog
- **WHEN** a mod of the app at `https://example.org/` sends `catalog.list` while the instance catalog lists a mod, a collection and a mosaic, with an empty user catalog
- **THEN** the result's `mods`, `collections` and `mosaics` hold those entries, each with the resolved address of its file as `source`, `listedBy` `"instance"` and `place` `"remote"`, the collection and the mosaic also have `provenance` `null`, the mosaic has `defaultOf` `null`, and `tiles` is empty

#### Scenario: Default mosaic entry
- **WHEN** "List the default mosaics of mods" is on and a mod sends `catalog.list`
- **THEN** the result's `mosaics` holds, for each listed mod with a default mosaic, an entry with the default mosaic's address as `source`, `listedBy` `"default"`, `place` `"remote"`, `defaultOf` `{ source, title }` with that mod file's address and the mod's title, and `provenance` `null`

#### Scenario: Stored user mosaic entry
- **WHEN** the user imported `maps/nobel_map.yaml` from the folder `my-mosaics` and a mod sends `catalog.list`
- **THEN** the result's `mosaics` ends with an entry whose `source` starts with `teselarium-browser:///`, with `listedBy` `"user"`, `place` `"browser"`, `defaultOf` `null` and the provenance of that import

#### Scenario: Stored user collection and tiles
- **WHEN** the user imported the folder `laureates` with its `collection.yaml` and two tiles, and a mod sends `catalog.list`
- **THEN** the result's `collections` ends with the collection and its `tiles` holds the two tiles, each with a `teselarium-browser:` `source`, `listedBy` `"user"`, `place` `"browser"` and the provenance of that import

### Requirement: Provenance in the catalog
A user entry's `provenance`, of any kind, SHALL be `{ folder, path, addedAt, updatedAt, changedSinceExport, copiedFrom }`. For a stored entry, `folder` is the picked folder's name or `null` for a single file, `path` its path inside the folder or its file name, `addedAt` when it was first imported or saved, `updatedAt` when it was last updated, or `null`, `changedSinceExport` a boolean (see `user-catalog`), and `copiedFrom` the address it was copied from, or `null`. For a remote entry, `folder`, `path`, `updatedAt` and `copiedFrom` are `null`, `addedAt` is when it was added, and `changedSinceExport` is `false`.

#### Scenario: Remote entry
- **WHEN** the user added `https://mosaics.example.net/maps/laureates.yml` by URL and a mod sends `catalog.list`
- **THEN** that entry's `provenance` has `folder` `null`, `path` `null`, an `addedAt` time, `updatedAt` `null`, `changedSinceExport` `false` and `copiedFrom` `null`

#### Scenario: Saved copy
- **WHEN** the user saved a copy of a mosaic the instance catalog lists and a mod sends `catalog.list`
- **THEN** the copy's `provenance` has `changedSinceExport` `true` and `copiedFrom` that mosaic's address

#### Scenario: Imported tile
- **WHEN** the user imported `tiles/a.md` with the folder `laureates` and a mod sends `catalog.list`
- **THEN** that tile's `provenance` has `folder` `laureates` and `path` `tiles/a.md`

### Requirement: User catalog request params
`userCatalog.import` SHALL ignore its params. `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` SHALL need exactly one of `mosaic`, `collection` or `tile` as a non-empty string. `userCatalog.add` SHALL take at most one optional `mosaic`, `collection` or `tile` string that fills the dialog's field. Each SHALL be resolved against the app's address as a reference of its kind, a tile as a tile location. Any other params, or two of the three, SHALL fail with `-32602`, naming the method and the param.

#### Scenario: Missing mosaic
- **WHEN** a mod sends `userCatalog.export` with no params
- **THEN** the response has an error with code `-32602` whose message is `userCatalog.export: one of "mosaic", "collection" or "tile" must be a non-empty string`

#### Scenario: Add with a suggested address
- **WHEN** the visible mod sends `userCatalog.add` with `{ "mosaic": "https://mosaics.example.net/maps/laureates.yml" }`
- **THEN** the "Add by URL" dialog opens with that address in its field, and nothing is added until the user presses "Add"

#### Scenario: Two kinds at once
- **WHEN** a mod sends `userCatalog.remove` with `{ "mosaic": "teselarium-browser:///r1/a.yaml", "tile": "teselarium-browser:///r1/a.md" }`
- **THEN** the response has an error with code `-32602` whose message names `userCatalog.remove` and says that only one of `mosaic`, `collection` or `tile` can be given

#### Scenario: Collection removed by address
- **WHEN** the visible mod sends `userCatalog.remove` with `{ "collection": "./tiles/laureates" }` while the user catalog holds that collection, added by URL
- **THEN** the reference is resolved to the `collection.yaml` of that folder, and the confirmation names the collection
