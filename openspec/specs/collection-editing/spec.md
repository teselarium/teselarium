# collection-editing Specification

## Purpose

Lets users make and change their own tile collections in the app: drafts of collection files, their validation, edits that keep the file's YAML, the save confirmation, copies and the history of each stored collection.

## Requirements

### Requirement: A draft is the collection file's text
A collection draft SHALL be the full text of a collection file, with the address it will be saved at, or none for a new collection. Relative tile paths in a draft SHALL resolve against that address. In a new collection, a relative tile `path` SHALL be an error that asks for an absolute `url`.

#### Scenario: Relative tile in a new collection
- **WHEN** a new draft lists `path: "./tiles/a.md"`
- **THEN** validating it reports an error that says the entry must be an absolute `url` in a new collection

### Requirement: Validating a collection draft
Validating a collection draft SHALL report, without asking the user or requesting any tile, the YAML and format errors of the collection loader, each with its line when it has one, and the entry issues of its index as errors or warnings, with the line of their entry.

#### Scenario: Entry with both path and url
- **WHEN** a draft's second tile entry, at line 7, has both `path` and `url`
- **THEN** validating it reports an error that mentions entry 2, at line 7, and no tile is requested

#### Scenario: YAML that does not parse
- **WHEN** a draft's line 3 has a tab where YAML needs spaces
- **THEN** validating it reports one error at line 3

### Requirement: Fields of a collection draft
Validating a collection draft SHALL also report the fields it holds as written: its title and description as text, and its tiles, one per entry, in entry order, each with its entry as written, the address it resolves to, and its error, if any. A value that is missing or has the wrong type SHALL be reported as none, and the fields of a draft that cannot be read SHALL be none at all.

#### Scenario: Fields after a YAML edit
- **WHEN** the user removes a tile entry in the YAML tab and the draft is validated
- **THEN** the validation reports the remaining tiles, and the form lists them

### Requirement: Collection form edits keep the YAML
Applying the form's edits to a collection draft SHALL change only the keys they set (`title`, `description`, `tiles`), and SHALL keep the other keys, their order, the comments, the quoting of the untouched values, and each kept tile entry as written, comments included. A tile entry is kept when the new tiles name its address, or its position for an entry that does not resolve. Removing the description SHALL remove its key. A draft that does not parse SHALL be refused, with the parse error.

#### Scenario: Tile moved up
- **WHEN** the draft has a comment above its third tile entry, and the user moves that tile up
- **THEN** the third entry, with its comment, is now second, and the rest of the text is unchanged

#### Scenario: Title changed
- **WHEN** the user changes the title in the form
- **THEN** the new text differs from the old one only on the `title` line

### Requirement: Tile references written by the editor
A tile added by the editor SHALL be written as a `path` relative to the draft's address when the tile is stored at the same root, in the draft's folder or below it, and as a `url` with its absolute address otherwise. Adding a tile the draft already lists SHALL change nothing.

#### Scenario: Stored tile next to the collection
- **WHEN** the user adds `teselarium-browser:///r1/laureates/tiles/c.md` to the stored collection `teselarium-browser:///r1/laureates/collection.yaml`
- **THEN** the draft gains `- path: "./tiles/c.md"`

#### Scenario: Tile from a site
- **WHEN** the user adds `https://tiles.example.net/books/kallocain.md` to that collection
- **THEN** the draft gains `- url: "https://tiles.example.net/books/kallocain.md"`

#### Scenario: Stored tile of another root
- **WHEN** the user adds `teselarium-browser:///r2/notes/a.md` to that collection
- **THEN** the draft gains `- url: "teselarium-browser:///r2/notes/a.md"`

### Requirement: Collection save confirmation
Saving a collection draft SHALL show an app dialog titled "Save collection" that lists what changes from the saved version, or the whole collection for a new one: the title, the description, each tile added or removed, by label, and whether the order changed. "Save" SHALL save, and "Cancel" or Escape SHALL save nothing. A draft with errors SHALL NOT be saved: the dialog SHALL list the errors and offer only "Close".

#### Scenario: Two tiles added
- **WHEN** the user saves a draft that adds two tiles and moves one
- **THEN** the dialog lists the two tiles as added and says that the order changed, and "Save" saves the draft

#### Scenario: Draft with errors
- **WHEN** the user saves a draft without a title
- **THEN** the dialog lists the error, offers only "Close", and nothing is saved

### Requirement: Saving a stored collection
Saving a draft of a stored collection SHALL replace its file at the same address with the draft's text, add a version, and set its update time. The tiles it lists SHALL NOT change.

#### Scenario: Saved again
- **WHEN** the user removes a tile from a stored collection and saves
- **THEN** the collection no longer lists the tile, the tile is still in the catalog, and the history holds the previous version

### Requirement: Saving a new collection
Saving a new collection draft SHALL store it as a new user catalog entry of the kind `collection`, with a root of its own (see `browser-files`), as a single file named after its title as a new mosaic's is, or `collection.yaml` when nothing is left. Its provenance SHALL have no folder, that path, and the address it was copied from, if any.

#### Scenario: New collection from tiles
- **WHEN** the user saves a new draft titled "Favourite laureates" with three tiles
- **THEN** the catalog's collections end with a stored collection at `teselarium-browser:///<root>/favourite_laureates.yaml`, listed by the user

### Requirement: Collection copies have absolute references
Starting a copy of a collection SHALL rewrite each relative tile `path` as a `url` with the absolute address it resolves to from the original, keeping the entry's comments, and keep everything else.

#### Scenario: Copy of an instance collection
- **WHEN** the user starts a copy of `https://example.org/tiles/laureates/collection.yaml`, which lists `path: "./a.md"`
- **THEN** the draft lists `url: "https://example.org/tiles/laureates/a.md"`

### Requirement: Collection version history
Each stored collection SHALL keep its versions as a stored mosaic does (see `mosaic-editing`, "Version history"), and the history dialog SHALL show and restore them, titled "History of <title>", with the same kinds, buttons and save confirmation.

#### Scenario: Restore the imported collection
- **WHEN** the user opens the history of an edited collection, presses "Restore" on the "Imported" version, then "Save"
- **THEN** the collection's text is the imported text again, and its history starts with a "Restored" version

### Requirement: Collection editing dialogs on a phone
On a 360×740 viewport, the collection save confirmation and history dialog SHALL fit the viewport's width without scrolling sideways, their lists SHALL scroll inside them, and their buttons SHALL be at least 32px wide and tall.

#### Scenario: Many tiles added on a phone
- **WHEN** the save confirmation lists twenty added tiles on a 360×740 viewport
- **THEN** the dialog is no wider than the viewport, its list scrolls inside it, and "Save" and "Cancel" stay visible

### Requirement: Added and removed tiles in both color schemes
In the collection save confirmation, an added tile SHALL be marked with a success badge and a removed one with an outline badge, each with text at a contrast of at least 4.5:1 with its fill, in the light and in the dark color scheme.

#### Scenario: Badges in both schemes
- **WHEN** the save confirmation lists an added and a removed tile, in the light and then the dark color scheme
- **THEN** each badge has its variant, and its text has a contrast of at least 4.5:1 with its fill
