# Spec Delta

## MODIFIED Requirements

### Requirement: A collection is optional
When a mod is opened without a collection or a tile, the context's `tiles` and `issues` SHALL be empty lists and no collection or tile file SHALL be requested.

#### Scenario: Mod opened without a collection
- **WHEN** a mod with a tile type is opened without a `collection`
- **THEN** the context's `tiles` and `issues` are empty and no collection file is requested

### Requirement: Mods receive only tiles of their type
When the mod has a tile type, the engine SHALL validate the collection or the tile with it and give the mod only the tiles that match, with the type name in their `types`. Tiles that do not match SHALL be left out of `tiles` and appear as warnings in `issues`. Without a tile type, the mod SHALL receive every tile.

#### Scenario: Sample tiles are books
- **WHEN** a mod whose tile type is `book` is opened with a collection of three tiles of that type
- **THEN** each of the three tiles has `types` `["book"]` and `issues` is empty

#### Scenario: Tile of another type is left out
- **WHEN** the collection has a fourth tile without `country`
- **THEN** the context has three tiles, and `issues` has one warning whose source is the fourth tile's source

#### Scenario: Mod without a tile type
- **WHEN** a mod without `type_path` is opened with that collection
- **THEN** the context has the three tiles, each with `types` `[]`

#### Scenario: Single tile of another type
- **WHEN** the mod whose tile type is `book` is opened with a `tile` that does not match it
- **THEN** the context's `tiles` is empty, and `issues` has one warning whose source is that tile's source

### Requirement: Storage slots are separate per mod and context
Each mod SHALL have one storage slot per context, identified by the mod's source and the context: the mosaic file's address when the mod was opened from a mosaic, otherwise the collection's source, otherwise the tile's source, otherwise no context. Two slots that differ in mod or context SHALL NOT read each other's values. A slot SHALL keep its values when the app is reloaded. Values stored before slots had a context SHALL NOT be read.

#### Scenario: Same name, different sources
- **WHEN** a mod titled `Book List` at one source stores key `selected`, and a mod titled `Book List` at another source gets key `selected` with the same collection
- **THEN** the second mod receives `null`

#### Scenario: Value kept after a reload
- **WHEN** a mod stores key `selected` and the app page is reloaded and the same mod is opened again with the same collection
- **THEN** getting key `selected` returns the stored value

#### Scenario: Two collections
- **WHEN** a mod stores key `study_fields` while opened with one collection, and is then opened with another collection
- **THEN** getting key `study_fields` returns `null`

#### Scenario: Two mosaics with the same mod and collection
- **WHEN** a mod stores key `selected` while opened from one mosaic, and is then opened from another mosaic file that names the same mod and collection
- **THEN** getting key `selected` returns `null`

#### Scenario: A mosaic and a run link
- **WHEN** a mod stores key `selected` while opened from a mosaic, and is then opened from a run link with the mosaic's mod and collection
- **THEN** getting key `selected` returns `null`

#### Scenario: No tiles
- **WHEN** a mod opened without a collection or a tile stores key `selected`, and is opened again the same way
- **THEN** getting key `selected` returns the stored value

#### Scenario: Value stored before contexts
- **WHEN** the app's storage holds a value under a mod's former per-mod key, and the mod is opened and gets that key
- **THEN** the result is `null`

### Requirement: Tiles changed event
When the tiles of a running mod that was opened with a collection or a tile are reloaded, the engine SHALL push `tiles.changed` with `{ tiles, issues }`, following the same rules as the mount context.

#### Scenario: Reloaded tiles are pushed
- **WHEN** the collection of a running mod with a tile type is reloaded and now lists two tiles of that type
- **THEN** the mod's `tiles.changed` handlers receive two tiles

#### Scenario: Reloaded tiles have their relative paths resolved
- **WHEN** the collection of a running mod is reloaded and its tile `https://example.org/books/kallocain.md` has `image: "./cover.jpg"`
- **THEN** the mod's `tiles.changed` handlers receive that tile with `metadata.image` `"https://example.org/books/cover.jpg"`

#### Scenario: Reloaded tile is pushed
- **WHEN** a running mod opened with a `tile` has its tile reloaded
- **THEN** the mod's `tiles.changed` handlers receive one tile with the file's current metadata

### Requirement: Engine messages are plain data
Everything the engine sends to a mod SHALL be plain data, so it crosses the channel without conversion and the mod never shares objects with the engine.

#### Scenario: Structured clone of the mount context
- **WHEN** the mount context of a mod opened with a collection is built and a structured clone of it is made
- **THEN** the clone deep-equals the context

#### Scenario: Structured clone of an inspection
- **WHEN** a mod is inspected and a structured clone of the result is made
- **THEN** the clone deep-equals the result

### Requirement: Notify the user
`ui.notify` with `{ message, level, source }` SHALL add a message from the mod to the stage bar of the mod's sandbox and resolve with `null`, without a dialog and without any permission. `level` SHALL be `"info"` (the default), `"warning"` or `"error"`. `source`, when given, SHALL name what the message is about, and SHALL default to the mod's source. The engine SHALL accept it from hidden mods too.

#### Scenario: Notification with the defaults
- **WHEN** the visible mod sends `ui.notify` with `{ "message": "Saved" }`
- **THEN** the request resolves with `null`, no dialog is shown, and the sandbox has an `info` message from the mod whose source is the mod's source and whose text is `Saved`

#### Scenario: Error about a tile
- **WHEN** a mod sends `ui.notify` with `{ "message": "Cannot read the rating", "level": "error", "source": "https://example.org/books/kallocain.md" }`
- **THEN** the sandbox has an error from the mod whose source is `https://example.org/books/kallocain.md`

#### Scenario: Hidden mod
- **WHEN** the mod explorer opened the mod viewer, and the hidden explorer sends `ui.notify` with `{ "message": "Done" }`
- **THEN** the request resolves with `null` and the explorer's sandbox has the message

#### Scenario: Same message twice
- **WHEN** a mod sends `ui.notify` with `{ "message": "Saved" }` twice
- **THEN** the sandbox has two messages `Saved`

### Requirement: Mods receive only collection issues
The `issues` of the mount context and of `tiles.changed` SHALL hold only the issues of loading and validating the collection, each with level `"warning"` or `"error"`. Notifications, from the app or from mods, and the other messages of the stage bar SHALL NOT be sent to mods.

#### Scenario: Loaded collection notification stays in the app
- **WHEN** a mod starts with a collection whose tiles all match its tile type
- **THEN** its mount context's `issues` is empty, while the stage bar has the notification that the collection was loaded

#### Scenario: Reload sends no notification
- **WHEN** the user presses "Reload tiles" for that mod
- **THEN** the `tiles.changed` event's `issues` has no item with level `"info"`

### Requirement: Inspect a collection
`collections.inspect` with `{ collection }`, where `collection` is a collection reference, SHALL read the collection file without requesting any tile and return its index: `source`, `title`, `description`, `tiles` (the resolved address of each tile entry, in entry order, a repeated tile once) and `issues` (the entry issues, each with level `"warning"` or `"error"`). The result SHALL be plain data.

#### Scenario: Inspect the sample collection
- **WHEN** a mod with `open` granted for the app's origin sends `collections.inspect` with `{ "collection": "./fixtures/tiles/books_collection.yaml" }`
- **THEN** the result has source `https://example.org/fixtures/tiles/books_collection.yaml`, title `"Science fiction books"`, three tile addresses and no issues
- **AND** no tile file is requested

#### Scenario: Entry issues are returned
- **WHEN** a mod inspects a collection whose second entry has both `path` and `url`
- **THEN** the result's `issues` has one error that mentions entry 2, and `tiles` leaves that entry out

#### Scenario: Structured clone of a collection inspection
- **WHEN** a collection is inspected and a structured clone of the result is made
- **THEN** the clone deep-equals the result

### Requirement: A mosaic's aliases rename tile fields
For a mod opened from a mosaic with `aliases`, the engine SHALL rename each tile's top-level metadata keys before validating the tiles against the mod's tile type. For each field of `aliases` that the metadata lacks, the first listed name the metadata has SHALL be renamed to the field, keeping its value and its place in the key order. A field the metadata already has SHALL be kept, and its listed names SHALL be left as written. The mod SHALL receive the renamed metadata, also in `tiles.changed`.

#### Scenario: Laureates become country tiles
- **WHEN** a mod whose tile type needs `title` and `country` is opened from a mosaic with `aliases: { title: ["name"], country: ["birth_country"] }` and a tile has `name: "Bob Dylan"` and `birth_country: "United States"`
- **THEN** the mod receives that tile with `title: "Bob Dylan"` and `country: "United States"`, and without `name` or `birth_country`
- **AND** the tile is not left out as a tile of another type

#### Scenario: Field already present
- **WHEN** a tile has both `title: "Tarantula"` and `name: "Bob Dylan"`, and the aliases are `{ title: ["name"] }`
- **THEN** the mod receives `title: "Tarantula"` and `name: "Bob Dylan"`

#### Scenario: First listed name wins
- **WHEN** the aliases are `{ country: ["birth_country", "origin"] }` and a tile has both `origin: "Peru"` and `birth_country: "Peru"`
- **THEN** the mod receives `country: "Peru"` and `origin: "Peru"`, and no `birth_country`

#### Scenario: Tile body and source unchanged
- **WHEN** a tile is renamed by aliases
- **THEN** its `source` and its `body` are those of the loaded tile

### Requirement: Read the catalog
`catalog.list` SHALL answer the catalog (see `catalog`) as `{ mods, collections, mosaics }`, each a list in catalog order. Each mod and collection entry SHALL be `{ source, listedBy, place }`, where `source` is the resolved address of its file. Each mosaic entry SHALL be `{ source, listedBy, place, defaultOf, provenance }`, where `defaultOf` is `{ source, title }` of the mod whose default mosaic it is, or `null`. `listedBy` and `place` are as "Who listed an entry and where it lives" in `catalog` says. `provenance` is `null` unless `listedBy` is `"user"` (see "Provenance in the catalog"). Params SHALL be ignored.

#### Scenario: Vanilla catalog
- **WHEN** a mod of the vanilla app at `https://example.org/` sends `catalog.list`, with an empty user catalog
- **THEN** the result's `mods` are the vanilla instance catalog's mods, in its order, each `{ source, listedBy, place }` with the resolved address of its mod file, `listedBy` `"instance"` and `place` `"remote"`, and its `mosaics` are the instance catalog's mosaics, each with `listedBy` `"instance"`, `place` `"remote"`, `defaultOf` `null` and `provenance` `null`

#### Scenario: Default mosaic entry
- **WHEN** "List the default mosaics of mods" is on and a mod sends `catalog.list`
- **THEN** the result's `mosaics` holds, for each listed mod with a default mosaic, an entry with the default mosaic's address as `source`, `listedBy` `"default"`, `place` `"remote"`, `defaultOf` `{ source, title }` with that mod file's address and the mod's title, and `provenance` `null`

#### Scenario: Stored user mosaic entry
- **WHEN** the user imported `maps/nobel_map.yaml` from the folder `my-mosaics` and a mod sends `catalog.list`
- **THEN** the result's `mosaics` ends with an entry whose `source` starts with `teselarium-browser:///`, with `listedBy` `"user"`, `place` `"browser"`, `defaultOf` `null` and the provenance of that import

### Requirement: Provenance in the catalog
A user mosaic entry's `provenance` SHALL be `{ folder, path, addedAt, updatedAt, changedSinceExport, copiedFrom }`. For a stored entry, `folder` is the picked folder's name or `null` for a single file, `path` its path inside the folder or its file name, `addedAt` when it was first imported or saved, `updatedAt` when it was last updated, or `null`, `changedSinceExport` a boolean (see `user-catalog`), and `copiedFrom` the address it was copied from, or `null`. For a remote entry, `folder`, `path`, `updatedAt` and `copiedFrom` are `null`, `addedAt` is when it was added, and `changedSinceExport` is `false`.

#### Scenario: Remote entry
- **WHEN** the user added `https://mosaics.example.net/maps/laureates.yml` by URL and a mod sends `catalog.list`
- **THEN** that entry's `provenance` has `folder` `null`, `path` `null`, an `addedAt` time, `updatedAt` `null`, `changedSinceExport` `false` and `copiedFrom` `null`

#### Scenario: Saved copy
- **WHEN** the user saved a copy of a mosaic the instance catalog lists and a mod sends `catalog.list`
- **THEN** the copy's `provenance` has `changedSinceExport` `true` and `copiedFrom` that mosaic's address

### Requirement: Validation result
`mosaics.validate` SHALL answer `{ errors, warnings, typeFields, collectionFields, tiles, draft }`: `errors` and `warnings` lists of `{ message, line }`, with `line` a 1-based number or `null`; `typeFields` a list of `{ name, required }`; `collectionFields` a sorted list of names; `tiles` `{ matching, total }`, or `null` without a collection or with errors; and `draft` (see "Draft fields in the validation").

#### Scenario: Valid draft
- **WHEN** the mosaic viewer sends `mosaics.validate` with the text and address of a valid mosaic file whose `mod` is written as a relative address, whose mod's tile type requires `title`, and whose aliases make every tile of its collection match
- **THEN** the result has no errors, `typeFields` holding `{ "name": "title", "required": true }`, and `tiles` with `matching` equal to `total`
- **AND** its `draft` has the file's `title`, and its `mod` as written in the file
