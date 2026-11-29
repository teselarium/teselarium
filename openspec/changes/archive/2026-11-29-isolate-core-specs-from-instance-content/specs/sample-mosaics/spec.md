# Spec Delta

## ADDED Requirements

### Requirement: Samples in the vanilla catalog
The vanilla instance catalog SHALL list, as `mods`, the sample book list, flashcards and country map mods; as `collections`, the sample collection of Nobel Prize in Literature laureates, then the sample collection of their books; and as `mosaics`, `./samples/mosaics/nobel_books_list.yaml`, then `./samples/mosaics/nobel_laureates_map.yaml`, then `./samples/mosaics/flashcards_literature_laureates.yaml`.

#### Scenario: Vanilla lists the samples
- **WHEN** the vanilla app starts
- **THEN** the catalog's mods are Book List, Flashcards and Country Map, in that order, its collections are the laureates and then their books, and its mosaics are "Books by Nobel laureates", "Nobel laureates on the map" and then "Flashcards: Nobel Prize in Literature laureates"

#### Scenario: No sample default mosaic
- **WHEN** the vanilla app starts with "List the default mosaics of mods" off
- **THEN** the catalog's mosaics hold neither `samples/mods/book_list/mosaic.yaml`, `samples/mods/flashcards/mosaic.yaml` nor `samples/mods/country_map/mosaic.yaml`
