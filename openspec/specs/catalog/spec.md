# catalog Specification

## Purpose

Gives the app one catalog of the mods, collections and mosaics it offers, built from the instance catalog that the instantiation sets and the default mosaics of its mods, so the explorers, the stage bar and every mod list the same things from one place.

## Requirements

### Requirement: The catalog and its parts
The app SHALL have one catalog: four ordered lists, `mods`, `collections`, `tiles` and `mosaics`, of resolved addresses. Its mods SHALL be those of the instance catalog, in its order, followed by the user catalog's mods. Its collections SHALL be those of the instance catalog, in its order, followed by the user catalog's collections. Its tiles SHALL be the user catalog's tiles. Its mosaics SHALL be those of the instance catalog, in its order, followed by the default mosaics while "List the default mosaics of mods" is on (see "Default mosaics join the catalog's mosaics"), followed by the user catalog's mosaics (see "The user catalog joins the catalog's mosaics").

#### Scenario: Vanilla catalog with the switch off
- **WHEN** the vanilla app starts with "List the default mosaics of mods" off and an empty user catalog
- **THEN** the catalog's mods, collections and mosaics are exactly those of the vanilla instance catalog, in its order, and its tiles are empty

#### Scenario: Vanilla catalog with the switch on
- **WHEN** "List the default mosaics of mods" is on in the vanilla app, with an empty user catalog
- **THEN** the catalog's mods and collections are those of the instance catalog, and its mosaics are the instance catalog's mosaics followed by the default mosaics

#### Scenario: With user mosaics
- **WHEN** the switch is on and the user catalog holds a stored mosaic and a remote one
- **THEN** the catalog's mosaics are the instance catalog's mosaics, then the default mosaics, then the stored mosaic and the remote one, in the order they were added

#### Scenario: With a user mod
- **WHEN** the user imported a mod
- **THEN** the catalog's mods are the instance catalog's mods, then the imported mod

### Requirement: The instance catalog
The instantiation SHALL set the instance catalog: three ordered lists of references, `mods` (mod references), `collections` (collection references) and `mosaics` (mosaic references). Each entry SHALL be resolved against the app's address with the rules of its kind, so a default mod name stays a default mod name and a collection folder means the `collection.yaml` in it.

#### Scenario: Entries are resolved by kind
- **WHEN** the app at `https://example.org/` has an instance catalog whose `mods` lists `./mods/notes`, whose `collections` lists `./tiles/notes` and whose `mosaics` lists `./mosaics/notes.yaml`
- **THEN** the catalog holds the mod `https://example.org/mods/notes/mod_conf.yaml`, the collection `https://example.org/tiles/notes/collection.yaml` and the mosaic `https://example.org/mosaics/notes.yaml`

#### Scenario: Default mod name
- **WHEN** the instance catalog's `mods` lists `tile_viewer`
- **THEN** the catalog holds the mod file of `tile_viewer` in the default mods folder

### Requirement: The instance catalog is checked at start
When an entry of the instance catalog is not a non-empty string, cannot be resolved, or resolves to the same file as an earlier entry of the same list, the app SHALL NOT start. It SHALL report an error that names the instance catalog, the list, the entry as written and the reason, under a title that says the instance catalog is invalid, as for an invalid section registry.

#### Scenario: Two references to one mod
- **WHEN** the app starts with an instance catalog whose `mods` lists `./mods/notes` and `./mods/notes/mod_conf.yaml`
- **THEN** the app does not render the sidebar or the stage, and reports, under the title "The app cannot start: the instance catalog is invalid", an error that starts with `Instance catalog mods:`, names `./mods/notes/mod_conf.yaml` and says it repeats an earlier entry

#### Scenario: Empty entry
- **WHEN** the app starts with an instance catalog whose `collections` lists `""`
- **THEN** the app does not start, and reports an error that starts with `Instance catalog collections:` and says the entry is empty

### Requirement: Switched-off default mods are left out
An instance catalog mod entry that names a default mod switched off by the instantiation SHALL be left out of the catalog, whatever reference names it, and SHALL NOT stop the app.

#### Scenario: Switched-off tile viewer
- **WHEN** the instance catalog's `mods` lists `tile_viewer` and `./mods/notes`, and `tile_viewer` is switched off
- **THEN** the catalog's mods hold only the notes mod

### Requirement: Vanilla instance catalog
The vanilla instance catalog SHALL list the mods, collections and mosaics of the shipped samples (see "Samples in the vanilla catalog" in `sample-mosaics`). It SHALL list no default mod, no fixture, no collection of a mod and no default mosaic.

#### Scenario: Vanilla lists
- **WHEN** the vanilla app starts
- **THEN** every mod, collection and mosaic of the catalog is a file under `samples/`, and none is a default mod, a fixture or a mod's collection

#### Scenario: No default mosaic listed
- **WHEN** the vanilla app starts with "List the default mosaics of mods" off
- **THEN** the catalog's mosaics hold no default mosaic of the catalog's mods

### Requirement: Default mosaics join the catalog's mosaics
While "List the default mosaics of mods" is on, the catalog's mosaics SHALL also hold the default mosaic of each catalog mod that declares one, after the instance catalog's mosaics, in the order of the mods. Each SHALL be marked with its mod's source and title. A mod whose mod file cannot be loaded SHALL add nothing, and SHALL NOT stop the catalog from being read.

#### Scenario: Vanilla default mosaics
- **WHEN** "List the default mosaics of mods" is on in the vanilla app
- **THEN** the catalog's mosaics are the instance catalog's mosaics, then the default mosaic of each catalog mod that declares one, in the order of the mods, each marked with its mod's title

#### Scenario: Mod that cannot be loaded
- **WHEN** the switch is on and the instance catalog's `mods` lists a mod whose mod file answers HTTP 404, then a mod with a default mosaic
- **THEN** the catalog's mosaics end with that mod's default mosaic, and nothing for the missing mod

### Requirement: A default mosaic is listed once
A default mosaic that the instance catalog's `mosaics` already lists, or that an earlier mod already added, SHALL appear once, at its first place. A default mosaic at the place of an instance catalog entry SHALL NOT be marked with a mod.

#### Scenario: Default mosaic also in the instance catalog
- **WHEN** the switch is on and the instance catalog's `mosaics` lists the default mosaic of a mod, and its `mods` lists that mod
- **THEN** the catalog's mosaics hold that mosaic once, at the instance catalog's place, without a mod mark

### Requirement: The user catalog joins the catalog's mosaics
The catalog's mosaics SHALL end with the user catalog's mosaics, in the order they were added (see `user-catalog`). A user mosaic whose address an earlier mosaic of the catalog already has SHALL appear once, at its earlier place, and SHALL stay in the user catalog.

#### Scenario: Default mosaic also added by the user
- **WHEN** the user added a catalog mod's default mosaic by URL while the switch was off, and then switches it on
- **THEN** the catalog's mosaics hold that mosaic once, at the default mosaics' place, marked as a default mosaic
- **AND** once the switch is off again, the catalog lists it at the user catalog's place, marked as listed by the user

### Requirement: Who listed an entry and where it lives
Each entry of the catalog SHALL tell who listed it: `"instance"` for an entry of the instance catalog, `"default"` for a default mosaic, or `"user"` for a user catalog entry. It SHALL also tell where its file lives: `"browser"` for a `teselarium-browser:` address, or `"remote"` for any other address.

#### Scenario: Marks of the vanilla catalog with a user mosaic
- **WHEN** the switch is on and the user imported a mosaic
- **THEN** the instance catalog's mosaics are listed by the instance and remote, the default mosaics by default and remote, and the imported mosaic by the user and in the browser

#### Scenario: Marks of user collections and tiles
- **WHEN** the user imported a collection with its tiles, and added a collection by URL
- **THEN** the imported collection and its tiles are listed by the user and in the browser, and the added collection by the user and remote

### Requirement: The user catalog joins the catalog's collections and tiles
The catalog's collections SHALL end with the user catalog's collections, and its tiles SHALL be the user catalog's tiles, each in the order they were added. A user collection whose address an instance collection already has SHALL appear once, at the instance catalog's place, and SHALL stay in the user catalog.

#### Scenario: Collection imported and added
- **WHEN** the user imports a collection, then adds another one by URL
- **THEN** the catalog's collections are the instance catalog's, then the imported one, then the added one

#### Scenario: Instance collection added by the user
- **WHEN** the user adds by URL the address of a collection the instance catalog lists
- **THEN** the add dialog says that the catalog already lists this collection, and the catalog lists it once

### Requirement: The user catalog joins the catalog's mods
The catalog's mods SHALL end with the user catalog's mods, in the order they were added. A user mod whose address an instance mod already has SHALL appear once, at the instance catalog's place. A user mod's default mosaic SHALL join the default mosaics while "List the default mosaics of mods" is on, as an instance mod's does.

#### Scenario: Default mosaic of an imported mod
- **WHEN** the user imported a mod that declares a default mosaic, and the switch is on
- **THEN** the catalog's default mosaics end with that mod's default mosaic, marked with the mod's title

#### Scenario: Default mosaic of an imported mod with the switch off
- **WHEN** the user imported a mod that declares a default mosaic, and the switch is off
- **THEN** the catalog's mosaics do not hold that default mosaic, since it is one of the mod's files and not a user catalog entry
