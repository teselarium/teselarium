# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
