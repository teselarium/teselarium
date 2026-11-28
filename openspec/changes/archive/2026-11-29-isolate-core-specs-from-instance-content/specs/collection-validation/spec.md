# Spec Delta

## MODIFIED Requirements

### Requirement: Validate every tile of a collection
The system SHALL validate each tile of a tile collection with a tile validator and return a new tile collection with the same `source`, `name` and `description`, and the same tiles in the same order.

#### Scenario: Validate the sample collection
- **WHEN** the books fixture collection loaded from `fixtures/tiles/books_collection.yaml` is validated with the validator built from `fixtures/types/book.md`
- **THEN** the result has the collection's source, name and description
- **AND** tiles has the three tiles in the same order, each with types `["book"]`
- **AND** issues is an empty list

#### Scenario: Collection without tiles
- **WHEN** a collection with no tiles and no issues is validated
- **THEN** the result has no tiles and no issues

### Requirement: Validation is idempotent
The system SHALL return, when it validates its own result again with the same validator, a collection that deep-equals that result. It SHALL NOT add a type name a tile already has, nor an issue equal to an existing one (same level, source and message).

#### Scenario: Validate the sample collection twice
- **WHEN** the books fixture collection is validated with the book validator, and the result is validated again with the same validator
- **THEN** the second result deep-equals the first, and each tile's types is `["book"]`

#### Scenario: Tile that does not match, validated twice
- **WHEN** a collection with one tile without `country` is validated with the book validator, and the result is validated again with a validator built again from the same type file
- **THEN** the second result has exactly one warning for that tile

### Requirement: Validate with several tile types
The system SHALL let a collection be validated with several validators in turn. Each validator SHALL add its own type name to the tiles that match it, and its own warning to the tiles that do not.

#### Scenario: Two types that match
- **WHEN** the books fixture collection is validated with the book validator, and the result is validated with a validator whose `simple_event` type requires only `title` and `date`
- **THEN** each tile's types is `["book", "simple_event"]`

#### Scenario: Two types that do not match
- **WHEN** a collection with one tile without `country` is validated with the book validator, and the result is validated with a validator whose `country_location` type requires `title` and `country`
- **THEN** that tile's types is `[]`
- **AND** issues has two warnings, the first mentioning `book` and the second mentioning `country_location`

### Requirement: The input collection is not changed
The system SHALL leave the collection it validates unchanged, and SHALL return a collection that does not share objects with it. The result SHALL be plain data.

#### Scenario: Input unchanged
- **WHEN** the books fixture collection is validated with the book validator
- **THEN** the input collection deep-equals a copy taken before validation, and its tiles still have types `[]`

#### Scenario: Result independent of the input
- **WHEN** the books fixture collection is validated and the first tile of the result has its metadata.title changed
- **THEN** the first tile of the input collection still has its original metadata.title

#### Scenario: Structured clone of the result
- **WHEN** the books fixture collection is validated and a structured clone of the result is made
- **THEN** the clone deep-equals the result
