# Spec Delta

## MODIFIED Requirements

### Requirement: One mod, one source
All the references to one mod file SHALL give the same `source`, so the mod keeps one identity whatever reference names it.

#### Scenario: One mod, one source
- **WHEN** the book list fixture mod is loaded once as `./fixtures/mods/book_list`, once as `./fixtures/mods/book_list/` and once as `./fixtures/mods/book_list/mod_conf.yaml`, with base URL `https://example.org/`
- **THEN** the three loaded mods have the same source

### Requirement: Mod file format
A mod file SHALL have a `mod` mapping with non-empty string `title`, `version` and `entrypoint`. `description` SHALL be an optional string, defaulting to `""`. `type_path` and `default_mosaic` SHALL be optional non-empty strings. `config` SHALL be an optional mapping, defaulting to an empty mapping. Other keys SHALL be ignored, `name` and `sample_collection` included.

#### Scenario: Minimal mod file
- **WHEN** a mod file has only `title: "Minimal"`, `version: "0.1.0"` and `entrypoint: "./main.js"` under `mod`
- **THEN** the loaded mod has title `"Minimal"`, description `""`, `typeSource` `null`, `defaultMosaic` `null`, config `{}` and no permissions

#### Scenario: Unknown keys are ignored
- **WHEN** a mod file has an extra key `author: "Alice"` under `mod`
- **THEN** the mod loads and the loaded mod has no `author` property

#### Scenario: Former keys are ignored
- **WHEN** a mod file has `name: "book_list"` and `sample_collection: "./books.yaml"` besides its `title`
- **THEN** the mod loads, the loaded mod has no `name`, its `defaultMosaic` is `null`, and `./books.yaml` is not requested

#### Scenario: Config is kept as plain data
- **WHEN** the book list fixture mod is loaded
- **THEN** the loaded mod's `config` deep-equals the `config` mapping of its mod file

### Requirement: Permission declarations
`permissions` SHALL be an optional mapping whose keys are among `show`, `connect`, `embed`, `code` and `open`. Each SHALL be a list of mappings with a non-empty string `host` and a non-empty string `reason`. The loaded mod's `permissions` SHALL be a list of `{ category, host, reason }`, in the order `show`, `connect`, `embed`, `code`, `open`, then in the order of the entries.

#### Scenario: Sample show permission
- **WHEN** the book list fixture mod, at `https://example.org/fixtures/mods/book_list/`, is loaded
- **THEN** its permissions are exactly one entry with category `"show"`, host `"https://upload.wikimedia.org"` and reason `"Shows the book covers"`

#### Scenario: Several categories keep their order
- **WHEN** a mod file declares one `code` entry and then one `show` entry
- **THEN** the loaded mod's permissions list the `show` entry first and the `code` entry second

#### Scenario: Unknown category
- **WHEN** a mod file declares `permissions: { shows: [...] }`
- **THEN** loading fails with a mod format error whose message names `shows` and the five allowed categories

#### Scenario: Missing reason
- **WHEN** a `connect` entry has a `host` and no `reason`
- **THEN** loading fails with a mod format error whose message says that `reason` must be a non-empty string

### Requirement: Loaded mods are plain data
A loaded mod SHALL contain only plain data (strings, numbers, booleans, null, lists and mappings), and two loads of the same mod SHALL not share objects.

#### Scenario: Structured clone of a loaded mod
- **WHEN** the book list fixture mod is loaded and a structured clone of it is made
- **THEN** the clone deep-equals the loaded mod

#### Scenario: Independent loads
- **WHEN** the book list fixture mod is loaded twice and the first result's `config` is changed
- **THEN** the second result's `config` is unchanged
