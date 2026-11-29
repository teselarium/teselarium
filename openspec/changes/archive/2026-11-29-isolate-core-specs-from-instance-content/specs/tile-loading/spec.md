# Spec Delta

## MODIFIED Requirements

### Requirement: Loaded tiles are independent plain data
The system SHALL return a tile that contains no class instances or functions and does not share objects with any other loaded tile. Changing one loaded tile SHALL NOT change another tile, even one loaded from the same file.

#### Scenario: Structured clone of a tile
- **WHEN** a fixture tile is loaded and a structured clone of it is made
- **THEN** the clone deep-equals the tile

#### Scenario: Same file loaded twice
- **WHEN** the same file is loaded twice and the first tile's metadata.title is changed
- **THEN** the second tile's metadata.title still has the value from the file
