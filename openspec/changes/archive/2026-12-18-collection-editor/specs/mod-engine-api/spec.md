# Spec Delta

## MODIFIED Requirements

### Requirement: Inspect a collection
`collections.inspect` with `{ collection }`, where `collection` is a collection reference, SHALL read the collection file without requesting any tile and return its index: `source`, `title`, `description`, `tiles` (the resolved address of each tile entry, in entry order, a repeated tile once), `issues` (the entry issues, each with level `"warning"` or `"error"`) and `content`, the collection file's text as read. The result SHALL be plain data.

#### Scenario: Inspect the books fixture collection
- **WHEN** a mod with `open` granted for the app's origin sends `collections.inspect` with `{ "collection": "./fixtures/tiles/books_collection.yaml" }`
- **THEN** the result has source `https://example.org/fixtures/tiles/books_collection.yaml`, title `"Science fiction books"`, three tile addresses and no issues
- **AND** no tile file is requested

#### Scenario: Entry issues are returned
- **WHEN** a mod inspects a collection whose second entry has both `path` and `url`
- **THEN** the result's `issues` has one error that mentions entry 2, and `tiles` leaves that entry out

#### Scenario: Structured clone of a collection inspection
- **WHEN** a collection is inspected and a structured clone of the result is made
- **THEN** the clone deep-equals the result

#### Scenario: Text of the collection file
- **WHEN** a mod inspects a stored collection whose file has a comment above its tiles
- **THEN** the result's `content` is the file's text, with the comment, and no tile file is requested

### Requirement: Save request
`userCatalog.save` with `{ kind, content, entry?, copiedFrom? }` SHALL show the save confirmation of `kind` (see `mosaic-editing` and `collection-editing`) without any permission, and answer the saved entry's address, or `null` when nothing was saved. `kind` SHALL be `"mosaic"` or `"collection"`. `entry` is a stored entry's address, or absent for a new one. `copiedFrom` is the address a copy came from. `content` SHALL be a non-empty string. A wrong param, or an `entry` that is not a stored entry of that kind, SHALL fail with `-32602`, naming the method and the param.

#### Scenario: New mosaic saved
- **WHEN** the visible mod sends `userCatalog.save` with `{ "kind": "mosaic", content }`, a valid new draft, and the user presses "Save"
- **THEN** the request resolves with a `teselarium-browser:` address, which the catalog lists as a user mosaic

#### Scenario: Missing content
- **WHEN** a mod sends `userCatalog.save` with `{ "kind": "mosaic", "entry": "teselarium-browser:///r1/a.yaml" }`
- **THEN** the response has an error with code `-32602` whose message is `userCatalog.save: "content" must be a non-empty string`

#### Scenario: New collection saved
- **WHEN** the visible mod sends `userCatalog.save` with `{ "kind": "collection", content }`, a valid new collection draft, and the user presses "Save"
- **THEN** the request resolves with a `teselarium-browser:` address, which the catalog lists as a user collection

### Requirement: History and folder export requests
`userCatalog.history` with `{ kind, entry }`, a stored entry's kind and address, SHALL show the history dialog and answer `true` once a version was restored, or `false`; it SHALL take the kinds `mosaic` and `collection`. `userCatalog.exportFolder` with `{ folder }` SHALL export the folder (see `user-catalog`) and answer `true` once the `.zip` was saved, or `false`. Neither SHALL need a permission. A missing or wrong param SHALL fail with `-32602`, naming the method and the param.

#### Scenario: Unknown folder
- **WHEN** a mod sends `userCatalog.exportFolder` with `{ "folder": "nowhere" }`
- **THEN** the response has an error with code `-32602` whose message names `userCatalog.exportFolder` and says no stored mosaic comes from that folder

#### Scenario: History of a collection
- **WHEN** the visible mod sends `userCatalog.history` with `{ "kind": "collection", "entry": "<stored collection>" }`
- **THEN** the history dialog of that collection is shown

## ADDED Requirements

### Requirement: Validate a collection draft
`collections.validate` with `{ content, collection? }` SHALL validate `content`, the text of a collection file, as `collection-editing` says, with relative tile paths resolved against `collection`, the address it will be saved at. It SHALL need no permission, request no file, and ask the user nothing. `content` SHALL be a non-empty string, otherwise `-32602`.

#### Scenario: Valid draft
- **WHEN** a mod sends `collections.validate` with the text and address of a valid collection file
- **THEN** the result has no errors, and no file is requested

### Requirement: Collection validation result
`collections.validate` SHALL answer `{ errors, warnings, draft }`: `errors` and `warnings` lists of `{ message, line }`, with `line` a 1-based number or `null`; and `draft`, `{ title, description, tiles }`, with `title` and `description` text or `null` and `tiles` a list of `{ entry, source, error }`, one per entry of the `tiles` list, in entry order, where `entry` is `{ path }` or `{ url }` as written, or `null` for an entry that has neither as its one string location, `source` the resolved address or `null`, and `error` the message of the entry's error, or `null`. `draft` SHALL be `null` when the text cannot be read.

#### Scenario: Draft fields
- **WHEN** a mod validates a draft titled "Laureates" that lists `path: "./a.md"`, saved at `teselarium-browser:///r1/laureates/collection.yaml`
- **THEN** the result's `draft` has `title` `Laureates`, and one tile with `entry` `{ "path": "./a.md" }`, `source` `teselarium-browser:///r1/laureates/a.md` and `error` `null`

### Requirement: Edit a collection draft
`collections.edit` with `{ content, collection?, edits }` SHALL apply `edits` to `content` as `collection-editing`'s "Collection form edits keep the YAML" and "Tile references written by the editor" say, with `collection` the address it will be saved at, and answer `{ content }`, the new text. It SHALL need no permission and request no file. A draft that does not parse SHALL fail with `-32602` and the parse error.

#### Scenario: Tiles reordered
- **WHEN** a mod sends `collections.edit` with a draft listing tiles A, B and C and `{ "edits": { "tiles": [B, A, C] } }`
- **THEN** the result's `content` lists B's entry, then A's, then C's, each as written

### Requirement: Collection draft edits
`edits` SHALL be a mapping whose optional keys are `title` (a string), `description` (a string, or `null` to remove it) and `tiles` (the full list of the collection's tiles, in the new order). Any other key or value SHALL fail with `-32602`, naming `collections.edit` and the key.

#### Scenario: Unknown edit
- **WHEN** a mod sends `collections.edit` with `{ "edits": { "colour": "red" } }`
- **THEN** the response has an error with code `-32602` whose message names `collections.edit` and `edits.colour`

### Requirement: Tiles of a collection edit
Each item of `edits.tiles` SHALL be a tile address, or `{ entry }`, the 1-based position of an entry of `content`'s `tiles` list that does not resolve. An entry named by its position SHALL be kept as written, and an entry that does not resolve and is not named SHALL be removed.

#### Scenario: Entry that does not resolve kept in place
- **WHEN** a mod sends `collections.edit` for a new draft listing A, then `path: "./b.md"`, then C, with `{ "edits": { "tiles": [C, { "entry": 2 }, A] } }`
- **THEN** the result's `content` lists C's entry, then `path: "./b.md"` as written, then A's entry

### Requirement: Start a collection draft
`collections.draft` with `{ mode, collection? }` SHALL answer `{ content, entry, copiedFrom }`: the first text of a collection draft, and the `entry` and `copiedFrom` its `userCatalog.save` takes, each an address or `null`. It SHALL request no tile, and SHALL read a collection file only with the `open` grant `collections.inspect` needs. A missing or wrong param SHALL fail with `-32602`, naming `collections.draft` and the param.

#### Scenario: New collection draft
- **WHEN** a mod sends `collections.draft` with `{ "mode": "new" }`
- **THEN** the result's `content` is a collection titled "Untitled collection" with an empty `tiles` list, and its `entry` and `copiedFrom` are `null`

### Requirement: Collection draft modes
In `collections.draft`, `mode` `edit` SHALL answer the text of the stored collection `collection` as read, with `entry` its address. `copy` SHALL answer the text of a copy of `collection` (see `collection-editing`, "Collection copies have absolute references"), with `copiedFrom` its address. `new` SHALL take no `collection`. `edit` for a collection not stored in this browser SHALL fail with `-32602`, saying that only stored collections can be edited.

#### Scenario: Copy of a collection
- **WHEN** a mod with `open` granted for the app's origin sends `collections.draft` with `{ "mode": "copy", "collection": "./fixtures/tiles/books_collection.yaml" }`
- **THEN** the result's `content` lists each tile as an absolute `url`, its `entry` is `null` and its `copiedFrom` is `https://example.org/fixtures/tiles/books_collection.yaml`
- **AND** no tile file is requested

#### Scenario: Edit of a remote collection
- **WHEN** a mod sends `collections.draft` with `{ "mode": "edit", "collection": "./fixtures/tiles/books_collection.yaml" }`
- **THEN** the response has an error with code `-32602` whose message names `collections.draft` and says that only collections stored in this browser can be edited

### Requirement: Start a mosaic draft
`mosaics.draft` with `{ mode, mosaic? }` SHALL answer `{ content, entry, copiedFrom }` as `collections.draft` does, for mosaics: `edit` the text of the stored mosaic `mosaic`, with `entry` its address; `copy` the text of a copy of `mosaic` (see `mosaic-editing`, "Copies have absolute references"), with `copiedFrom` its address; and `new` a mosaic titled "Untitled mosaic", without `mosaic`. It SHALL read a mosaic file only with the `open` grant `mosaics.inspect` needs, and open nothing. A missing or wrong param, or `edit` for a mosaic not stored in this browser, SHALL fail with `-32602`, naming `mosaics.draft` and the param.

#### Scenario: Copy of a mosaic
- **WHEN** a mod with `open` granted for the app's origin sends `mosaics.draft` with `{ "mode": "copy", "mosaic": <a fixture mosaic with a relative mod> }`
- **THEN** the result's `content` names the mod by its absolute address, its `entry` is `null` and its `copiedFrom` is the fixture mosaic's source

#### Scenario: New mosaic draft
- **WHEN** a mod sends `mosaics.draft` with `{ "mode": "new" }`
- **THEN** the result's `content` is a mosaic titled "Untitled mosaic", and its `entry` and `copiedFrom` are `null`

