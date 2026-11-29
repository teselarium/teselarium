# Spec Delta

## MODIFIED Requirements

### Requirement: Collection explorer
The collection explorer `collection_explorer` SHALL declare `open` for `"*"`, and SHALL list each collection of the catalog, from `catalog.list`, in catalog order, with the title, description and number of tiles it gets from `collections.inspect`. A collection that cannot be inspected SHALL be listed with its source and the error message. A `collections` key in its config SHALL be ignored. Selecting a collection SHALL send `mods.open` for the mod in its config's `viewer`, with the collection's source as the `target` parameter.

#### Scenario: Vanilla explorer lists the Nobel laureates
- **WHEN** the collection explorer runs in the vanilla app
- **THEN** its frame lists each collection of the vanilla catalog, in catalog order, with its title, its description and its number of tiles

#### Scenario: Select a collection
- **WHEN** the collection explorer lists a collection and the user selects it
- **THEN** the collection viewer is the visible mod and shows the selected collection's title
- **AND** the app's address is a run link with `mod=collection_viewer` and the selected collection's source as `target`

#### Scenario: Collection that cannot be inspected
- **WHEN** the catalog's collections hold `https://example.org/tiles/missing.yaml`, which answers HTTP 404
- **THEN** the explorer's frame lists `https://example.org/tiles/missing.yaml` with a message that names `404`

#### Scenario: Explorer requests no tile
- **WHEN** the collection explorer runs in the vanilla app
- **THEN** no tile file is requested

#### Scenario: Viewer switched off
- **WHEN** `collection_viewer` is switched off and the user selects a collection in the explorer
- **THEN** the explorer stays visible and shows an error that names `collection_viewer`

### Requirement: Collection viewer
The collection viewer `collection_viewer` SHALL declare `open` for `"*"`, and SHALL show the collection named by its `target` parameter, using `collections.inspect`: title, description, source, each entry issue with its level, source and message, and the list of its tiles. It SHALL NOT need a collection to be opened with, and SHALL request no tile.

#### Scenario: View a sample collection
- **WHEN** the app is opened at the run link of `collection_viewer` whose `target` is a collection's source
- **THEN** the viewer's frame shows the collection's title, its description, its source and one item per tile of the collection
- **AND** no tile file is requested

#### Scenario: Collection with entry issues
- **WHEN** the viewer shows a collection whose second entry has both `path` and `url`
- **THEN** its frame shows an error issue that mentions entry 2

#### Scenario: Viewer keeps Tiles active
- **WHEN** the collection explorer opened from Tiles opens the collection viewer
- **THEN** the Tiles item is the current one

### Requirement: Mosaic explorer
The mosaic explorer `mosaic_explorer` SHALL declare `open` for `"*"`, and SHALL list each mosaic of the catalog, from `catalog.list`, in catalog order, as a card with the title and description it gets from `mosaics.inspect`. A mosaic that cannot be inspected SHALL be listed with its source and the error message. A `mosaics` key in its config SHALL be ignored. While the mosaics load, the list SHALL be busy. The explorer SHALL send no request that loads a mod, collection or tile.

#### Scenario: Vanilla explorer lists the sample mosaics
- **WHEN** the mosaic explorer runs in the vanilla app, with "List the default mosaics of mods" off
- **THEN** its frame lists each mosaic of the vanilla catalog, in catalog order, each with its description
- **AND** no mod file, collection file or tile file is requested

#### Scenario: Mosaic that cannot be inspected
- **WHEN** the catalog's mosaics hold `https://example.org/mosaics/missing.yaml`, which answers HTTP 404
- **THEN** its frame shows an element with `role="alert"` that holds `https://example.org/mosaics/missing.yaml` and a message naming `404`

### Requirement: Mosaic explorer opens and views mosaics
Each card of the mosaic explorer SHALL have an "Open" button, its primary action, that sends `mosaics.open` with the mosaic's source, and a "View" button that sends `mods.open` for the mod in its config's `viewer`, with the mosaic's source as the `target` parameter. Their accessible names SHALL be "Open <title>" and "View <title>". Both SHALL open in a new sandbox and leave the explorer open behind it. A refusal SHALL be shown in a `role="status"` region, and the explorer SHALL stay visible.

#### Scenario: Open a mosaic
- **WHEN** the explorer lists a mosaic and the user presses "Open"
- **THEN** the mosaic's mod is the visible mod, opened from that mosaic, and the Mosaics item is the current one
- **AND** the app's address is a run link whose `mosaic` is the mosaic's source

#### Scenario: View a mosaic
- **WHEN** the user presses "View" on a card
- **THEN** the mosaic viewer is the visible mod and shows that mosaic, and the Mosaics item is the current one

#### Scenario: Viewer switched off
- **WHEN** `mosaic_viewer` is switched off and the user presses "View"
- **THEN** the explorer stays visible and shows an error that names `mosaic_viewer`

### Requirement: Mosaic explorer marks default mosaics
A card of the mosaic explorer for a catalog mosaic with a `defaultOf` SHALL say `Default mosaic of <title>`, with the title of that mod, under the mosaic's title. A card of a mosaic without `defaultOf` SHALL have no such line.

#### Scenario: Vanilla default mosaics
- **WHEN** "List the default mosaics of mods" is on, and the mosaic explorer runs with a catalog that lists mosaics and a mod with a default mosaic
- **THEN** the card of that default mosaic says `Default mosaic of ` and the mod's title, and the cards of the catalog's own mosaics say no such thing

### Requirement: Explorers follow catalog changes
When the mod explorer, the collection explorer or the mosaic explorer receives `catalog.changed`, it SHALL list the new catalog's entries of its kind, inspected again, in place of its list, without reloading its frame. Its list SHALL be busy while they load.

#### Scenario: Switch turned on behind the explorer
- **WHEN** the mosaic explorer is open, the user switches "List the default mosaics of mods" on in Settings, and opens Mosaics again
- **THEN** the explorer lists the default mosaics after the catalog's own mosaics, and its frame was not reloaded

### Requirement: Mosaic explorer shows where mosaics live
Each card of the mosaic explorer SHALL show, after its title, a badge for where the mosaic's file lives: "Browser" (secondary) for `place` `"browser"`, or "Remote" (outline) for `"remote"`. A card of a mosaic listed by the user SHALL say `Added by you` under its title, where a default mosaic says `Default mosaic of <title>`.

#### Scenario: Imported and sample mosaics
- **WHEN** the user imported a mosaic and the mosaic explorer runs with a catalog that lists mosaics
- **THEN** the imported mosaic's card shows "Browser" and says `Added by you`, and each mosaic of the catalog shows "Remote" and no such line

#### Scenario: Badges on a phone
- **WHEN** the mosaic explorer lists an imported mosaic with a long title on a 360×740 viewport
- **THEN** the title wraps, the badge stays beside it or under it without overlapping, and the card does not scroll sideways

### Requirement: Mosaic viewer shows where a user mosaic comes from
When the viewer's target is a user mosaic of the catalog, read with `catalog.list`, the viewer SHALL show a "Where it comes from" section after "Permissions":
- for a stored mosaic: the folder and the path, or the file name, the import time and the last update time, and a note that it is kept only in this browser and can be exported as a backup;
- for a remote mosaic: that it was added by URL, and when.

A mosaic that is not a user mosaic SHALL have no such section.

#### Scenario: Stored mosaic
- **WHEN** the viewer shows a mosaic imported from `my-mosaics/maps/nobel_map.yaml`
- **THEN** its "Where it comes from" section shows `my-mosaics`, `maps/nobel_map.yaml`, the import time, and the note that it is kept only in this browser

#### Scenario: Sample mosaic
- **WHEN** the viewer shows a mosaic the instance catalog lists
- **THEN** it has no "Where it comes from" section

#### Scenario: Section on a phone
- **WHEN** the viewer shows a stored mosaic with a long path on a 360×740 viewport
- **THEN** the path wraps and the section does not scroll sideways

### Requirement: Mosaic viewer edits mosaics
The mosaic viewer SHALL show an "Edit" button for a stored mosaic, and an "Edit a copy" button for any other, next to "Open mosaic". Each SHALL open edit mode in place, for that mosaic or for a copy of it whose `mod` and `collection` are made absolute (see `mosaic-editing`).

#### Scenario: Edit a copy of a sample
- **WHEN** the viewer shows a mosaic the instance catalog lists, with a relative `mod` and `collection`, and the user presses "Edit a copy"
- **THEN** the viewer is in edit mode with the copy's draft, whose `mod` and `collection` are absolute addresses

### Requirement: Mosaic viewer modes from the link
The mosaic viewer SHALL start in edit mode from its `mode` parameter: `edit` for the stored `target`, `copy` for a copy of `target`, and `new` for a new draft from `draft_mod`, `draft_collection` and `draft_sites` (see `stage-bar`, "Edit button links"). A `mode` it cannot use, such as `edit` for a remote mosaic, SHALL show an alert that says why, and the mosaic in view mode.

#### Scenario: New from a combination
- **WHEN** the viewer opens with `mode=new` and `draft_mod` and `draft_collection` set
- **THEN** it is in edit mode with a draft titled `<mod> + <collection>` with the titles of that mod and collection, which names that mod and collection

#### Scenario: Edit mode for a remote mosaic
- **WHEN** the viewer opens with `mode=edit` and a mosaic the instance catalog lists as `target`
- **THEN** it shows an alert that says only mosaics stored in this browser can be edited, offers "Edit a copy", and shows the mosaic

### Requirement: Edit form
The edit mode's "Form" tab SHALL have fields for the title, the description, the mod's address, the collection's address or none, one row per field of the mod's tile type with the names that rename to it, and one row per `show` line with its host and reason, with "Add" and "Remove" for the lines. It SHALL show the draft's `config` read-only, with the mod's default config beside it, and say that config is edited in the YAML tab. Each change SHALL go to the draft through `mosaics.edit`.

#### Scenario: Alias from a suggestion
- **WHEN** the draft pairs a mod with a collection whose tiles name a field of the mod's tile type differently, and the user picks that name among the collection's field names in the field's row
- **THEN** the draft's YAML has `<field>: ["<name>"]` under `aliases`, and the match count rises

### Requirement: Hints while editing
While editing, the viewer SHALL validate the draft with `mosaics.validate` after the user stops typing for half a second, and show the errors, the warnings, and "<matching> of <total> tiles match". A newer validation SHALL replace an older one whose answer arrives later.

#### Scenario: Count after an alias
- **WHEN** the user adds an alias that renames a field of the collection's tiles to a field of the mod's tile type, in a draft whose tiles match only with that alias
- **THEN** after the pause, the viewer shows a higher count of matching tiles than before

### Requirement: Mosaic explorer exports stored mosaics
A card of the mosaic explorer for a stored mosaic SHALL have an "Export" outline button after "Open" and "View", whether or not the mosaic has unexported changes. It SHALL send `userCatalog.export` with the mosaic's source. A card of a remote, instance or default mosaic SHALL have no "Export". Once the export is confirmed, the card SHALL follow the catalog's change (see "Explorers follow catalog changes"), so its "Unexported changes" badge goes away.

#### Scenario: Export from the list
- **WHEN** the explorer lists a mosaic saved in the app and never exported, and the user presses its card's "Export" and confirms the download
- **THEN** the browser downloads the mosaic's file, and its card no longer says "Unexported changes"

#### Scenario: Remote mosaic
- **WHEN** the explorer lists a mosaic the instance catalog lists
- **THEN** its card has "Open" and "View", and no "Export"

#### Scenario: Card buttons on a phone
- **WHEN** the explorer lists a stored mosaic on a 360×740 viewport
- **THEN** its card's "Open", "View" and "Export" are inside the card, at least 32px tall, and the page does not scroll sideways

### Requirement: Mosaics that are not stored can be downloaded
A card of the mosaic explorer for a remote, instance or default mosaic SHALL have a "Download" outline button after "Open" and "View", and the mosaic viewer SHALL have "Download" after "Edit a copy" and "Check mosaic" for any mosaic not stored in this browser. A stored mosaic SHALL have "Export" instead.

#### Scenario: Stored mosaics export
- **WHEN** the explorer lists a mosaic stored in this browser, and the viewer shows it
- **THEN** its card and the viewer have "Export" and no "Download"

#### Scenario: Download on a phone
- **WHEN** the explorer lists a mosaic the instance catalog lists on a 360×740 viewport
- **THEN** its card's "Open", "View" and "Download" are inside the card, at least 32px tall, and the page does not scroll sideways

### Requirement: What "Download" saves
"Download" SHALL send `files.save` with the text `mosaics.inspect` answered as `content`, unchanged, typed `application/yaml`, named after the last segment of the mosaic's address, decoded, or `mosaic.yaml` when that segment is not a file name. A refusal SHALL be shown in the mod's status region; "Cancel" SHALL show nothing.

#### Scenario: Download a sample from the explorer
- **WHEN** the explorer lists a mosaic the instance catalog lists, and the user presses its card's "Download" and presses "Save"
- **THEN** the browser downloads a file named after the last segment of the mosaic's address, with exactly the text that address serves

#### Scenario: Download from the viewer
- **WHEN** the viewer shows a mosaic the instance catalog lists and the user presses "Download" and presses "Save"
- **THEN** the browser downloads a file named after the last segment of the mosaic's address

#### Scenario: No file name in the address
- **WHEN** the user downloads a mosaic whose address ends with `/`
- **THEN** the save confirmation names the file `mosaic.yaml`
