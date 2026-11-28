# Spec Delta

## MODIFIED Requirements

### Requirement: Mod and collection resolve against the mosaic file
The system SHALL resolve the mosaic's `mod` and `collection` against the mosaic file's location, not against the base URL. `mod` SHALL follow the mod reference rules, so a default mod name stays a default mod name. `collection` SHALL follow the collection reference rules. The loaded mosaic SHALL carry `mod` as the resolved address of the mod file and `collection` as the resolved address of the collection file, or `null`.

#### Scenario: Paths next to the mosaic
- **WHEN** the mosaic `https://example.org/library/mosaics/notes.yaml` has `mod: "../mods/notes"` and `collection: "../tiles/notes"`
- **THEN** its `mod` is `https://example.org/library/mods/notes/mod_conf.yaml`
- **AND** its `collection` is `https://example.org/library/tiles/notes/collection.yaml`

#### Scenario: Default mod name
- **WHEN** a mosaic has `mod: "collection_viewer"` and the default mods folder is `https://example.org/default_mods/`
- **THEN** its `mod` is `https://example.org/default_mods/collection_viewer/mod_conf.yaml`
