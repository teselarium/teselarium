# Spec Delta

## MODIFIED Requirements

### Requirement: Import dialog
`userCatalog.import` SHALL show a dialog titled "Import" with "Choose files…", "Choose folder…" and a drop zone for files and folders. Of the picked files, those whose name ends in `.yaml`, `.yml` or `.md` SHALL be read, the media files that imported tiles refer to SHALL be kept for them (see "Tiles bring their media"), and the others SHALL be ignored. The dialog SHALL then show the review (see "Import review").

#### Scenario: Folder with other files
- **WHEN** the user chooses a folder that holds `nobel_map.yaml`, `notes.txt` and `cover.png`
- **THEN** the review lists `nobel_map.yaml`, and says that 2 other files were ignored

#### Scenario: Dropped files
- **WHEN** the user drops `nobel_map.yaml` on the drop zone
- **THEN** the review lists `nobel_map.yaml` as a new mosaic

#### Scenario: Cover kept for its tile
- **WHEN** the user chooses a folder that holds `a.md`, whose `cover` is `./cover.png`, and `cover.png`
- **THEN** the review lists `a.md` with 1 media file, and says that no file was ignored

### Requirement: Export an entry
`userCatalog.export` with `{ kind, entry }`, the kind `mosaic` or `tile` and the address of a stored entry of that kind, SHALL show the save dialog of `files.save` for a file named after the entry's provenance file name, with exactly the stored text, of type `application/yaml` for a mosaic and `text/markdown` for a tile. A stored tile that refers to stored media SHALL instead be saved as `<name>.zip`, holding the tile and its stored media at their paths relative to the tile. An `entry` that is not a stored entry of that kind SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Exported
- **WHEN** the visible mod sends `userCatalog.export` for the entry imported from `my-mosaics/maps/nobel_map.yaml`, and the user presses Save
- **THEN** the browser downloads `nobel_map.yaml` with exactly the stored text, and the request resolves with `true`

#### Scenario: Tile exported
- **WHEN** the visible mod sends `userCatalog.export` with the kind `tile` for a stored tile imported as `tiles/han_kang.md`, with no stored media, and the user presses Save
- **THEN** the browser downloads `han_kang.md` with exactly the stored text

#### Scenario: Tile with a cover exported
- **WHEN** the visible mod sends `userCatalog.export` with the kind `tile` for the stored tile `tiles/han_kang.md`, whose `cover` is `./covers/han_kang.jpg`, stored, and the user presses Save
- **THEN** the browser downloads `han_kang.zip` holding `han_kang.md` and `covers/han_kang.jpg`

## ADDED Requirements

### Requirement: Tiles bring their media
The import SHALL store, with each tile it stores, the picked media files (see "Stored media kinds" in `browser-media`) that the tile refers to by a metadata string starting with `./` or `../`, or by a relative media address of its body, at the same root. A collection's row SHALL also count its tiles' media files, and a loose tile's row its own.

#### Scenario: Collection with covers
- **WHEN** the user imports the folder `laureates`, whose two tiles each have `cover: "./covers/<name>.jpg"`, with both covers in the folder
- **THEN** the collection's row says it lists 2 tiles and 2 media files, and "Import" stores both covers next to the tiles

#### Scenario: Image in a body
- **WHEN** a picked loose tile's body holds `![Map](./map.png)`, with `map.png` picked
- **THEN** importing the tile stores `map.png` at the same root

### Requirement: Media no tile refers to
Picked media files that no imported tile refers to SHALL NOT be stored, and SHALL be counted with the ignored files.

#### Scenario: Unused photo
- **WHEN** the picked folder holds `tiles/a.md`, `tiles/cover.jpg`, which `a.md` refers to, and `holiday.jpg`, which no tile refers to
- **THEN** the review says that 1 other file was ignored, and importing stores `tiles/cover.jpg` only

### Requirement: Media that will not show
The review SHALL warn, under a row, for each media file its tiles refer to by a relative address that is neither picked nor stored, naming the reference as written. The row SHALL still be importable.

#### Scenario: Cover left out of the folder
- **WHEN** a picked tile has `cover: "./cover.jpg"` and the folder holds no `cover.jpg`
- **THEN** the tile's row, or its collection's row, warns that `./cover.jpg` is not in this browser, so it will not show

### Requirement: Media follow their tiles
When a tile is updated, its newly referred media SHALL be stored as at import, and a changed media file SHALL replace the stored one. When a tile is removed, or updated so it no longer refers to a media file, that media file SHALL be removed unless another stored tile still refers to it. Stored media SHALL keep no versions.

#### Scenario: Shared cover kept
- **WHEN** two stored tiles refer to the same stored `cover.jpg`, and the user removes one of them
- **THEN** `cover.jpg` stays stored, and is removed once the other tile is removed too

### Requirement: Exports hold stored media
The `.zip` of an exported collection, and of an exported folder, SHALL hold each stored media file that its exported tiles refer to, at its path.

#### Scenario: Collection with covers exported
- **WHEN** the user exports a stored collection whose tiles refer to two stored covers
- **THEN** the downloaded `.zip` holds the collection's file, its tiles and both covers, at their paths
