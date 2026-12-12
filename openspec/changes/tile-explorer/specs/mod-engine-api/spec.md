# Spec Delta

## ADDED Requirements

### Requirement: Inspect tiles
`tiles.inspect` with `{ tiles }`, a list of 1 to 50 tile locations, SHALL read each tile, resolved against the app's address, and answer `{ tiles }`, one entry per location in the same order: `{ source, label, metadata, body, error }`, with `metadata`'s relative paths resolved as for the tiles given to mods. A tile that cannot be read SHALL have `error`, its message, and `label`, `metadata` and `body` `null`.

#### Scenario: Two tiles
- **WHEN** a mod sends `tiles.inspect` with two tile addresses, the first with `title: "Kallocain"`, the second without a title, at `.../fahrenheit_451.md`
- **THEN** the result's `tiles` has two entries in that order, labeled `Kallocain` and `fahrenheit_451.md`, each with its metadata and body, and `error` `null`

#### Scenario: Missing tile
- **WHEN** one of the tiles answers HTTP 404
- **THEN** its entry has `error` naming the address and `404`, and the other entries are read

### Requirement: Labels of inspected tiles
The `label` of an inspected tile SHALL be the metadata's `title` when it is a non-empty string, and the decoded file name of its source otherwise, as the tile viewer's heading is.

#### Scenario: Tile without a title
- **WHEN** a mod inspects `https://example.org/books/caf%C3%A9.md`, which has no `title`
- **THEN** its entry's `label` is `café.md`

### Requirement: Inspecting tiles needs the open permission
`tiles.inspect` SHALL need the requester's `open` permission for the origin of each remote tile, as `collections.inspect` does, and SHALL fail with `-32002` naming the missing permission when one is not granted. Stored tiles SHALL need no permission. It SHALL ask the user nothing.

#### Scenario: Tile on a site not allowed
- **WHEN** a mod without `open` for `https://tiles.example.net` inspects a tile there
- **THEN** the response has an error with code `-32002` that says which `open` permission is missing

### Requirement: Tile inspection params
`tiles` SHALL be a list of 1 to 50 non-empty strings. Any other value SHALL fail with `-32602`, naming `tiles.inspect` and `tiles`.

#### Scenario: Too many tiles
- **WHEN** a mod sends `tiles.inspect` with 51 tile addresses
- **THEN** the response has an error with code `-32602` whose message names `tiles.inspect` and says that `tiles` holds at most 50 locations
