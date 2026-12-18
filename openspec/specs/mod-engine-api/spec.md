# mod-engine-api Specification

## Purpose

Defines how a running mod talks to the core engine, which acts as the mod's backend inside the browser tab: a private channel of plain-data messages where the engine pushes events and answers requests, the context a mod receives when it is mounted, the mod's own storage slot, and the requests that let a mod inspect and open other mods.

## Requirements

### Requirement: Private channel per mod
The engine SHALL talk to each running mod only through a message channel created for that mod when its frame starts. The engine SHALL ignore messages that a frame posts to the app's window.

#### Scenario: Requests on the private channel are answered
- **WHEN** a running mod sends a `storage.get` request through its engine API object
- **THEN** it receives the answer

#### Scenario: Window messages are ignored
- **WHEN** code inside a running mod's frame posts a `storage.set` request to `parent` with `postMessage`
- **THEN** nothing is stored and no answer is sent

### Requirement: Messages follow JSON-RPC 2.0
Messages on the channel SHALL be JSON-RPC 2.0 objects. A request SHALL have `jsonrpc: "2.0"`, an `id`, a `method` and optional `params`. Each request SHALL get exactly one response with the same `id` and either a `result` or an `error` with a numeric `code` and a `message`. Events SHALL be notifications: a `method`, `params` and no `id`.

#### Scenario: Response matches the request id
- **WHEN** a mod sends request `{ "jsonrpc": "2.0", "id": 7, "method": "storage.get", "params": { "key": "selected" } }`
- **THEN** it receives exactly one response with `"jsonrpc": "2.0"`, `"id": 7` and a `result`

#### Scenario: Events have no id
- **WHEN** the engine pushes `tiles.changed`
- **THEN** the message has `"jsonrpc": "2.0"`, `"method": "tiles.changed"`, `params` and no `id`

### Requirement: Engine API object in the frame
The engine API object given to `mount` SHALL have `request(method, params)`, `on(event, handler)` and `assetUrl(path)` (see "Asset URLs"). `request` SHALL return a promise that resolves with the response's `result`, or rejects with an error whose message is the response's error message and whose `code` is its error code. `on` SHALL call the handler with the event's `params` each time the event arrives, in registration order.

#### Scenario: Request resolves with the result
- **WHEN** a mod stores `"kallocain"` under key `selected` and then calls `engine.request("storage.get", { key: "selected" })`
- **THEN** the promise resolves with `"kallocain"`

#### Scenario: Request rejects with the error
- **WHEN** a mod calls `engine.request("tiles.delete", {})`
- **THEN** the promise rejects with an error whose `code` is `-32601` and whose message names `tiles.delete`

#### Scenario: Several handlers for one event
- **WHEN** a mod registers two handlers for `tiles.changed` and the engine pushes it
- **THEN** both handlers are called once with the event's params, in the order they were registered

### Requirement: Mount context
The mount context SHALL have `mod` (`source`, `title`, `version`, `description`), `mosaic` (`source`, `title`, `description` of the mosaic the mod was opened from, or `null`), `collection` (`source`, `title`, `description` of the collection the mod's tiles were loaded from, or `null` when the mod was opened with a tile or without a collection), `config` (the mod's config, merged with the mosaic's config when the mod was opened from a mosaic), `params` (the parameters of the link that opened the mod, other than `mod`, `collection`, `tile` and `mosaic`, as a mapping of strings), `tiles`, `issues` (the issues from loading and validating the collection or the tile) and `permissions` with `granted` and `denied` lists of `{ category, host, reason }`.

#### Scenario: Mount context of the book list fixture
- **WHEN** the fixture book list mod, which declares `show` for `https://upload.wikimedia.org`, is opened with its collection from the app's origin
- **THEN** the context's `mod` is `{ source, title: "Book List", version, description }` with no `name`, its `config` is the mod's config and it has three tiles
- **AND** `permissions.granted` holds the `show` permission for `https://upload.wikimedia.org` and `permissions.denied` is empty

#### Scenario: Foreign mod sees its denied permissions
- **WHEN** a mod from another origin that declares one `show` permission is opened
- **THEN** the context's `permissions.granted` is empty and `permissions.denied` holds that permission

#### Scenario: Link parameters
- **WHEN** a mod is opened with `#/run?mod=mod_viewer&target=https%3A%2F%2Fexample.org%2Ffixtures%2Fmods%2Fbook_list%2Fmod_conf.yaml`
- **THEN** the context's `params` is `{ "target": "https://example.org/fixtures/mods/book_list/mod_conf.yaml" }`

#### Scenario: Mount context of a tile
- **WHEN** a mod without a tile type is opened with `tile` `https://example.org/fixtures/tiles/books/kallocain.md`
- **THEN** the context's `tiles` holds that one tile, with `types` `[]`, `issues` is empty and `collection` is `null`

#### Scenario: Mod opened with a collection
- **WHEN** a mod is opened with `collection` `https://example.org/fixtures/collections/books.yaml`, whose file has the title `Laureates' books` and the description `One book by each laureate.`
- **THEN** the context's `collection` is `{ "source": "https://example.org/fixtures/collections/books.yaml", "title": "Laureates' books", "description": "One book by each laureate." }`

#### Scenario: Collection without a description
- **WHEN** a mod is opened with a collection whose file has no `description`
- **THEN** the context's `collection.description` is `""`

#### Scenario: Mod opened without a collection
- **WHEN** a mod is opened from a run link with a `mod` and no `collection` or `tile`
- **THEN** the context's `collection` is `null`

#### Scenario: Mod not opened from a mosaic
- **WHEN** a mod is opened from a run link with a `mod`
- **THEN** the context's `mosaic` is `null`

#### Scenario: Mod opened from a mosaic
- **WHEN** a mod is opened from the mosaic `https://example.org/fixtures/mosaics/nobel_map.yaml`, titled `Laureates on the map` with the description `Where each laureate was born.`
- **THEN** the context's `mosaic` is `{ "source": "https://example.org/fixtures/mosaics/nobel_map.yaml", "title": "Laureates on the map", "description": "Where each laureate was born." }`
- **AND** the context's `collection` holds the `source`, `title` and `description` of the mosaic's collection

#### Scenario: Reload keeps the collection
- **WHEN** a mod opened with a collection has its tiles reloaded
- **THEN** its `tiles.changed` params are `{ tiles, issues }`, with no `collection`

### Requirement: A collection is optional
When a mod is opened without a collection or a tile, the context's `tiles` and `issues` SHALL be empty lists and no collection or tile file SHALL be requested.

#### Scenario: Mod opened without a collection
- **WHEN** a mod with a tile type is opened without a `collection`
- **THEN** the context's `tiles` and `issues` are empty and no collection file is requested

### Requirement: Mods receive only tiles of their type
When the mod has a tile type, the engine SHALL validate the collection or the tile with it and give the mod only the tiles that match, with the type name in their `types`. Tiles that do not match SHALL be left out of `tiles` and appear as warnings in `issues`. Without a tile type, the mod SHALL receive every tile.

#### Scenario: Tiles of the mod's type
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

### Requirement: Request errors
The engine SHALL answer a request for an unknown method with error code `-32601` and a message naming the method. It SHALL answer a request with wrong params with error code `-32602` and a message naming the method and the problem. It SHALL answer a request that is not a valid JSON-RPC request, but has an `id`, with error code `-32600`.

#### Scenario: Unknown method
- **WHEN** a mod sends a request for method `tiles.delete`
- **THEN** the response has an error with code `-32601` whose message names `tiles.delete`

#### Scenario: Wrong params
- **WHEN** a mod sends `storage.get` with params `{ "key": 3 }`
- **THEN** the response has an error with code `-32602` whose message names `storage.get` and says that `key` must be a non-empty string

#### Scenario: Not a JSON-RPC request
- **WHEN** a mod sends `{ "id": 4, "method": 12 }`
- **THEN** the response has `"id": 4` and an error with code `-32600`

### Requirement: Engine error codes
The engine's own error codes SHALL be `-32000` (storage failed), `-32001` (a mod file or a collection file could not be loaded), `-32002` (permission denied) and `-32003` (the mod is switched off), each with a message that says what failed.

#### Scenario: Storage fails
- **WHEN** a mod sends `storage.set` and the browser storage throws a quota error
- **THEN** the response has an error with code `-32000` whose message is the storage error's message

### Requirement: Storage slot
`storage.get` with `{ key }` SHALL return the value stored under `key` in the mod's slot, or `null`. `storage.set` with `{ key, value }` SHALL store the value and return `null`; storing `null` SHALL remove the key. Keys SHALL be non-empty strings and values plain data (strings, finite numbers, booleans, null, lists and mappings).

#### Scenario: Store and read a value
- **WHEN** a mod sets key `selected` to `{ "source": "https://example.org/fixtures/tiles/books/kallocain.md" }` and then gets key `selected`
- **THEN** the result deep-equals the stored value

#### Scenario: Missing key
- **WHEN** a mod gets a key it never stored
- **THEN** the result is `null`

#### Scenario: Remove a value
- **WHEN** a mod sets key `selected` to `null` and then gets it
- **THEN** the result is `null`

#### Scenario: Value that is not plain data
- **WHEN** a mod sets a key to a `Date`
- **THEN** the response has an error with code `-32602` whose message says that the value must be plain data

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

### Requirement: Inspect a mod
`mods.inspect` with `{ mod }`, where `mod` is a mod reference, SHALL load the mod file without fetching its entrypoint and return `source`, `title`, `version`, `description`, `typeSource`, `defaultMosaic`, `config`, `libraries`, the mod's declared libraries as the loaded mod carries them, and `permissions`, with the `granted` and `denied` lists that mod would get if it were opened. Inspecting SHALL NOT fetch any library file or the default mosaic. When the mod file cannot be loaded, the engine SHALL answer with error code `-32001` and the load error's message.

#### Scenario: Inspect the book list fixture
- **WHEN** a mod with `open` granted for the app's origin sends `mods.inspect` with `{ "mod": "./fixtures/mods/book_list" }`
- **THEN** the result has source `https://example.org/fixtures/mods/book_list/mod_conf.yaml`, title `"Book List"`, `defaultMosaic` `https://example.org/fixtures/mods/book_list/mosaic.yaml`, no `name`, and the `show` permission in `permissions.granted`
- **AND** neither `main.js` nor `mosaic.yaml` is requested

#### Scenario: Inspect a mod with a library
- **WHEN** a mod with `open` granted for the app's origin inspects a mod that declares `leaflet` with `npm: "leaflet@1.9.4"` and `files: ["dist/leaflet.js"]`
- **THEN** the result's `libraries` has one entry with name `"leaflet"`, package `"leaflet"`, version `"1.9.4"` and the file whose source is `https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js`
- **AND** that file is not requested

#### Scenario: Inspect a missing mod
- **WHEN** a mod with `open` granted for the app's origin sends `mods.inspect` with `{ "mod": "./fixtures/mods/missing" }`
- **THEN** the response has an error with code `-32001` whose message names `https://example.org/fixtures/mods/missing/mod_conf.yaml` and `404`

### Requirement: References in requests resolve against the app's address
Relative mod references, collection references and mosaic references in `mods.inspect`, `mods.open`, `collections.inspect`, `mosaics.inspect` and `mosaics.open` SHALL be resolved against the app's address, so a reference means the same in a request, in the address bar and after a reload.

#### Scenario: Same reference from two mods
- **WHEN** the mod explorer and the mod viewer each inspect `./fixtures/mods/book_list`
- **THEN** both results have the source `https://example.org/fixtures/mods/book_list/mod_conf.yaml`

#### Scenario: Same collection from two mods
- **WHEN** the collection explorer and the collection viewer each inspect `./fixtures/tiles/books_collection.yaml`
- **THEN** both results have the source `https://example.org/fixtures/tiles/books_collection.yaml`

#### Scenario: Collection folder
- **WHEN** a mod inspects the collection `./fixtures/tiles/books`
- **THEN** the result's source is `https://example.org/fixtures/tiles/books/collection.yaml`

#### Scenario: Same mosaic from two mods
- **WHEN** two mods each inspect the mosaic `./fixtures/mosaics/nobel_map`
- **THEN** both results have the source `https://example.org/fixtures/mosaics/nobel_map/mosaic.yaml`

### Requirement: Open a mod in a new sandbox
`mods.open` with `{ mod, collection, tile, params, replace }`, where `mod` is a mod reference, `collection` an optional collection location, `tile` an optional tile location, `params` an optional mapping of strings and `replace` an optional boolean, SHALL open the mod as if the user had followed its run link: in a new sandbox that becomes the visible one, with a new history entry whose address is that run link, and with the requesting sandbox recorded as its opener, unless `replace` is `true` (see "Open a mod in place of the requester"). It SHALL return `null` once the new sandbox is created. Mods SHALL NOT need to know the app's address format.

#### Scenario: Explorer opens the viewer
- **WHEN** the visible mod explorer sends `mods.open` with `{ "mod": "mod_viewer", "params": { "target": "https://example.org/fixtures/mods/book_list/mod_conf.yaml" } }`
- **THEN** the response's result is `null`, the mod viewer is the visible mod and the explorer is hidden
- **AND** the app's address is `#/run?mod=mod_viewer&target=https%3A%2F%2Fexample.org%2Ffixtures%2Fmods%2Fbook_list%2Fmod_conf.yaml`

#### Scenario: Collection viewer opens a tile
- **WHEN** the visible collection viewer sends `mods.open` with `{ "mod": "tile_viewer", "tile": "https://example.org/fixtures/tiles/books/kallocain.md", "params": { "from": "https://example.org/fixtures/tiles/books_collection.yaml" } }`
- **THEN** the response's result is `null` and the tile viewer is the visible mod, with that tile
- **AND** the app's address is a run link with `mod=tile_viewer`, the tile's address as `tile` and the collection's address as `from`

### Requirement: Opened mods report their own failures
Loading and running the opened mod SHALL NOT change the `mods.open` response: its load failures and issues SHALL belong to the new sandbox. A request whose `mod` is not a non-empty string, whose `collection` or `tile` is neither absent, `null` nor a non-empty string, that has both a `collection` and a `tile`, whose `params` is present but not a mapping of strings or holds `mod`, `collection`, `tile`, `mosaic` or `sites`, or whose `replace` is present but not a boolean SHALL be answered with error code `-32602`.

#### Scenario: Opened mod is missing
- **WHEN** the visible mod explorer sends `mods.open` with `{ "mod": "./fixtures/mods/missing" }`
- **THEN** the response's result is `null`, and the new sandbox shows an error that names `404`

#### Scenario: Missing mod reference
- **WHEN** a mod sends `mods.open` with `{ "collection": "./fixtures/tiles/books_collection.yaml" }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `mod` must be a non-empty string

#### Scenario: Parameter that is not a string
- **WHEN** a mod sends `mods.open` with `{ "mod": "mod_viewer", "params": { "target": 3 } }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `params.target` must be a string

#### Scenario: Collection and tile
- **WHEN** a mod sends `mods.open` with both a `collection` and a `tile`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that a link cannot have both

#### Scenario: Reserved parameter
- **WHEN** a mod sends `mods.open` with `{ "mod": "tile_viewer", "params": { "tile": "./a.md" } }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `params.tile` is reserved

#### Scenario: Mosaic is a reserved parameter
- **WHEN** a mod sends `mods.open` with `{ "mod": "tile_viewer", "params": { "mosaic": "./m.yaml" } }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `params.mosaic` is reserved

#### Scenario: Replace that is not a boolean
- **WHEN** a mod sends `mods.open` with `{ "mod": "tile_viewer", "replace": "yes" }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `replace` must be a boolean

#### Scenario: Opened tile is missing
- **WHEN** the visible collection viewer sends `mods.open` with a `tile` that answers HTTP 404
- **THEN** the response's result is `null`, and the new sandbox shows an error that names the tile's address and `404`

#### Scenario: Sites is a reserved parameter
- **WHEN** a mod sends `mods.open` with `{ "mod": "tile_viewer", "params": { "sites": "./m.yaml" } }`
- **THEN** the response has an error with code `-32602` whose message names `mods.open` and says that `params.sites` is reserved

### Requirement: Inspecting and opening need the open permission
The engine SHALL answer `mods.inspect` and `mods.open` with error code `-32002`, without requesting any file, unless the requesting mod has a granted `open` permission whose host is `"*"` or the origin of the target mod file. The message SHALL name the origin and say to add it to `permissions.open` in `mod_conf.yaml`, or that the declared permission was not granted.

#### Scenario: Mod without the open permission
- **WHEN** a mod without a granted `open` permission sends `mods.inspect` with `{ "mod": "https://mods.example.net/clock/" }`
- **THEN** the response has an error with code `-32002` whose message names `https://mods.example.net` and `permissions.open`
- **AND** nothing is requested from `https://mods.example.net`

#### Scenario: Any site
- **WHEN** a mod with `open` granted for `"*"` sends `mods.inspect` for a mod at `https://mods.example.net/clock/mod_conf.yaml`
- **THEN** the mod file is requested and its metadata is returned

#### Scenario: Foreign mod declares open
- **WHEN** a mod from another origin that declares `open` for `"*"` sends `mods.open`
- **THEN** the response has an error with code `-32002` whose message says that the declared permission was not granted

### Requirement: Only the visible mod opens mods
The engine SHALL answer `mods.open` from a mod whose sandbox is not the visible one with error code `-32002`, and SHALL NOT open the link.

#### Scenario: Hidden mod tries to open a mod
- **WHEN** the mod explorer opened the mod viewer, and the hidden explorer then sends `mods.open`
- **THEN** the response has an error with code `-32002` whose message says that only the visible mod can open mods
- **AND** the mod viewer stays visible

### Requirement: Switched-off default mods are refused
The engine SHALL refuse a default mod that is switched off, whatever reference names it: `mods.inspect` and `mods.open` SHALL be answered with error code `-32003` and a message naming the mod, without requesting its file.

#### Scenario: Viewer switched off
- **WHEN** `mod_viewer` is switched off and a mod with `open` granted for `"*"` sends `mods.open` with `{ "mod": "./default_mods/mod_viewer/mod_conf.yaml" }`
- **THEN** the response has an error with code `-32003` whose message names `mod_viewer`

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

### Requirement: Relative paths in tiles are resolved
In the tiles the engine gives a mod, each metadata string that starts with `./` or `../` SHALL be replaced by the absolute URL it names, resolved against the tile's `source`. Strings inside lists and nested mappings SHALL be resolved too. Every other value SHALL be left as written: other strings, numbers, booleans, null and mapping keys. This applies to the mount context's `tiles`, including when a mod is mounted for a check.

#### Scenario: Image next to the tile
- **WHEN** a mod is opened with a collection whose tile `https://example.org/books/kallocain.md` has `image: "./cover.jpg"`
- **THEN** that tile's `metadata.image` in the context's `tiles` is `"https://example.org/books/cover.jpg"`

#### Scenario: Path to a parent folder
- **WHEN** the tile `https://example.org/books/kallocain.md` has `image: "../covers/kallocain.jpg"`
- **THEN** that tile's `metadata.image` in the context's `tiles` is `"https://example.org/covers/kallocain.jpg"`

#### Scenario: Strings in lists and nested mappings
- **WHEN** the tile `https://example.org/books/kallocain.md` has `gallery: ["./front.jpg", "./back.jpg"]` and `editions: [{ year: 1940, cover: "./first.jpg" }]`
- **THEN** its `gallery` is `["https://example.org/books/front.jpg", "https://example.org/books/back.jpg"]`
- **AND** its `editions` is `[{ year: 1940, cover: "https://example.org/books/first.jpg" }]`

#### Scenario: Strings without the marker are left as written
- **WHEN** the tile `https://example.org/books/kallocain.md` has `link: "/r/books"`, `file: "cover.jpg"`, `image: "https://upload.wikimedia.org/wikipedia/en/a/ab/KallocainCover.jpg"` and `title: "Kallocain"`
- **THEN** each of those values in the context's `tiles` is the same string as written

#### Scenario: Values that are not strings and keys are left as written
- **WHEN** the tile has `pages: 156`, `read: true`, `series: null` and a mapping `covers: { "./front.jpg": "./front.jpg" }`
- **THEN** `pages`, `read` and `series` are unchanged
- **AND** `covers` is `{ "./front.jpg": "https://example.org/books/front.jpg" }`

#### Scenario: Tile picked from the user's computer
- **WHEN** a tile picked from the user's computer at `file:///library/books/kallocain.md` has `image: "./cover.jpg"`
- **THEN** that tile's `metadata.image` in the context's `tiles` is `"file:///library/books/cover.jpg"`

#### Scenario: Mount check gets the resolved tiles
- **WHEN** a mod is checked with a collection whose tile `https://example.org/books/kallocain.md` has `image: "./cover.jpg"`
- **THEN** the mount context of the mount check and of each test case has that tile with `metadata.image` `"https://example.org/books/cover.jpg"`

#### Scenario: Tiles a test passes to mount are used as given
- **WHEN** a case in a mod's test file calls `mount({ tiles })` with a tile whose `metadata.image` is `"./cover.jpg"`
- **THEN** the mod is mounted with that tile's `metadata.image` still `"./cover.jpg"`

### Requirement: Only the tiles given to mods are resolved
Resolving relative paths SHALL change only the tiles the engine gives a mod. A loaded tile SHALL keep its metadata as written, the collection SHALL be validated against the metadata as written, after the mosaic's aliases when the mod was opened from a mosaic, and a tile's `body` SHALL stay exactly as written.

#### Scenario: Loaded tile keeps the path as written
- **WHEN** the tile `https://example.org/books/kallocain.md` with `image: "./cover.jpg"` is loaded
- **THEN** the loaded tile's `metadata.image` is `"./cover.jpg"`

#### Scenario: Body is not resolved
- **WHEN** a mod is opened with a collection whose tile has the body `![Cover](./cover.jpg)`
- **THEN** that tile's `body` in the context's `tiles` is `![Cover](./cover.jpg)`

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

### Requirement: Notification params are checked
The engine SHALL answer `ui.notify` with error code `-32602`, and add no message, when `message` is not a non-empty string of at most 1000 characters, when `level` is present but not `"info"`, `"warning"` or `"error"`, or when `source` is present but not a non-empty string of at most 1000 characters. The message SHALL name `ui.notify` and the field.

#### Scenario: Message too long
- **WHEN** a mod sends `ui.notify` with a message of 1001 characters
- **THEN** the response has an error with code `-32602` whose message names `ui.notify` and `message`

#### Scenario: Unknown level
- **WHEN** a mod sends `ui.notify` with `{ "message": "Saved", "level": "success" }`
- **THEN** the response has an error with code `-32602` whose message names `ui.notify` and `level`, and the sandbox has no new message

#### Scenario: Missing message
- **WHEN** a mod sends `ui.notify` with `{}`
- **THEN** the response has an error with code `-32602` whose message names `ui.notify` and `message`

### Requirement: Mods receive only collection issues
The `issues` of the mount context and of `tiles.changed` SHALL hold only the issues of loading and validating the collection, each with level `"warning"` or `"error"`. Notifications, from the app or from mods, and the other messages of the stage bar SHALL NOT be sent to mods.

#### Scenario: Loaded collection notification stays in the app
- **WHEN** a mod starts with a collection whose tiles all match its tile type
- **THEN** its mount context's `issues` is empty, while the stage bar has the notification that the collection was loaded

#### Scenario: Reload sends no notification
- **WHEN** the user presses "Reload tiles" for that mod
- **THEN** the `tiles.changed` event's `issues` has no item with level `"info"`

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

### Requirement: Collection inspection failures
When the collection file cannot be fetched or read, is not plain YAML, or has the wrong structure, the engine SHALL answer `collections.inspect` with error code `-32001` and the load error's message, which names the collection's source. A request whose `collection` is not a non-empty string SHALL be answered with error code `-32602`.

#### Scenario: Missing collection file
- **WHEN** a mod with `open` granted for the app's origin sends `collections.inspect` with `{ "collection": "./fixtures/tiles/missing.yaml" }`, which answers HTTP 404
- **THEN** the response has an error with code `-32001` whose message names `https://example.org/fixtures/tiles/missing.yaml` and `404`

#### Scenario: Collection without a tiles list
- **WHEN** a mod inspects a collection file with a `collection` mapping but no `tiles`
- **THEN** the response has an error with code `-32001` whose message says that `tiles` must be a list

#### Scenario: Missing collection param
- **WHEN** a mod sends `collections.inspect` with `{}`
- **THEN** the response has an error with code `-32602` whose message names `collections.inspect` and says that `collection` must be a non-empty string

### Requirement: Inspecting collections needs the open permission
The engine SHALL answer `collections.inspect` with error code `-32002`, without requesting any file, unless the requesting mod has a granted `open` permission whose host is `"*"` or the origin of the collection file. The message SHALL name the origin and say to add it to `permissions.open` in `mod_conf.yaml`, or that the declared permission was not granted. Inspecting a collection SHALL NOT show any dialog.

#### Scenario: Mod without the open permission
- **WHEN** a mod without a granted `open` permission sends `collections.inspect` with `{ "collection": "https://tiles.example.net/books.yaml" }`
- **THEN** the response has an error with code `-32002` whose message names `https://tiles.example.net` and `permissions.open`
- **AND** nothing is requested from `https://tiles.example.net`

#### Scenario: Any site
- **WHEN** a mod with `open` granted for `"*"` sends `collections.inspect` for `https://tiles.example.net/books.yaml`
- **THEN** the collection file is requested and its index is returned

#### Scenario: Foreign mod declares open
- **WHEN** a mod from another origin that declares `open` for `"*"`, without a remembered allow, sends `collections.inspect`
- **THEN** the response has an error with code `-32002` whose message says that the declared permission was not granted
- **AND** no dialog is shown

#### Scenario: Hidden mod inspects
- **WHEN** the collection explorer opened the collection viewer, and the hidden explorer sends `collections.inspect` for a collection it may reach
- **THEN** the index is returned

### Requirement: Open a mod in place of the requester
`mods.open` with `replace: true` SHALL open the link as `mods.open` does, but in place of the requesting sandbox, which the stage then closes (see `mod-stage`). The requesting mod SHALL be stopped and SHALL get no answer. `replace` absent or `false` SHALL open a new sandbox as before. The home mod shown at `#/` SHALL be answered with error code `-32002`, and nothing SHALL be opened.

#### Scenario: Viewer replaces itself
- **WHEN** the visible tile viewer sends `mods.open` with `{ "mod": "tile_viewer", "tile": "https://example.org/fixtures/tiles/books/kallocain.md", "replace": true }`
- **THEN** a tile viewer showing that tile is visible, and the requesting tile viewer's frame is no longer in the page

#### Scenario: Home mod cannot be replaced
- **WHEN** the Home section's mod at `#/` sends `mods.open` with `replace: true`
- **THEN** the response has an error with code `-32002` whose message says that the home mod cannot be replaced
- **AND** the home mod stays visible

#### Scenario: Hidden mod cannot replace itself
- **WHEN** a hidden mod sends `mods.open` with `replace: true`
- **THEN** the response has an error with code `-32002` whose message says that only the visible mod can open mods

### Requirement: A mosaic's config overrides the mod's config
For a mod opened from a mosaic, `context.config` SHALL be the mod's config merged with the mosaic's config. Where both have a mapping under the same key, the mappings SHALL be merged the same way, key by key. Any other mosaic value, a list, a string, a number, a boolean or `null`, SHALL replace the mod's value. Keys only the mod has SHALL keep the mod's values, and keys only the mosaic has SHALL be added. Neither file SHALL be changed.

#### Scenario: Nested override
- **WHEN** the mod's config is `{ map: { zoom: 2, center: [0, 0] }, markers: { color: "#3366cc" } }` and the mosaic's config is `{ map: { zoom: 3 } }`
- **THEN** `context.config` is `{ map: { zoom: 3, center: [0, 0] }, markers: { color: "#3366cc" } }`

#### Scenario: Lists are replaced
- **WHEN** the mod's config has `columns: [1, 2, 3]` and the mosaic's config has `columns: [4]`
- **THEN** `context.config.columns` is `[4]`

#### Scenario: Null replaces
- **WHEN** the mod's config has `legend: { show: true }` and the mosaic's config has `legend: null`
- **THEN** `context.config.legend` is `null`

#### Scenario: Inspecting the mod
- **WHEN** a mod that a mosaic overrides is inspected with `mods.inspect`
- **THEN** the result's `config` is the mod's own config

### Requirement: A mosaic's aliases rename tile fields
For a mod opened from a mosaic with `aliases`, the engine SHALL rename each tile's top-level metadata keys before validating the tiles against the mod's tile type. For each field of `aliases` that the metadata lacks, the first listed name the metadata has SHALL be renamed to the field, keeping its value and its place in the key order. A field the metadata already has SHALL be kept, and its listed names SHALL be left as written. The mod SHALL receive the renamed metadata, also in `tiles.changed`.

#### Scenario: Aliases rename tile fields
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

### Requirement: Inspect a mosaic
`mosaics.inspect` with `{ mosaic }`, where `mosaic` is a mosaic reference, SHALL read the mosaic file without requesting its mod, its collection or any tile, and return `source`, `title`, `description`, `mod` (the resolved address of the mod file), `collection` (the resolved address of the collection file, or `null`), `config` (the mosaic's own config), `aliases`, `permissions`, with the `granted` and `denied` lists the mosaic's `show` lines would get if it were opened without asking, and `content`, the mosaic file's text as read.

#### Scenario: Inspect a fixture mosaic
- **WHEN** a mod with `open` granted for `"*"` sends `mosaics.inspect` with `{ "mosaic": "./fixtures/mosaics/nobel_map" }`
- **THEN** the result's `source` is `https://example.org/fixtures/mosaics/nobel_map/mosaic.yaml`, and its `mod` and `collection` are resolved addresses
- **AND** only the mosaic file is requested

#### Scenario: Show lines of a mosaic from the app's origin
- **WHEN** a mosaic from the app's origin declares `show` for `https://covers.openlibrary.org` and is inspected
- **THEN** the result's `permissions.granted` holds that line and `permissions.denied` is empty

#### Scenario: Text of the file
- **WHEN** a mod inspects a mosaic file whose text has a comment line
- **THEN** the result's `content` is exactly the file's text, comment included

### Requirement: Mosaic inspection failures
When the mosaic file cannot be fetched or read, is not plain YAML or does not follow the mosaic file format, the engine SHALL answer `mosaics.inspect` with error code `-32001` and the load error's message. A request whose `mosaic` is not a non-empty string SHALL be answered with error code `-32602`.

#### Scenario: Missing mosaic
- **WHEN** a mod sends `mosaics.inspect` for a mosaic file that answers HTTP 404
- **THEN** the response has an error with code `-32001` whose message names the file's address and `404`

#### Scenario: Missing reference
- **WHEN** a mod sends `mosaics.inspect` with `{}`
- **THEN** the response has an error with code `-32602` whose message names `mosaics.inspect` and says that `mosaic` must be a non-empty string

### Requirement: Inspecting and opening mosaics need the open permission
The engine SHALL answer `mosaics.inspect` and `mosaics.open` with error code `-32002`, without requesting any file, unless the requesting mod has a granted `open` permission whose host is `"*"` or the origin of the mosaic file. The message SHALL name the origin and say to add it to `permissions.open` in `mod_conf.yaml`, or that the declared permission was not granted.

#### Scenario: Mod without the open permission
- **WHEN** a mod without a granted `open` permission sends `mosaics.inspect` with `{ "mosaic": "https://mosaics.example.net/maps/" }`
- **THEN** the response has an error with code `-32002` whose message names `https://mosaics.example.net` and `permissions.open`
- **AND** nothing is requested from `https://mosaics.example.net`

#### Scenario: The mosaic's mod is on another site
- **WHEN** a mod with `open` granted for `https://example.org` only sends `mosaics.open` for a mosaic at `https://example.org/m.yaml` whose mod is at `https://mods.example.net/clock/`
- **THEN** the response's result is `null` and the new sandbox opens that mod

### Requirement: Open a mosaic in a new sandbox
`mosaics.open` with `{ mosaic, params, replace }`, where `mosaic` is a mosaic reference, `params` an optional mapping of strings and `replace` an optional boolean, SHALL open the mosaic as if the user had followed its run link, with the requesting sandbox as its opener, and return `null` once the new sandbox is created. Its load failures SHALL belong to the new sandbox. Only the visible mod SHALL open mosaics.

#### Scenario: Open a fixture mosaic
- **WHEN** the visible mod sends `mosaics.open` with `{ "mosaic": "./fixtures/mosaics/nobel_map.yaml" }`
- **THEN** the response's result is `null`, the mosaic's mod is the visible mod, and the requester is hidden
- **AND** the app's address is a run link whose `mosaic` is `https://example.org/fixtures/mosaics/nobel_map.yaml`

#### Scenario: Missing mosaic file
- **WHEN** the visible mod sends `mosaics.open` for a mosaic file that answers HTTP 404
- **THEN** the response's result is `null`, and the new sandbox shows an error that names the file's address and `404`

#### Scenario: Hidden mod
- **WHEN** a mod whose sandbox is not the visible one sends `mosaics.open`
- **THEN** the response has an error with code `-32002` and nothing opens

### Requirement: Mosaic open params are checked
A `mosaics.open` request whose `mosaic` is not a non-empty string, whose `params` is present but not a mapping of strings or holds `mod`, `collection`, `tile`, `mosaic` or `sites`, or whose `replace` is present but not a boolean SHALL be answered with error code `-32602`, and nothing SHALL open.

#### Scenario: Reserved parameter
- **WHEN** a mod sends `mosaics.open` with `{ "mosaic": "./m.yaml", "params": { "mod": "x" } }`
- **THEN** the response has an error with code `-32602` whose message names `mosaics.open` and says that `params.mod` is reserved

#### Scenario: Missing reference
- **WHEN** a mod sends `mosaics.open` with `{ "params": {} }`
- **THEN** the response has an error with code `-32602` whose message names `mosaics.open` and says that `mosaic` must be a non-empty string

#### Scenario: Sites is a reserved parameter
- **WHEN** a mod sends `mosaics.open` with `{ "mosaic": "./m.yaml", "params": { "sites": "./n.yaml" } }`
- **THEN** the response has an error with code `-32602` whose message names `mosaics.open` and says that `params.sites` is reserved

### Requirement: Open a mosaic in place of the requester
`mosaics.open` with `replace: true` SHALL open the mosaic as `mods.open` with `replace: true` opens a mod: in place of the requesting sandbox, which the stage then closes, and with no answer to the requester. The Home mod shown at `#/` SHALL NOT be replaced.

#### Scenario: Replace the requester
- **WHEN** the visible mod sends `mosaics.open` with `{ "mosaic": "./fixtures/mosaics/nobel_map.yaml", "replace": true }`
- **THEN** the mosaic's mod is visible in the requester's history entry, and the requester is closed

#### Scenario: Home mod replacing itself
- **WHEN** the Home mod shown at `#/` sends `mosaics.open` with `replace: true`
- **THEN** the response has an error with code `-32002` whose message says that the home mod cannot be replaced, and nothing opens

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

#### Scenario: Stored user mod
- **WHEN** the user imported the folder `my_mod` with its `mod_conf.yaml`, and a mod sends `catalog.list`
- **THEN** the result's `mods` ends with that mod, with a `teselarium-browser:` `source`, `listedBy` `"user"`, `place` `"browser"` and the provenance of that import

### Requirement: Reading the catalog needs no permission
Any mod, visible or hidden, SHALL be answered `catalog.list` without any permission. Answering it SHALL request no file while "List the default mosaics of mods" is off, and only the catalog mods' mod files while it is on: no entrypoint, library, collection or mosaic file.

#### Scenario: Mod without permissions
- **WHEN** a mod that declares no permission sends `catalog.list`
- **THEN** the request resolves with the catalog and no file is requested

#### Scenario: Default mosaics need the mod files
- **WHEN** the switch is on and a mod sends `catalog.list`
- **THEN** each catalog mod's mod file is requested, and no `main.js` and no `mosaic.yaml` is requested

### Requirement: Catalog changed event
When "List the default mosaics of mods" changes, or the user catalog changes, the engine SHALL push `catalog.changed` to every running mod, visible or hidden, once, with the new catalog as its params, in the same form as the result of `catalog.list`. Each `catalog.list` answered after the change SHALL give the new catalog. No frame SHALL be reloaded.

#### Scenario: Switched on while a mod runs
- **WHEN** a mod runs and the user switches "List the default mosaics of mods" on
- **THEN** the mod receives `catalog.changed` once, whose `mosaics` hold the default mosaics, and no frame was reloaded
- **AND** a `catalog.list` the mod sends afterwards gives the same catalog

#### Scenario: Hidden mod
- **WHEN** the mosaic explorer is hidden behind a mosaic it opened, and the user switches the setting
- **THEN** the hidden explorer receives `catalog.changed` too

#### Scenario: Mosaic removed while a mod runs
- **WHEN** a mod runs hidden and the user removes a user mosaic through the mosaic viewer
- **THEN** the hidden mod receives `catalog.changed` once, whose `mosaics` no longer hold it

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

### Requirement: User catalog requests
The engine SHALL answer `userCatalog.import`, `userCatalog.update`, `userCatalog.add`, `userCatalog.export` and `userCatalog.remove` as `user-catalog` says, with `true` or `false`, and without any permission.

#### Scenario: Mod without permissions
- **WHEN** the visible mod declares no permission and sends `userCatalog.import`, and the user cancels
- **THEN** the import dialog was shown, and the request resolves with `false`

### Requirement: User catalog request params
`userCatalog.import` SHALL ignore its params. `userCatalog.update`, `userCatalog.export`, `userCatalog.remove` and `userCatalog.history` SHALL need `kind`, the entry's kind, and `entry`, a non-empty string. `userCatalog.add` SHALL take an optional `kind` and an optional `entry` that fills the dialog's field. `kind` SHALL be `"mod"`, `"mosaic"`, `"collection"` or `"tile"` where the method takes it: `update`, `export`, `remove` and `add` take all four. `entry` SHALL be resolved against the app's address as a reference of its kind, a mod as a mod reference and a tile as a tile location. A missing or wrong param, or a kind the method does not take, SHALL fail with `-32602`, naming the method and the param.

#### Scenario: Missing mosaic
- **WHEN** a mod sends `userCatalog.export` with no params
- **THEN** the response has an error with code `-32602` whose message is `userCatalog.export: "kind" must be one of "mod", "mosaic", "collection" or "tile"`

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

#### Scenario: Mod removed by folder
- **WHEN** the visible mod sends `userCatalog.remove` with `{ "kind": "mod", "entry": "https://mods.example.net/clock" }` while the user catalog holds that mod, added by URL
- **THEN** the reference is resolved to the `mod_conf.yaml` of that folder, and the confirmation names the mod

### Requirement: Validate a mosaic draft
`mosaics.validate` with `{ content, mosaic? }` SHALL validate `content`, the text of a mosaic file, as `mosaic-editing` says, with relative references resolved against `mosaic`, the address it will be saved at. It SHALL need the requester's `open` permission for the origins of the mod and the collection, as `mods.inspect` and `collections.inspect` do, and SHALL ask the user nothing. `content` SHALL be a non-empty string, otherwise `-32602`.

#### Scenario: Not allowed to open the mod's site
- **WHEN** a mod without an `open` permission for `https://mods.example.net` validates a draft whose mod is there
- **THEN** the response has an error with code `-32002` that says which `open` permission is missing

### Requirement: Validation result
`mosaics.validate` SHALL answer `{ errors, warnings, typeFields, collectionFields, tiles, draft }`: `errors` and `warnings` lists of `{ message, line }`, with `line` a 1-based number or `null`; `typeFields` a list of `{ name, required }`; `collectionFields` a sorted list of names; `tiles` `{ matching, total }`, or `null` without a collection or with errors; and `draft` (see "Draft fields in the validation").

#### Scenario: Valid draft
- **WHEN** the mosaic viewer sends `mosaics.validate` with the text and address of a valid mosaic file whose `mod` is written as a relative address, whose mod's tile type requires `title`, and whose aliases make every tile of its collection match
- **THEN** the result has no errors, `typeFields` holding `{ "name": "title", "required": true }`, and `tiles` with `matching` equal to `total`
- **AND** its `draft` has the file's `title`, and its `mod` as written in the file

### Requirement: Draft fields in the validation
The `draft` of `mosaics.validate`'s answer SHALL be the fields the draft holds as written, `{ title, description, mod, collection, config, aliases, show }`, each text `null` when it is missing or not a string, `config` the draft's own config or `{}`, `aliases` the fields that have a list of names, and `show` the lines with a string `host` and `reason`. It SHALL be `null` when the text cannot be read: a YAML error, or no `mosaic` mapping.

#### Scenario: Fields of a draft without a title
- **WHEN** a mod validates a draft whose `mosaic` mapping has a `mod` and no `title`
- **THEN** the result has an error for `title`, and its `draft` has `title` `null` and that `mod`

#### Scenario: Fields of a draft that does not parse
- **WHEN** a mod validates a draft with a YAML error
- **THEN** the result's `draft` is `null`

### Requirement: Edit a mosaic draft
`mosaics.edit` with `{ content, edits }` SHALL apply `edits` to `content` as `mosaic-editing`'s "Form edits keep the YAML" says, and answer `{ content }`, the new text. It SHALL need no permission and request no file. A draft that does not parse SHALL fail with `-32602` and the parse error.

#### Scenario: Title edit
- **WHEN** a mod sends `mosaics.edit` with a draft and `{ "edits": { "title": "Laureates, my way" } }`
- **THEN** the result's `content` differs from the draft only on the `title` line

### Requirement: Draft edits
`edits` SHALL be a mapping whose optional keys are `title` (a string), `description` (a string, or `null` to remove it), `mod` (a string), `collection` (a string, or `null` for none), `aliases` (a mapping of field names to lists of names) and `show` (a list of `{ host, reason }`). Any other key or value SHALL fail with `-32602`, naming `mosaics.edit` and the key.

#### Scenario: Unknown edit
- **WHEN** a mod sends `mosaics.edit` with `{ "edits": { "colour": "red" } }`
- **THEN** the response has an error with code `-32602` whose message names `mosaics.edit` and `edits.colour`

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

### Requirement: Stored media in the tiles given to mods
The tiles the engine gives a mod SHALL have the `media` key, and their stored media addresses SHALL name the frame's `blob:` URLs, as `browser-media` says. This SHALL hold for the mount context's `tiles`, including when a mod is mounted for a check, and for `tiles.changed`. A loaded tile SHALL keep its metadata as written.

#### Scenario: Stored cover in the mount context
- **WHEN** a mod is opened with a stored collection whose tile has `image: "./cover.jpg"`, stored next to it
- **THEN** that tile's `metadata.image` in the context's `tiles` is a `blob:` URL, and its `media` holds that URL with the stored address and `image/jpeg`

#### Scenario: Tiles a test passes to mount are used as given
- **WHEN** a case in a mod's test file calls `mount({ tiles })` with a tile without `media`
- **THEN** the mod is mounted with that tile as given, without `media`

### Requirement: Asset URLs
`engine.assetUrl(path)` SHALL answer, at once and without a request, the URL a mod loads its asset `path` from, a path relative to its mod file. For a stored mod it SHALL be the frame's `blob:` URL of that asset (see "Assets of a stored mod" in `mod-sandbox`); for any other mod, the absolute address `path` resolves to against the mod's source. A stored mod's path that names no delivered asset SHALL throw an error that names the path and the mod.

#### Scenario: Stored mod with an icon
- **WHEN** a stored mod with `icon.svg` in its folder calls `engine.assetUrl("./icon.svg")`
- **THEN** the answer is a `blob:` URL that shows the stored icon

#### Scenario: Mod from a site
- **WHEN** the mod at `https://mods.example.net/clock/mod_conf.yaml` calls `engine.assetUrl("./icon.svg")`
- **THEN** the answer is `https://mods.example.net/clock/icon.svg`

#### Scenario: Missing asset
- **WHEN** a stored mod calls `engine.assetUrl("./missing.png")`, which its folder does not hold
- **THEN** the call throws an error that names `./missing.png` and the mod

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
