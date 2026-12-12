# Spec Delta

## MODIFIED Requirements

### Requirement: The catalog and its parts
The app SHALL have one catalog: four ordered lists, `mods`, `collections`, `tiles` and `mosaics`, of resolved addresses. Its mods SHALL be those of the instance catalog, in its order. Its collections SHALL be those of the instance catalog, in its order, followed by the user catalog's collections. Its tiles SHALL be the user catalog's tiles. Its mosaics SHALL be those of the instance catalog, in its order, followed by the default mosaics while "List the default mosaics of mods" is on (see "Default mosaics join the catalog's mosaics"), followed by the user catalog's mosaics (see "The user catalog joins the catalog's mosaics").

#### Scenario: Vanilla catalog with the switch off
- **WHEN** the vanilla app starts with "List the default mosaics of mods" off and an empty user catalog
- **THEN** the catalog's mods, collections and mosaics are exactly those of the vanilla instance catalog, in its order, and its tiles are empty

#### Scenario: Vanilla catalog with the switch on
- **WHEN** "List the default mosaics of mods" is on in the vanilla app, with an empty user catalog
- **THEN** the catalog's mods and collections are those of the instance catalog, and its mosaics are the instance catalog's mosaics followed by the default mosaics

#### Scenario: With user mosaics
- **WHEN** the switch is on and the user catalog holds a stored mosaic and a remote one
- **THEN** the catalog's mosaics are the instance catalog's mosaics, then the default mosaics, then the stored mosaic and the remote one, in the order they were added

### Requirement: Who listed an entry and where it lives
Each entry of the catalog SHALL tell who listed it: `"instance"` for an entry of the instance catalog, `"default"` for a default mosaic, or `"user"` for a user catalog entry. It SHALL also tell where its file lives: `"browser"` for a `teselarium-browser:` address, or `"remote"` for any other address.

#### Scenario: Marks of the vanilla catalog with a user mosaic
- **WHEN** the switch is on and the user imported a mosaic
- **THEN** the instance catalog's mosaics are listed by the instance and remote, the default mosaics by default and remote, and the imported mosaic by the user and in the browser

#### Scenario: Marks of user collections and tiles
- **WHEN** the user imported a collection with its tiles, and added a collection by URL
- **THEN** the imported collection and its tiles are listed by the user and in the browser, and the added collection by the user and remote

## ADDED Requirements

### Requirement: The user catalog joins the catalog's collections and tiles
The catalog's collections SHALL end with the user catalog's collections, and its tiles SHALL be the user catalog's tiles, each in the order they were added. A user collection whose address an instance collection already has SHALL appear once, at the instance catalog's place, and SHALL stay in the user catalog.

#### Scenario: Collection imported and added
- **WHEN** the user imports a collection, then adds another one by URL
- **THEN** the catalog's collections are the instance catalog's, then the imported one, then the added one

#### Scenario: Instance collection added by the user
- **WHEN** the user adds by URL the address of a collection the instance catalog lists
- **THEN** the add dialog says that the catalog already lists this collection, and the catalog lists it once
