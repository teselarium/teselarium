# Spec Delta

## MODIFIED Requirements

### Requirement: A validator can be reused
The system SHALL let one tile validator check any number of tiles, in any order, and the result for a tile SHALL NOT depend on the tiles checked before it.

#### Scenario: Matching tile after a tile that does not match
- **WHEN** a tile without `country` is validated with the book validator, and then the Kallocain fixture tile is validated with the same validator
- **THEN** the first validation fails and the second returns `"book"`

#### Scenario: Two errors from one validator
- **WHEN** a tile without `country` and then a tile without `title` are validated with the same book validator
- **THEN** the first error mentions `country` and not `title`
- **AND** the second error mentions `title` and not `country`
