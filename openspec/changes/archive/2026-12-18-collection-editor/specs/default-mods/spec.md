# Spec Delta

## MODIFIED Requirements

### Requirement: Mosaic viewer modes from the link
The mosaic viewer SHALL start in edit mode from its `mode` parameter: `edit` for the stored `target`, `copy` for a copy of `target`, and `new` for a new draft from `draft_mod`, `draft_collection` and `draft_sites` (see `stage-bar`, "Edit button links"). It SHALL start each draft with `mosaics.draft` in that mode, and set a new draft's title, mod, collection and `show` lines through `mosaics.edit`. A `mode` it cannot use, such as `edit` for a remote mosaic, SHALL show an alert that says why, and the mosaic in view mode.

#### Scenario: New from a combination
- **WHEN** the viewer opens with `mode=new` and `draft_mod` and `draft_collection` set
- **THEN** it is in edit mode with a draft titled `<mod> + <collection>` with the titles of that mod and collection, which names that mod and collection

#### Scenario: Edit mode for a remote mosaic
- **WHEN** the viewer opens with `mode=edit` and a mosaic the instance catalog lists as `target`
- **THEN** it shows an alert that says only mosaics stored in this browser can be edited, offers "Edit a copy", and shows the mosaic

#### Scenario: Copy started with mosaics.draft
- **WHEN** a case mounts the viewer with `mode` `copy` and a fixture mosaic as `target`
- **THEN** the case's `requests` holds a `mosaics.draft` with mode `copy` and that `mosaic`, and the form names the mod by its absolute address

## ADDED Requirements

### Requirement: Collection viewer edits collections
The collection viewer SHALL show an "Edit" button for a stored collection, and an "Edit a copy" button for any other. Each SHALL open edit mode in place, for that collection or for a copy of it whose tile paths are made absolute (see `collection-editing`), with the draft `collections.draft` answers in mode `edit` or `copy`.

#### Scenario: Edit a copy of an instance collection
- **WHEN** the viewer shows a collection the instance catalog lists, with relative tile paths, and the user presses "Edit a copy"
- **THEN** the viewer is in edit mode with the copy's draft, whose tiles are absolute `url`s

### Requirement: Collection viewer modes from the link
The collection viewer SHALL start in edit mode from its `mode` parameter: `edit` for the stored `target`, and `copy` for a copy of `target`. A `mode` it cannot use, such as `edit` for a remote collection, SHALL show an alert that says why, offer "Edit a copy", and show the collection in view mode.

#### Scenario: Edit mode for a remote collection
- **WHEN** the viewer opens with `mode=edit` and a collection the instance catalog lists as `target`
- **THEN** it shows an alert that says only collections stored in this browser can be edited, offers "Edit a copy", and shows the collection

### Requirement: Collection edit form
The edit mode's "Form" tab SHALL have fields for the title and the description, and the draft's tiles as the tile explorer's table, in entry order, with the columns Tile, Place and Actions. The Actions cell SHALL hold three outline icon buttons named `Move <label> up`, `Move <label> down` and `Remove <label>`, with arrow up, arrow down and remove icons. Each change SHALL go to the draft through `collections.edit`. A tile entry that does not resolve SHALL be an alert row with its entry as written and its error, and a "Remove" icon button.

#### Scenario: Tile removed in the form
- **WHEN** the user presses the "Remove" icon button of the second tile of a draft
- **THEN** the draft's YAML no longer lists that entry, and the other entries and comments are unchanged

#### Scenario: Move with the keyboard
- **WHEN** the user focuses the "Move up" icon button of the third tile and presses Enter
- **THEN** that tile is second, and focus stays on its "Move up" icon button, now named after the same tile

### Requirement: Adding tiles from the editor
The edit form SHALL have "Add tiles…", which shows in the viewer's frame the tile explorer's search, filters and table, with its selection column and no Actions column, the tiles the draft already lists checked and disabled, and "Add" and "Cancel". "Add" SHALL append the checked tiles to the draft through `collections.edit`, in list order.

#### Scenario: Two tiles added
- **WHEN** the user presses "Add tiles…", searches `kang`, checks two tiles and presses "Add"
- **THEN** the form lists both tiles at the end, and the YAML lists their entries as `collection-editing` writes them

### Requirement: Collection source tab
The edit mode's source tab, labeled "YAML", SHALL be a monospace textarea with the draft's text, and SHALL list the draft's errors and warnings under it, each with "Line <n>" when it has one. While the text has an error that keeps it from being read, the "Form" tab SHALL be disabled and say why. The viewer SHALL validate the draft with `collections.validate` after the user stops typing for half a second, and a newer validation SHALL replace an older one whose answer arrives later.

#### Scenario: Broken YAML
- **WHEN** the user types a tab at the start of line 3 in the YAML tab
- **THEN** the list shows an error with "Line 3", and the "Form" tab is disabled with that reason

### Requirement: The collection draft is kept
The collection viewer SHALL keep an unsaved draft in its storage slot, one per target, and offer it again with "Restore draft" and "Discard" when edit mode opens for the same collection. Saving or discarding SHALL drop it. "Cancel" with unsaved changes SHALL ask with `ui.confirm` before leaving edit mode.

#### Scenario: Back and forth
- **WHEN** the user removes a tile, goes back to the explorer without saving, and opens edit mode for the same collection again
- **THEN** the viewer offers "Restore draft", and restoring it shows the draft without that tile

### Requirement: Saving a collection from the viewer
"Save", and Ctrl+S or Cmd+S in edit mode, SHALL send `userCatalog.save` with the kind `collection`, the draft's text, the target as `entry` for a stored collection, and `copiedFrom` for a copy. For a copy, a saved address SHALL make the viewer show that collection, replacing its own sandbox with `mods.open` and `replace: true`. For a stored collection, it SHALL return to view mode, showing the saved collection. `null` SHALL keep edit mode and the draft.

#### Scenario: Save a copy
- **WHEN** the user edits a copy and presses "Save", then "Save" in the confirmation
- **THEN** the viewer shows the new stored collection in view mode

### Requirement: Collection viewer history
For a stored collection, the collection viewer SHALL have "History…", which sends `userCatalog.history` with the kind `collection` and the target as `entry`, and SHALL say "Unexported changes" while the collection is changed since export. After a restore, it SHALL show the collection again, inspected anew.

#### Scenario: Restored from the viewer
- **WHEN** the user presses "History…", restores an earlier version and saves it
- **THEN** the viewer shows the collection with that version's tiles

### Requirement: Collection edit mode on a phone
On a 360×740 viewport, the collection viewer's edit mode SHALL be one column: the tabs on one row, the title and description stacking their label above their field, each row of the tiles' table a full-width block with its label wrapping and its icon buttons at least 32px square, the picker stacked as in the tile explorer, and "Save" and "Cancel" in the save bar at the bottom of the frame, without scrolling sideways. The icon buttons SHALL keep their focus ring in the light and in the dark color scheme.

#### Scenario: Tile rows on a phone
- **WHEN** the viewer edits a collection of ten tiles with long labels on a 360×740 viewport
- **THEN** every row is a full-width block, labels wrap, each icon button is at least 32px square, and the page does not scroll sideways

#### Scenario: Save bar on a phone
- **WHEN** the viewer edits a collection on a 360×740 viewport, scrolled to the top of the form
- **THEN** "Save" and "Cancel" are visible at the bottom of the frame, each at least 32px tall

### Requirement: Tile explorer selects tiles
The tile explorer's table SHALL have a selection column first, with a checkbox per read tile named `Select <label>`, and a header checkbox, `Select all shown`, that checks or unchecks the tiles the search and filters show. While any is checked, the explorer SHALL show an action bar that says how many tiles are selected, with "New collection…", "Add to collection…" and "Clear". Changing the search or filters SHALL keep the selection.

#### Scenario: Selection across searches
- **WHEN** the user checks a tile, searches for another and checks it too
- **THEN** the action bar says that 2 tiles are selected

### Requirement: New collection from selected tiles
"New collection…" SHALL ask for a title in a field of the explorer, then start a draft with `collections.draft` in mode `new`, set that title and the selected tiles, in list order, through `collections.edit`, and send `userCatalog.save` with it, the kind `collection` and no `entry`. A saved address SHALL clear the selection and open the collection viewer for it.

#### Scenario: Collection from three tiles
- **WHEN** the user selects three tiles, presses "New collection…", types "Favourite laureates" and confirms, and presses "Save" in the save confirmation
- **THEN** the collection viewer shows "Favourite laureates" with the three tiles, and in the tile explorer the Collections cell of each of those tiles holds `Favourite laureates`

### Requirement: Add selected tiles to a collection
"Add to collection…" SHALL offer the user's stored collections in a native select. Choosing one SHALL read its draft with `collections.validate`, add the selected tiles it does not list through `collections.edit`, and send `userCatalog.save` with the new text, the kind `collection` and that collection as `entry`. With no stored collection, the explorer SHALL say so and offer "New collection…".

#### Scenario: Two tiles added to a collection
- **WHEN** the user selects two tiles, presses "Add to collection…", chooses "Laureates" and presses "Save" in the save confirmation
- **THEN** "Laureates" lists both tiles at its end, and their Collections cells hold `Laureates`

#### Scenario: No stored collection
- **WHEN** the user presses "Add to collection…" and the user catalog has no stored collection
- **THEN** the explorer says that you have no collection of your own yet, and offers "New collection…"

### Requirement: Selection on a phone and in both schemes
On a 360×740 viewport, each stacked row of the tile explorer's table SHALL show its checkbox first, as a target at least 32px square, and the action bar SHALL stay at the bottom of the frame without scrolling sideways. A selected row SHALL be marked by its checked checkbox and a background from the theme's tokens, not by color alone, visible in the light and in the dark color scheme.

#### Scenario: Selected row in both schemes
- **WHEN** a row is selected, in the light and then the dark color scheme
- **THEN** its checkbox is checked, its background differs from an unselected row's, and its text keeps a contrast of at least 4.5:1 with that background

#### Scenario: Selection on a phone
- **WHEN** the tile explorer runs on a 360×740 viewport and the user checks two tiles
- **THEN** each stacked row shows its checkbox first, at least 32px square, the action bar is visible at the bottom of the frame, and the frame does not scroll sideways
