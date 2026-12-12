# Spec Delta

## MODIFIED Requirements

### Requirement: Read the catalog
`catalog.list` SHALL answer the catalog (see `catalog`) as `{ mods, collections, tiles, mosaics }`, each a list in catalog order. Each mod, collection and tile entry SHALL be `{ source, listedBy, place, provenance }`, where `source` is the resolved address of its file. Each mosaic entry SHALL be `{ source, listedBy, place, defaultOf, provenance }`, where `defaultOf` is `{ source, title }` of the mod whose default mosaic it is, or `null`. `listedBy` and `place` are as "Who listed an entry and where it lives" in `catalog` says. `provenance` is `null` unless `listedBy` is `"user"` (see "Provenance in the catalog"). Params SHALL be ignored.

#### Scenario: Vanilla catalog
- **WHEN** a mod of the app at `https://example.org/` sends `catalog.list` while the instance catalog lists a mod, a collection and a mosaic, with an empty user catalog
- **THEN** the result's `mods`, `collections` and `mosaics` hold those entries, each with the resolved address of its file as `source`, `listedBy` `"instance"`, `place` `"remote"` and `provenance` `null`, the mosaic has `defaultOf` `null`, and `tiles` is empty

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
`userCatalog.import` SHALL ignore its params. `userCatalog.update`, `userCatalog.export`, `userCatalog.remove` and `userCatalog.history` SHALL need `kind`, the entry's kind, and `entry`, a non-empty string. `userCatalog.add` SHALL take an optional `kind` and an optional `entry` that fills the dialog's field. `entry` SHALL be resolved against the app's address as a reference of its kind, a tile as a tile location. A missing or wrong param, or a kind the method does not take, SHALL fail with `-32602`, naming the method and the param.

#### Scenario: Missing mosaic
- **WHEN** a mod sends `userCatalog.export` with no params
- **THEN** the response has an error with code `-32602` whose message is `userCatalog.export: "kind" must be one of "mosaic", "collection" or "tile"`

#### Scenario: Add with a suggested address
- **WHEN** the visible mod sends `userCatalog.add` with `{ "kind": "mosaic", "entry": "https://mosaics.example.net/maps/laureates.yml" }`
- **THEN** the "Add by URL" dialog opens with that address in its field, and nothing is added until the user presses "Add"

#### Scenario: Two kinds at once
- **WHEN** a mod sends `userCatalog.remove` with `{ "kind": "mosaic", "entry": "teselarium-browser:///r1/a.yaml", "tile": "teselarium-browser:///r1/a.md" }`
- **THEN** the response has an error with code `-32602` whose message names `userCatalog.remove` and the unknown param `tile`

#### Scenario: Collection removed by address
- **WHEN** the visible mod sends `userCatalog.remove` with `{ "kind": "collection", "entry": "./tiles/laureates" }` while the user catalog holds that collection, added by URL
- **THEN** the reference is resolved to the `collection.yaml` of that folder, and the confirmation names the collection

#### Scenario: Kind a method does not take
- **WHEN** a mod sends `userCatalog.history` with `{ "kind": "tile", "entry": "teselarium-browser:///r1/a.md" }`
- **THEN** the response has an error with code `-32602` whose message names `userCatalog.history` and says that it takes the kind `mosaic`

### Requirement: Save request
`userCatalog.save` with `{ kind, content, entry?, copiedFrom? }` SHALL show the save confirmation of `kind` (see `mosaic-editing`) without any permission, and answer the saved entry's address, or `null` when nothing was saved. `kind` SHALL be `"mosaic"`. `entry` is a stored entry's address, or absent for a new one. `copiedFrom` is the address a copy came from. `content` SHALL be a non-empty string. A wrong param, or an `entry` that is not a stored entry of that kind, SHALL fail with `-32602`, naming the method and the param.

#### Scenario: New mosaic saved
- **WHEN** the visible mod sends `userCatalog.save` with `{ "kind": "mosaic", content }`, a valid new draft, and the user presses "Save"
- **THEN** the request resolves with a `teselarium-browser:` address, which the catalog lists as a user mosaic

#### Scenario: Missing content
- **WHEN** a mod sends `userCatalog.save` with `{ "kind": "mosaic", "entry": "teselarium-browser:///r1/a.yaml" }`
- **THEN** the response has an error with code `-32602` whose message is `userCatalog.save: "content" must be a non-empty string`

### Requirement: History and folder export requests
`userCatalog.history` with `{ kind, entry }`, a stored entry's kind and address, SHALL show the history dialog and answer `true` once a version was restored, or `false`; it SHALL take the kind `mosaic`. `userCatalog.exportFolder` with `{ folder }` SHALL export the folder (see `user-catalog`) and answer `true` once the `.zip` was saved, or `false`. Neither SHALL need a permission. A missing or wrong param SHALL fail with `-32602`, naming the method and the param.

#### Scenario: Unknown folder
- **WHEN** a mod sends `userCatalog.exportFolder` with `{ "folder": "nowhere" }`
- **THEN** the response has an error with code `-32602` whose message names `userCatalog.exportFolder` and says no stored mosaic comes from that folder
