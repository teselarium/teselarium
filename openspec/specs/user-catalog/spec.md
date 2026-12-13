# user-catalog Specification

## Purpose

Lets users keep mosaics of their own next to what the instance offers: mosaics imported from their files and stored in the browser, and remote mosaics added by URL, with where each came from, and the flows that bring them in, update them, export them and remove them.

## Requirements

### Requirement: User catalog entries
The user catalog SHALL hold entries in order of addition, each of one kind: `mod`, `mosaic`, `collection` or `tile`. Each entry SHALL be either stored, with the `teselarium-browser:` address of its file, or remote, with the `http:` or `https:` address of its file. Two entries SHALL NOT have the same address. The user catalog SHALL be kept in the browser with the browser files store, and restored when the app opens.

#### Scenario: Stored and remote entries
- **WHEN** the user imports `nobel_map.yaml` and then adds `https://mosaics.example.net/maps/laureates.yml` by URL
- **THEN** the user catalog holds the stored mosaic, then the remote one, both of the kind `mosaic`

#### Scenario: Kept after a reload
- **WHEN** the user added a mosaic by URL and reloads the app page
- **THEN** the mosaic is still in the catalog, marked as listed by the user and remote

#### Scenario: Entries of each kind
- **WHEN** the user imports a folder that holds a mod, a mosaic of that mod, the collection the mosaic names and that collection's two tiles
- **THEN** the user catalog holds one `mod` entry, one `mosaic` entry, one `collection` entry and two `tile` entries

#### Scenario: Entries kept from before
- **WHEN** the app opens a user catalog saved before entries had a kind
- **THEN** each of its entries is a `mosaic` entry, with the same address and provenance

### Requirement: Provenance
Each entry SHALL keep its provenance. A stored entry keeps the picked folder's name, or `null` for a single file, its path inside that folder or its file name, when it was first imported or saved, when it was last updated, whether it changed since export (see "Changed since export"), and, for a copy, the address it was copied from. A remote entry keeps when it was added. Times SHALL be ISO 8601 strings in UTC. Mods read it as `provenance` (see `mod-engine-api`).

#### Scenario: Imported from a folder
- **WHEN** the user imports the folder `my-mosaics`, which holds `maps/nobel_map.yaml`
- **THEN** the entry's provenance has the folder `my-mosaics`, the path `maps/nobel_map.yaml` and its import time, no update time, not changed since export, and no copy address

#### Scenario: Updated
- **WHEN** the user updates that entry from a changed file
- **THEN** its provenance keeps the import time and has the update time

#### Scenario: Copy
- **WHEN** the user saves a copy of a mosaic the instance catalog lists
- **THEN** the new entry's provenance has no folder, its file name as path, changed since export, and that mosaic's address as the copy address

### Requirement: Only the visible mod opens user catalog dialogs
The `userCatalog.*` requests SHALL show action dialogs and follow their rules (see `mod-app-actions`): only the visible mod can send them, one dialog is shown at a time, and a mod that leaves gets `false`. Each SHALL resolve with `true` once the user confirmed and the change is done, and with `false` when the user cancels, closes the dialog with Escape, or nothing changes.

#### Scenario: Hidden mod
- **WHEN** the mosaic explorer opened the mosaic viewer, and the hidden explorer sends `userCatalog.import`
- **THEN** the response has an error with code `-32002` whose message names `userCatalog.import` and says that only the visible mod can ask the user, and no dialog is shown

#### Scenario: Cancelled
- **WHEN** the visible mod sends `userCatalog.import` and the user presses Cancel
- **THEN** nothing is stored and the request resolves with `false`

### Requirement: Import dialog
`userCatalog.import` SHALL show a dialog titled "Import" with "Choose files…", "Choose folder…" and a drop zone for files and folders. Of the picked files, those whose name ends in `.yaml`, `.yml` or `.md` SHALL be read, the media files that imported tiles refer to SHALL be kept for them (see "Tiles bring their media"), the files an imported mod brings SHALL be kept for it (see "A mod brings its files"), and the others SHALL be ignored. The dialog SHALL then show the review (see "Import review").

#### Scenario: Folder with other files
- **WHEN** the user chooses a folder that holds `nobel_map.yaml`, `notes.txt` and `cover.png`
- **THEN** the review lists `nobel_map.yaml`, and says that 2 other files were ignored

#### Scenario: Dropped files
- **WHEN** the user drops `nobel_map.yaml` on the drop zone
- **THEN** the review lists `nobel_map.yaml` as a new mosaic

#### Scenario: Cover kept for its tile
- **WHEN** the user chooses a folder that holds `a.md`, whose `cover` is `./cover.png`, and `cover.png`
- **THEN** the review lists `a.md` with 1 media file, and says that no file was ignored

#### Scenario: Code kept for its mod
- **WHEN** the user chooses the folder `my_mod`, which holds `mod_conf.yaml`, its entrypoint `main.js` and `fonts/title.woff2`
- **THEN** the review lists the mod with 2 files, and says that no file was ignored

### Requirement: Import review
The review SHALL list one row per picked mod, per picked mosaic, per picked collection, and per picked tile that no picked collection lists, each with its path, its kind and a status: "New", "Changed", "Unchanged", "Changed here only", "Changed here and in the file", "Not a mod", "Not a mosaic", "Not a collection" or "Not a tile", with the error for the "Not a …" statuses. A row whose folder name and path match a stored entry SHALL be that entry's update (see "Status of a matching file"). "New" and "Changed" SHALL be checked, a conflict SHALL offer its choices (see "Conflict choices"), and the rest SHALL NOT be checkable. "Import" SHALL apply them, and SHALL be disabled when there is nothing to apply.

#### Scenario: Picked again after a change
- **WHEN** the user imported the folder `my-mosaics` before, changed `nobel_map.yaml` in it, added `poets.yaml`, and imports the folder again
- **THEN** the review lists `nobel_map.yaml` as "Changed", `poets.yaml` as "New", and the other files as "Unchanged"

#### Scenario: Invalid mosaic
- **WHEN** a picked file `broken.yaml` has a `mosaic` mapping with no `title`
- **THEN** the review lists it as "Not a mosaic" with the message that `title` must be a non-empty string, and it cannot be checked

#### Scenario: Applied
- **WHEN** the user presses "Import" with `poets.yaml` and `nobel_map.yaml` checked
- **THEN** `poets.yaml` is stored as a new entry, `nobel_map.yaml` replaces its entry's file at the same address, and the request resolves with `true`

#### Scenario: Edited here, file untouched
- **WHEN** the user edited the stored `nobel_map.yaml` in the app, did not change the file, and imports the folder again
- **THEN** the review lists `nobel_map.yaml` as "Changed here only", it cannot be checked, and importing keeps the edited text

#### Scenario: Edited on both sides
- **WHEN** the user edited the stored `nobel_map.yaml` in the app, also changed the file, and imports the folder again
- **THEN** the review lists `nobel_map.yaml` as "Changed here and in the file", with its choices

#### Scenario: Review on a phone with every kind
- **WHEN** the review lists a mod with its file count, a mosaic, a collection with its tile summary and a loose tile on a 360×740 viewport
- **THEN** each row's path, kind, status and summary wrap within the dialog, and the dialog does not scroll sideways

#### Scenario: Invalid mod
- **WHEN** a picked file `my_mod/mod_conf.yaml` has a `mod` mapping with no `entrypoint`
- **THEN** the review lists it as "Not a mod" with the mod loader's message, and it cannot be checked

### Requirement: Entries missing from a picked folder
When the user picks a folder whose name matches stored entries, the review SHALL also list, as "Not in the folder", each of those entries whose path is not in the picked folder, unchecked. Applying SHALL remove only the checked ones (see "Remove an entry").

#### Scenario: File deleted from the folder
- **WHEN** the user deleted `old.yaml` from the folder `my-mosaics`, which was imported before, and imports the folder again
- **THEN** the review lists `old.yaml` as "Not in the folder", unchecked, and applying it unchecked keeps its entry

### Requirement: References that will not open
The review SHALL warn, under a row, for each relative `mod` or `collection` reference of a mosaic, and each relative tile `path` of a collection, whose resolved `teselarium-browser:` address is not stored and is not in the picked files, naming the reference as written. The row SHALL still be importable.

#### Scenario: Single file with a relative collection
- **WHEN** the user imports the single file `nobel_map.yaml`, whose `collection` is `../tiles/laureates`
- **THEN** the review warns that `../tiles/laureates` is not in this browser, so the mosaic will not open until it is, and the file is checked

#### Scenario: Collection with a missing tile
- **WHEN** the user imports the folder `laureates`, whose `collection.yaml` lists `./tiles/a.md` and `./tiles/b.md`, and the folder holds only `tiles/a.md`
- **THEN** the collection's row warns that `./tiles/b.md` is not in this browser, and the collection is checked

### Requirement: Update one entry
`userCatalog.update` with `{ kind, entry }`, the kind and address of a stored entry, SHALL show a dialog with "Choose file…" and a drop zone, and, for a mod, "Choose folder…". The picked file SHALL be reviewed as that entry's update, whatever its name, as "Changed", "Unchanged" or "Not a …" for the entry's kind. "Update" SHALL replace the entry's file at the same address, with a mod's files, and record the update time. An `entry` that is not a stored entry of that kind SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Update from a file
- **WHEN** the visible mod sends `userCatalog.update` for a stored mosaic and the user picks `nobel_map (2).yaml`, whose content differs
- **THEN** the review lists it as "Changed", and "Update" replaces the entry's file at the same address

#### Scenario: Not a stored entry
- **WHEN** a mod sends `userCatalog.update` with the address of a mosaic the instance catalog lists as its `mosaic`
- **THEN** the response has an error with code `-32602` whose message says that the mosaic is not stored in this browser

#### Scenario: Update a collection's file
- **WHEN** the visible mod sends `userCatalog.update` with the kind `collection` for a stored collection and the user picks a collection file whose tile list differs
- **THEN** the review lists it as "Changed", and "Update" replaces only the collection's file, not its tiles

#### Scenario: Update a mod from its folder
- **WHEN** the visible mod sends `userCatalog.update` with the kind `mod` for a stored mod and the user picks its folder, whose `main.js` changed
- **THEN** the review lists the mod as "Changed", and "Update" replaces its stored files at the same addresses

### Requirement: Add by URL
`userCatalog.add` SHALL show a dialog titled "Add by URL" with a field for an address and an "Add" button. The app SHALL read the file at the address alone, detect its kind (see "Kinds are read from the content"), and add it as a remote entry of that kind. When the address is not `http:` or `https:`, the file cannot be read, it is of no kind, or the catalog already lists it, the dialog SHALL say why and add nothing.

#### Scenario: Added
- **WHEN** the user types `https://mosaics.example.net/maps/laureates.yml` and presses "Add"
- **THEN** the mosaic is in the catalog, listed by the user and remote, and the request resolves with `true`

#### Scenario: Already listed
- **WHEN** the user types the address of a mosaic the instance catalog lists
- **THEN** the dialog says that the catalog already lists this mosaic, and nothing is added

#### Scenario: Missing file
- **WHEN** the typed address answers HTTP 404
- **THEN** the dialog shows the error naming the address and `404`, and nothing is added

#### Scenario: Collection added
- **WHEN** the user types `https://tiles.example.net/laureates/collection.yaml` and presses "Add"
- **THEN** the catalog's collections end with it, listed by the user and remote, and none of its tiles is requested

#### Scenario: Mod added
- **WHEN** the user types `https://mods.example.net/clock/mod_conf.yaml` and presses "Add"
- **THEN** the catalog's mods end with it, listed by the user and remote, and its entrypoint is not requested

### Requirement: Export an entry
`userCatalog.export` with `{ kind, entry }`, the kind `mosaic` or `tile` and the address of a stored entry of that kind, SHALL show the save dialog of `files.save` for a file named after the entry's provenance file name, with exactly the stored text, of type `application/yaml` for a mosaic and `text/markdown` for a tile. A stored tile that refers to stored media SHALL instead be saved as `<name>.zip`, holding the tile and its stored media at their paths relative to the tile. `userCatalog.export` with the kind `mod` SHALL save `<folder>.zip`, holding the mod's file and its stored files at their paths relative to the mod's folder. An `entry` that is not a stored entry of that kind SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Exported
- **WHEN** the visible mod sends `userCatalog.export` for the entry imported from `my-mosaics/maps/nobel_map.yaml`, and the user presses Save
- **THEN** the browser downloads `nobel_map.yaml` with exactly the stored text, and the request resolves with `true`

#### Scenario: Tile exported
- **WHEN** the visible mod sends `userCatalog.export` with the kind `tile` for a stored tile imported as `tiles/han_kang.md`, with no stored media, and the user presses Save
- **THEN** the browser downloads `han_kang.md` with exactly the stored text

#### Scenario: Tile with a cover exported
- **WHEN** the visible mod sends `userCatalog.export` with the kind `tile` for the stored tile `tiles/han_kang.md`, whose `cover` is `./covers/han_kang.jpg`, stored, and the user presses Save
- **THEN** the browser downloads `han_kang.zip` holding `han_kang.md` and `covers/han_kang.jpg`

#### Scenario: Mod exported
- **WHEN** the visible mod sends `userCatalog.export` with the kind `mod` for the stored mod `my_mod/mod_conf.yaml` with `main.js` and `icon.svg`, and the user presses Save
- **THEN** the browser downloads `my_mod.zip` holding `mod_conf.yaml`, `main.js` and `icon.svg`

### Requirement: Remove an entry
`userCatalog.remove` with `{ kind, entry }`, the kind and address of a user entry, SHALL show a confirmation that names the entry's title or file name and says whether its file is deleted from this browser. Confirming SHALL remove the entry and, for a stored one, its file, and for a stored mod, the files it brought. An `entry` that is not a user entry of that kind SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Stored entry removed
- **WHEN** the visible mod sends `userCatalog.remove` for a stored mosaic and the user confirms
- **THEN** the entry is no longer in the catalog, opening its address fails as not stored in this browser, and the request resolves with `true`

#### Scenario: Instance mosaic
- **WHEN** a mod sends `userCatalog.remove` for a mosaic of the instance catalog
- **THEN** the response has an error with code `-32602` whose message says that the mosaic is not in the user catalog

#### Scenario: Stored mod removed
- **WHEN** the user removes a stored mod with `main.js` and `icon.svg`
- **THEN** the store no longer holds the mod file, `main.js` or `icon.svg`

### Requirement: Remove all
Settings' "Remove all" (see `app-settings`) SHALL remove every user entry, of every kind, and every stored file at once, after a confirmation that gives their number.

#### Scenario: All removed
- **WHEN** the user has two stored mosaics, one stored collection with three stored tiles, and one remote mosaic, presses "Remove all" in Settings and confirms
- **THEN** the catalog lists no user entry, and the store holds no file

### Requirement: Running mods follow the user catalog
After any change to the user catalog, every running mod, visible or hidden, SHALL receive `catalog.changed` once with the new catalog (see `mod-engine-api`), and no frame SHALL be reloaded.

#### Scenario: Explorer open behind an import
- **WHEN** the mosaic explorer is open and the user imports a mosaic through it
- **THEN** the explorer lists the new mosaic without reloading its frame

### Requirement: User catalog dialogs on a phone
On a 360×740 viewport, each user catalog dialog SHALL fit the viewport's width without scrolling sideways, its list SHALL scroll inside the dialog, and its buttons and checkboxes SHALL be at least 32px wide and tall.

#### Scenario: Review on a phone
- **WHEN** the review lists twelve files on a 360×740 viewport
- **THEN** the dialog is no wider than the viewport, its list scrolls inside it, and "Import" and "Cancel" stay visible

### Requirement: User catalog dialog colors
The statuses of the review SHALL be badges of the theme: "New" the success variant, "Changed" and "Changed here and in the file" the warning variant, "Unchanged", "Changed here only" and "Not in the folder" the outline variant, and "Not a mosaic" the destructive variant. Their text SHALL have a contrast of at least 4.5:1 with their fill, in the light and in the dark color scheme.

#### Scenario: Statuses in both schemes
- **WHEN** the review lists a file of each status, in the light color scheme and then in the dark one
- **THEN** each status badge has its variant, and its text has a contrast of at least 4.5:1 with its fill

### Requirement: Status of a matching file
A picked file that matches a stored entry SHALL be compared with the entry's stored text and with the text it was last imported, updated from a file or exported with. It SHALL be "Unchanged" when the file and the stored text are equal, "Changed" when only the file differs from that last text, "Changed here only" when only the stored text does, and "Changed here and in the file" when both do and differ from each other.

#### Scenario: Both changed the same way
- **WHEN** the user made the same edit in the app and in the file, and imports the folder again
- **THEN** the review lists the file as "Unchanged"

### Requirement: Changed since export
A stored entry SHALL be changed since export when its text differs from the text it was last imported, updated from a file or exported with. An entry saved in the app and never exported SHALL be changed since export. Exporting it, alone or with its folder, SHALL make it unchanged. The app and the default mods SHALL show this status as "Unexported changes", which holds whether or not the entry was ever exported.

#### Scenario: Saved, then exported
- **WHEN** the user saves an edited mosaic, and then exports it
- **THEN** the mosaic is changed since export after the save, and not after the export

### Requirement: Conflict choices
A file listed as "Changed here and in the file" SHALL offer three choices, none chosen at first: "Keep mine", which keeps the stored text; "Take the file", which replaces it with the file's text; and "Keep both", which keeps the stored entry and imports the file as a new single-file entry named `<name> (from file).yaml`. A replaced text SHALL stay in the entry's history.

#### Scenario: Take the file
- **WHEN** the user chooses "Take the file" for a conflict and presses "Import"
- **THEN** the entry has the file's text, and its history holds the replaced text as a version

#### Scenario: Keep both
- **WHEN** the user chooses "Keep both" for `nobel_map.yaml`
- **THEN** the entry keeps its text, and the catalog also lists a new stored mosaic from `nobel_map (from file).yaml`

### Requirement: Updating keeps local changes in history
When `userCatalog.update` replaces an entry that is changed since export, the review SHALL say that the changes made here are replaced, and kept in the history. Applying SHALL keep the replaced text as a version.

#### Scenario: Update over local edits
- **WHEN** the user edited a stored mosaic and updates it from a file
- **THEN** the review says the changes made here are replaced and kept in the history, and after "Update" the history holds the edited text

### Requirement: Export a folder
`userCatalog.exportFolder` with `{ folder }`, the name of an imported folder, SHALL show the save dialog of `files.save` for `<folder>.zip`, of type `application/zip`, holding each stored entry of that folder at its path, with its stored text. Every exported entry SHALL then be unchanged since export. A `folder` that no stored entry has SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Exported folder
- **WHEN** the folder `my-mosaics` was imported with `maps/nobel_map.yaml` and `poets.yaml`, one of them edited, and the user exports the folder
- **THEN** the browser downloads `my-mosaics.zip` holding `maps/nobel_map.yaml` and `poets.yaml` with their stored texts, and neither is changed since export

### Requirement: Kinds are read from the content
A `.yaml` or `.yml` file SHALL be a mosaic when its top level has a `mosaic` mapping, a collection when it has a `collection` mapping, and a mod file when it has a `mod` mapping. A `.md` file SHALL be a tile. A YAML file with none of the three, or that does not parse, SHALL be listed as "Not a mosaic" with the reason, as before.

#### Scenario: Kinds in one folder
- **WHEN** the user picks a folder holding `nobel_map.yaml` with a `mosaic` mapping, `laureates/collection.yaml` with a `collection` mapping and `notes.md`
- **THEN** the review lists a mosaic, a collection and a tile

#### Scenario: Collection named as anything
- **WHEN** a picked file `laureates.yml` has a `collection` mapping
- **THEN** the review lists it as a collection

### Requirement: A collection brings its tiles
The picked tiles that a picked collection lists by a relative `path` SHALL be imported with that collection, as `tile` entries at the same root, and SHALL NOT have rows of their own. The collection's row SHALL say how many tiles it lists, and how many of them are new, changed, unchanged, missing or not tiles. Checking the collection SHALL import its new and changed tiles with it.

#### Scenario: Collection with its tiles
- **WHEN** the user imports the folder `laureates`, whose `collection.yaml` lists `./tiles/a.md` and `./tiles/b.md`, both in the folder
- **THEN** the review has one row for the collection, which says it lists 2 tiles, 2 of them new, and no row for either tile
- **AND** "Import" stores the collection and both tiles as entries

#### Scenario: Tile not valid
- **WHEN** a tile the picked collection lists has front matter that is not YAML
- **THEN** the collection's row says 1 tile is not a tile, with that tile's path and error, and the collection is still checked

### Requirement: Tiles of several collections
A picked tile that several picked collections list SHALL be imported once, and counted in each of their rows. A tile whose path matches a stored tile entry SHALL be that entry's update, whichever collection lists it.

#### Scenario: Shared tile
- **WHEN** the picked folder holds two collections that both list `./tiles/shared.md`
- **THEN** both rows count `shared.md`, and "Import" stores it as one tile entry

### Requirement: Loose tiles
A picked tile that no picked collection lists SHALL have a row of its own, as a tile of no collection, and SHALL be imported as a `tile` entry when checked.

#### Scenario: Folder of notes
- **WHEN** the user picks a folder that holds only `a.md` and `b.md`
- **THEN** the review lists two tiles, both "New" and checked, and "Import" stores two tile entries that no collection lists

### Requirement: A mod brings its files
A picked mod file SHALL have a row of its kind, checked when new or changed, and SHALL be imported with its entrypoint, its `test_path`, its `type_path`, the files of its libraries without `npm`, and its `default_mosaic`, when they are relative and picked, and with its assets: the images, media, fonts and stylesheets in its folder and below (see "Kinds of mod assets" in `browser-media`). Its default mosaic SHALL be one of its files, as an instance mod's is, and SHALL NOT be a mosaic entry, so the catalog lists it only as a default mosaic (see "The user catalog joins the catalog's mods" in `catalog`). The other picked files in its folder and below SHALL belong to it and SHALL NOT be imported, except the picked files its default mosaic brings: its collection and that collection's tiles, which SHALL be imported as entries of their own, at the mod's root. The mod's files SHALL NOT have rows of their own; the mod's row SHALL count them, and SHALL warn for each referenced file that is neither picked nor stored. A mod whose entrypoint is missing SHALL still be importable.

#### Scenario: Folder with a mod
- **WHEN** the picked folder holds `my_mod/mod_conf.yaml` with `entrypoint: "./main.js"` and `test_path: "./test.js"`, both picked, `my_mod/icon.svg`, and `nobel_map.yaml`
- **THEN** the review lists `my_mod/mod_conf.yaml` as a new mod with 3 files, and `nobel_map.yaml` as a new mosaic
- **AND** "Import" stores the mod file, `main.js`, `test.js` and `icon.svg` at one root

#### Scenario: Tile type file of a mod
- **WHEN** the picked folder holds `my_mod/mod_conf.yaml`, whose `type_path` is `./item_type.md`, `my_mod/item_type.md` and `my_mod/README.md`
- **THEN** the review lists no tile, the mod's row counts `item_type.md` among its files, and importing stores `item_type.md` and not `README.md`

#### Scenario: Missing entrypoint
- **WHEN** a picked mod file's `entrypoint` is `./main.js`, which is not picked
- **THEN** the mod's row warns that `./main.js` is not in this browser, so the mod will not run until it is

#### Scenario: Default mosaic with its collection
- **WHEN** the picked folder `book_copy` holds `mod_conf.yaml` with `default_mosaic: "./mosaic.yaml"`, its entrypoint `main.js`, `mosaic.yaml`, whose `collection` is `./books.yaml`, `books.yaml`, which lists `books/a.md`, `books/a.md` and `README.md`
- **THEN** the review lists the mod with 2 files, `main.js` and `mosaic.yaml`, and the collection with its tile
- **AND** "Import" adds a `mod`, a `collection` and a `tile` entry at one root, stores `mosaic.yaml` with the mod, and does not store `README.md`
- **AND** the mod viewer's "Open default mosaic" opens the mosaic with its tile

#### Scenario: Mosaic of a picked mod
- **WHEN** a picked mosaic's `mod` is `./my_mod`, and `my_mod/mod_conf.yaml` is picked
- **THEN** the mosaic's row has no warning for its mod, and both are imported at one root

### Requirement: Removing a collection keeps its tiles
Removing a collection entry SHALL remove only the collection's entry and file. The tiles it lists SHALL stay in the user catalog.

#### Scenario: Collection removed
- **WHEN** the user removes a stored collection that lists two stored tiles
- **THEN** the catalog no longer lists the collection, and still lists both tiles

### Requirement: Removing a tile names its collections
The confirmation of `userCatalog.remove` for a tile SHALL name each collection of the catalog that lists the tile's address, and say that they will report it missing.

#### Scenario: Tile of a collection
- **WHEN** the visible mod sends `userCatalog.remove` for a stored tile that the user's collection "Laureates" lists
- **THEN** the confirmation names "Laureates" and says that it will report the tile missing

### Requirement: Export a collection
`userCatalog.export` with the kind `collection` and the address of a stored collection, SHALL show the save dialog of `files.save` for `<name>.zip`, named after the collection's provenance path, of type `application/zip`, holding the collection's file and each stored tile it lists at its root, at their paths, with their stored texts. Tiles it lists at another address SHALL stay listed as they are, and SHALL NOT be in the `.zip`.

#### Scenario: Collection with stored and remote tiles
- **WHEN** a stored collection `laureates/collection.yaml` lists `./tiles/a.md`, stored at its root, and `https://tiles.example.net/b.md`, and the user exports it
- **THEN** the browser downloads `laureates.zip` holding `collection.yaml` and `tiles/a.md`, and the collection file still lists `https://tiles.example.net/b.md`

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

### Requirement: Removing a mod forgets its decisions
Removing a user mod SHALL also remove the site decisions remembered for its address (see `site-consent`), so the same address asks again if it is added again.

#### Scenario: Re-added mod asks again
- **WHEN** the user allowed `show` for the remote user mod `https://mods.example.net/clock/mod_conf.yaml`, removes it, adds the same address again by URL, and opens it
- **THEN** the site consent dialog lists its permissions again
