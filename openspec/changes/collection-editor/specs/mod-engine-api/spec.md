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
`collections.validate` SHALL answer `{ errors, warnings, draft }`: `errors` and `warnings` lists of `{ message, line }`, with `line` a 1-based number or `null`; and `draft`, `{ title, description, tiles }`, with `title` and `description` text or `null` and `tiles` a list of `{ entry, source }`, where `entry` is `{ path }` or `{ url }` as written and `source` the resolved address or `null`. `draft` SHALL be `null` when the text cannot be read.

#### Scenario: Draft fields
- **WHEN** a mod validates a draft titled "Laureates" that lists `path: "./a.md"`, saved at `teselarium-browser:///r1/laureates/collection.yaml`
- **THEN** the result's `draft` has `title` `Laureates`, and one tile with `entry` `{ "path": "./a.md" }` and `source` `teselarium-browser:///r1/laureates/a.md`

### Requirement: Edit a collection draft
`collections.edit` with `{ content, collection?, edits }` SHALL apply `edits` to `content` as `collection-editing`'s "Collection form edits keep the YAML" and "Tile references written by the editor" say, with `collection` the address it will be saved at, and answer `{ content }`, the new text. It SHALL need no permission and request no file. A draft that does not parse SHALL fail with `-32602` and the parse error.

#### Scenario: Tiles reordered
- **WHEN** a mod sends `collections.edit` with a draft listing tiles A, B and C and `{ "edits": { "tiles": [B, A, C] } }`
- **THEN** the result's `content` lists B's entry, then A's, then C's, each as written

### Requirement: Collection draft edits
`edits` SHALL be a mapping whose optional keys are `title` (a string), `description` (a string, or `null` to remove it) and `tiles` (the full list of tile addresses, in the new order). Any other key or value SHALL fail with `-32602`, naming `collections.edit` and the key.

#### Scenario: Unknown edit
- **WHEN** a mod sends `collections.edit` with `{ "edits": { "colour": "red" } }`
- **THEN** the response has an error with code `-32602` whose message names `collections.edit` and `edits.colour`
