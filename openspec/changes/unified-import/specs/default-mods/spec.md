# Spec Delta

## MODIFIED Requirements

### Requirement: Mosaic explorer and viewer cases
The cases of the mosaic explorer SHALL answer `catalog.list` with a catalog of fixture mosaics before mounting, and SHALL cover listing the catalog's mosaics, a mosaic that cannot be inspected, a default mosaic's mark, the place badges, the "Added by you" and "Unexported changes" marks, the card buttons, "Export" answering `userCatalog.export`, "Download" answering `files.save`, answering `mosaics.open` and `mods.open` with `null`, and "Import…" and "Add by URL…", answering their requests with `true` and `false`. The cases of the mosaic viewer SHALL cover the metadata, its mod and collection, a failing mod or collection, a missing, empty or failing `target`, the links to the mod and collection viewers, "Open mosaic", "Check mosaic", whose `mosaics.check` a case cannot answer and the check refuses with `-32002`, the provenance section of a stored and of a remote user mosaic, "Update from file…", "Export", "History…", "Export folder" and "Remove", answering their requests, "Download" answering `files.save`, and edit mode: each `mode`, the form, the YAML tab, the hints, the kept draft, and saving, answering `userCatalog.save`.

#### Scenario: Open in an explorer case
- **WHEN** a case answers `catalog.list` with a catalog whose `mosaics` holds a fixture mosaic, mounts the explorer, answers `mosaics.open` with `null`, and presses "Open"
- **THEN** the case's `requests` holds a `mosaics.open` whose `mosaic` is the fixture mosaic's source

#### Scenario: Default mosaic in an explorer case
- **WHEN** a case answers `catalog.list` with a fixture mosaic whose `defaultOf` has the title `Listed mod`, and mounts the explorer
- **THEN** that mosaic's card says `Default mosaic of Listed mod`

#### Scenario: Check in a viewer case
- **WHEN** a case mounts the viewer with a fixture mosaic as `params.target` and presses "Check mosaic"
- **THEN** the case's `requests` holds a `mosaics.check` whose `mosaic` is the fixture mosaic's source, with an error with code `-32002`
- **AND** the frame shows the error as an alert, and "Check mosaic" is enabled again

#### Scenario: Stored mosaic in an explorer case
- **WHEN** a case answers `catalog.list` with a fixture mosaic marked `place` `"browser"` and with a `provenance`, and mounts the explorer
- **THEN** that mosaic's card shows the "Browser" badge and says `Added by you`

#### Scenario: Remove in a viewer case
- **WHEN** a case answers `catalog.list` with the viewer's fixture mosaic as a stored user mosaic, mounts the viewer with it as `params.target`, answers `userCatalog.remove` with `true`, and presses "Remove"
- **THEN** the case's `requests` holds a `userCatalog.remove` whose `kind` is `mosaic` and whose `entry` is the fixture mosaic's source

#### Scenario: Save in a viewer case
- **WHEN** a case mounts the viewer with `mode` `copy` and a fixture mosaic as `target`, changes the title in the form, answers `userCatalog.save` with a fixture address, and presses "Save"
- **THEN** the case's `requests` holds a `mosaics.edit` with the new title, and a `userCatalog.save` whose `copiedFrom` is the fixture mosaic's source

### Requirement: Collection explorer cases
The collection explorer's cases SHALL answer `catalog.list` with a catalog of fixture collections before mounting, and SHALL cover listing the catalog's collections as cards, listing a collection that cannot be inspected as an alert, a user collection's badge and mark, "Import…" and "Add by URL…", and selecting a collection: the case answers `mods.open` with `null`, and `requests` shows a `mods.open` for the mod in its config's `viewer` with the selected collection's source as the `target` parameter.

#### Scenario: Selecting a collection in a case
- **WHEN** a case of the collection explorer answers `catalog.list` with a catalog whose `collections` holds one fixture collection, mounts it with a config whose `viewer` is `collection_viewer`, answers `mods.open` with `null`, and selects that collection
- **THEN** the case's `requests` holds a `mods.open` with `mod` `collection_viewer` and `params.target` the fixture collection's source

#### Scenario: Import in a case
- **WHEN** a case of the collection explorer answers `userCatalog.import` with `true` and presses "Import…"
- **THEN** the case's `requests` holds a `userCatalog.import`

## ADDED Requirements

### Requirement: Collection explorer imports and adds collections
The collection explorer SHALL have, above its list, an "Import…" button that sends `userCatalog.import` and an "Add by URL…" button that sends `userCatalog.add`, both outline buttons, as the mosaic explorer does. A refusal SHALL be shown in its `role="status"` region. The explorer SHALL list the new catalog when it receives `catalog.changed`.

#### Scenario: Import from the collection explorer
- **WHEN** the user presses "Import…" in the collection explorer, picks the folder `laureates` with its `collection.yaml` and tiles, and presses "Import" in the review
- **THEN** the explorer lists the new collection with the "Browser" badge and its number of tiles, and its frame was not reloaded

#### Scenario: Buttons on a phone
- **WHEN** the collection explorer runs on a 360×740 viewport
- **THEN** "Import…" and "Add by URL…" fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Collection explorer shows where collections live
Each card of the collection explorer SHALL show, after its title, a badge for where the collection's file lives: "Browser" (secondary) for `place` `"browser"`, or "Remote" (outline) for `"remote"`. A card of a collection listed by the user SHALL say `Added by you` under its title. The badges SHALL be the mosaic explorer's, with the same contrast in the light and the dark color scheme.

#### Scenario: Imported and catalog collections
- **WHEN** the user imported a collection and the collection explorer runs with a catalog that lists collections
- **THEN** the imported collection's card shows "Browser" and says `Added by you`, and each collection of the instance catalog shows "Remote" and no such line

#### Scenario: Badges on a phone in both schemes
- **WHEN** the collection explorer lists an imported collection with a long title on a 360×740 viewport, in the light and then the dark color scheme
- **THEN** the title wraps, the badge stays beside it or under it without overlapping, the card does not scroll sideways, and the badge's text has a contrast of at least 4.5:1 with its fill in each scheme

### Requirement: Collection viewer exports and removes user collections
For a stored collection, the collection viewer SHALL have "Update from file…", "Export" and "Remove" buttons, which send `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` with the kind `collection` and the target's source as `entry`, and SHALL say its folder, path, and when it was added and updated. For a remote user collection it SHALL have "Remove" only, and for any other collection none of them.

#### Scenario: Instance collection
- **WHEN** the viewer shows a collection of the instance catalog
- **THEN** it shows no "Update from file…", "Export" or "Remove"

#### Scenario: Actions on a phone
- **WHEN** the viewer shows a stored collection on a 360×740 viewport
- **THEN** its three buttons fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Collection viewer after a removal or an update
After a removal, the collection viewer SHALL say in a `role="status"` region that the collection was removed from your catalog, and SHALL hide its user collection buttons. After an update, it SHALL show the collection again, inspected anew.

#### Scenario: Removed from the viewer
- **WHEN** the viewer shows a stored collection and the user presses "Remove" and confirms
- **THEN** the viewer says that the collection was removed from your catalog and shows no "Update from file…", "Export" or "Remove"
- **AND** the collection's tiles are still in the catalog
