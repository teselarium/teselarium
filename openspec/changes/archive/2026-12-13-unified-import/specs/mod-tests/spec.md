# Spec Delta

## MODIFIED Requirements

### Requirement: Scripted catalog
The answer to `catalog.list` SHALL be a mapping whose optional `mods`, `collections`, `tiles` and `mosaics` are lists of entries with a non-empty string `source`, an optional `listedBy` that is `"instance"`, `"default"` or `"user"`, an optional `place` that is `"remote"` or `"browser"`, and an optional `provenance` that is `null` or a mapping with a non-empty string `addedAt`, `folder`, `path`, `updatedAt` and `copiedFrom` each a string or `null`, `null` when missing, and an optional boolean `changedSinceExport`, `false` when missing. A mosaic entry may also have an optional `defaultOf` that is `null` or `{ source, title }` with non-empty strings. A missing list SHALL be empty. A missing `listedBy` SHALL be `"default"` for a mosaic with a `defaultOf`, `"user"` for an entry with a `provenance`, and `"instance"` otherwise. A missing `place` SHALL be `"browser"` for a `teselarium-browser:` source and `"remote"` otherwise. A missing `defaultOf` or `provenance` SHALL be `null`. The request SHALL resolve with the catalog in that complete form. Any other value SHALL make `answer` throw.

#### Scenario: Fixture catalog
- **WHEN** a case calls `answer("catalog.list", { "mods": [{ "source": "./default_mods/mod_explorer/fixtures/listed_mod" }] })` and the mod then sends `catalog.list`
- **THEN** the request resolves with that mod entry, with `listedBy` `"instance"`, `place` `"remote"` and `provenance` `null`, empty `collections`, empty `tiles` and empty `mosaics`, and nothing is requested

#### Scenario: Wrong catalog
- **WHEN** a case calls `answer("catalog.list", { "mods": ["./listed_mod"] })`
- **THEN** the call throws an error that says the answer to `catalog.list` must be a catalog and names `mods`

#### Scenario: Fixture user mosaic
- **WHEN** a case answers `catalog.list` with a mosaic whose `source` is `teselarium-browser:///fixture/nobel_map.yaml` and whose `provenance` has the folder `my-mosaics`
- **THEN** the request resolves with that mosaic, with `listedBy` `"user"`, `place` `"browser"` and `defaultOf` `null`, and its `provenance` has `changedSinceExport` `false` and `copiedFrom` `null`

#### Scenario: Wrong mark
- **WHEN** a case answers `catalog.list` with a mosaic whose `place` is `"disk"`
- **THEN** the call throws an error that says the answer to `catalog.list` must be a catalog and names `mosaics[0].place`

#### Scenario: Fixture user collection
- **WHEN** a case answers `catalog.list` with a collection whose `source` is `teselarium-browser:///fixture/laureates/collection.yaml` and whose `provenance` has the folder `laureates`
- **THEN** the request resolves with that collection, with `listedBy` `"user"` and `place` `"browser"`

#### Scenario: Fixture user mod
- **WHEN** a case answers `catalog.list` with a mod whose `source` is `teselarium-browser:///fixture/my_mod/mod_conf.yaml` and whose `provenance` has the folder `my_mod`
- **THEN** the request resolves with that mod, with `listedBy` `"user"` and `place` `"browser"`
