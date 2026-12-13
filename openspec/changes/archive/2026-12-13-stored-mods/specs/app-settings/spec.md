# Spec Delta

## MODIFIED Requirements

### Requirement: Your catalog in Settings
The Catalog group SHALL say how many mods, mosaics, collections and tiles you added, how many of them are stored in this browser, and whether the browser keeps them persistently or may clear them when space runs low (see `browser-files`). A kind you added none of SHALL NOT be counted. While any entry is added, it SHALL have a "Remove all" button that removes them after a confirmation (see "Remove all" in `user-catalog`), without reloading any frame.

#### Scenario: Count after importing
- **WHEN** the user imported two mosaics and added one by URL, the browser keeps the storage persistently, and the user opens `#/settings`
- **THEN** the Catalog group says that you added 3 mosaics, 2 of them stored in this browser, that the browser keeps them, and shows "Remove all"

#### Scenario: Count of every kind
- **WHEN** the user imported a mod, a mosaic, a collection and its 12 tiles, and opens `#/settings`
- **THEN** the Catalog group says that you added 1 mod, 1 mosaic, 1 collection and 12 tiles, all stored in this browser

#### Scenario: Not kept persistently
- **WHEN** the browser did not agree to keep the storage and the user opens `#/settings`
- **THEN** the Catalog group says that the browser may clear the stored entries when space runs low, and suggests exporting them

#### Scenario: On a phone
- **WHEN** the user opens `#/settings` on a 360×740 viewport with mods, mosaics, collections and tiles added
- **THEN** the counts wrap within the group, "Remove all" is at least 32px tall, and the page does not scroll sideways
