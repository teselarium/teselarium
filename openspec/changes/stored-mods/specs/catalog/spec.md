# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: The user catalog joins the catalog's mods
The catalog's mods SHALL end with the user catalog's mods, in the order they were added. A user mod whose address an instance mod already has SHALL appear once, at the instance catalog's place. A user mod's default mosaic SHALL join the default mosaics while "List the default mosaics of mods" is on, as an instance mod's does.

#### Scenario: Default mosaic of an imported mod
- **WHEN** the user imported a mod that declares a default mosaic, and the switch is on
- **THEN** the catalog's default mosaics end with that mod's default mosaic, marked with the mod's title

#### Scenario: Default mosaic of an imported mod with the switch off
- **WHEN** the user imported a mod that declares a default mosaic, and the switch is off
- **THEN** the catalog's mosaics do not hold that default mosaic, since it is one of the mod's files and not a user catalog entry
