# Spec Delta

## MODIFIED Requirements

### Requirement: Hints of a draft
Validating a draft SHALL also report the hints for its aliases: the tile type's fields, each marked required or optional, the field names the collection's tiles use, and how many of the collection's tiles match the tile type after the draft's aliases, out of how many. Without a collection, or when the draft does not parse, there SHALL be no count.

#### Scenario: Laureates on the map
- **WHEN** a draft pairs a mod whose tile type requires `title` and `country` with a collection whose tiles have `name` and `birth_country`, and has the aliases `title ← name` and `country ← birth_country`
- **THEN** validating it reports no error, the tile type's fields `title` and `country` as required, the collection's field names including `name` and `birth_country`, and every tile matching

### Requirement: Saving a new mosaic
Saving a new draft SHALL store it as a new user catalog entry with a root of its own (see `browser-files`), as a single file named after its title in lower case, with letters, digits and underscores, followed by `.yaml`, or `mosaic.yaml` when nothing is left. Its provenance SHALL have no folder, that path, and the address it was copied from, if any.

#### Scenario: Saved from a copy
- **WHEN** the user edits a copy of `https://example.org/mosaics/notes.yaml`, titled "Laureates, my way", and saves
- **THEN** the catalog lists a stored mosaic at `teselarium-browser:///<root>/laureates_my_way.yaml`, listed by the user, copied from that address

### Requirement: Copies have absolute references
Starting a copy of a mosaic SHALL rewrite its relative `mod` and `collection` as the absolute addresses they resolve to from the original, with the form's comment-keeping edits, and keep everything else.

#### Scenario: Copy of a sample mosaic
- **WHEN** the user starts a copy of `https://example.org/mosaics/notes.yaml`, whose `mod` is `../mods/notes`
- **THEN** the draft's `mod` is `https://example.org/mods/notes`, and its `config` and `permissions` are as in the original

### Requirement: A mosaic from a combination
Starting a mosaic from an unsaved combination SHALL make a new draft titled after the combination (see "Title of a mosaic from a combination"), with the combination's mod and collection as absolute addresses, or no collection for "None", and the `show` lines of its `sites` mosaic, if it has one. A combination opened with a tile SHALL NOT start one.

#### Scenario: Flashcards with the laureates' books
- **WHEN** the user starts a mosaic from a mod with a collection, opened with the `sites` of a mosaic with four `show` lines
- **THEN** the draft names those mod and collection addresses, and holds that mosaic's four `show` lines

### Requirement: Title of a mosaic from a combination
A draft started from a combination SHALL be titled with its mod's title and its collection's title as `<mod> + <collection>`, or the mod's title alone for "None". When either title cannot be read, it SHALL be titled "Untitled mosaic".

#### Scenario: Titled after the laureates' books
- **WHEN** the user starts a mosaic from a mod titled `Notes` with a collection titled `Three items`
- **THEN** the draft is titled "Notes + Three items"

#### Scenario: Title that cannot be read
- **WHEN** the user starts a mosaic from a combination whose collection answers HTTP 404
- **THEN** the draft is titled "Untitled mosaic"
