# Spec Delta

## RENAMED Requirements

- FROM: `### Requirement: Mods are recognized`
- TO: `### Requirement: A mod brings its files`

## MODIFIED Requirements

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

## ADDED Requirements

### Requirement: Removing a mod forgets its decisions
Removing a user mod SHALL also remove the site decisions remembered for its address (see `site-consent`), so the same address asks again if it is added again.

#### Scenario: Re-added mod asks again
- **WHEN** the user allowed `show` for the remote user mod `https://mods.example.net/clock/mod_conf.yaml`, removes it, adds the same address again by URL, and opens it
- **THEN** the site consent dialog lists its permissions again

## REMOVED Requirements

### Requirement: Mods cannot be added by URL yet
**Reason**: Mods can now be added by URL, as remote mod entries.
**Migration**: See "Add by URL", whose "Mod added" scenario adds a remote mod.
