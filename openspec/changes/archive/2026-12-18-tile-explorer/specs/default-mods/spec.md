# Spec Delta

## MODIFIED Requirements

### Requirement: Collection viewer opens tiles
Each tile of the collection viewer's list SHALL be a button named after its label. Selecting it SHALL send `mods.open` for the mod in the collection viewer's config's `tile_viewer`, with the tile's address as `tile` and the collection's source as the `from` parameter, in a new sandbox. Its vanilla config SHALL name `tile_viewer`. When the request fails, the viewer SHALL stay visible and show the error.

#### Scenario: Open a tile from the list
- **WHEN** the collection viewer shows a collection and the user selects its first tile
- **THEN** the tile viewer is the visible mod and shows that tile with `1 of <n>`
- **AND** the app's address is a run link with `mod=tile_viewer`, the tile's address as `tile` and the collection's source as `from`
- **AND** the Collections item is still the current one when the viewer was opened from Collections

#### Scenario: Opening a tile fails
- **WHEN** the user selects a tile in the collection viewer and its `mods.open` is answered with an error
- **THEN** the collection viewer stays visible and shows the error's message

### Requirement: Explorers follow catalog changes
When the mod explorer, the tile explorer, the collection explorer or the mosaic explorer receives `catalog.changed`, it SHALL list the new catalog's entries of its kind, inspected again, in place of its list, without reloading its frame. Its list SHALL be busy while they load.

#### Scenario: Switch turned on behind the explorer
- **WHEN** the mosaic explorer is open, the user switches "List the default mosaics of mods" on in Settings, and opens Mosaics again
- **THEN** the explorer lists the default mosaics after the catalog's own mosaics, and its frame was not reloaded

#### Scenario: Tile imported behind the tile explorer
- **WHEN** the tile explorer is open and the user imports a loose tile through its "Import…"
- **THEN** the explorer lists the new tile, and its frame was not reloaded

## ADDED Requirements

### Requirement: Collection viewer shows a collection
The collection viewer `collection_viewer` SHALL declare `open` for `"*"`, and SHALL show the collection named by its `target` parameter, using `collections.inspect`: title, description, source, each entry issue with its level, source and message, and the list of its tiles. It SHALL NOT need a collection to be opened with, and SHALL request no tile.

#### Scenario: View a collection
- **WHEN** the app is opened at the run link of `collection_viewer` whose `target` is a collection's source
- **THEN** the viewer's frame shows the collection's title, its description, its source and one item per tile of the collection
- **AND** no tile file is requested

#### Scenario: Collection with entry issues
- **WHEN** the viewer shows a collection whose second entry has both `path` and `url`
- **THEN** its frame shows an error issue that mentions entry 2

#### Scenario: Viewer keeps Collections active
- **WHEN** the collection explorer opened from Collections opens the collection viewer
- **THEN** the Collections item is the current one

### Requirement: Tile explorer
The tile explorer `tile_explorer` SHALL declare `open` for `"*"`, and SHALL list each tile of the catalog once, by address: first the tiles of each catalog collection, in catalog order and then entry order, read with `collections.inspect`, then the catalog's tiles that no collection lists. It SHALL read the tiles with `tiles.inspect`. A tile that cannot be read SHALL be listed with its source and the error message.

#### Scenario: Tiles of two collections and a loose tile
- **WHEN** the catalog lists two collections that share one tile, and a user tile that neither lists
- **THEN** the explorer lists each tile of the first collection, then the second collection's other tiles, then the loose tile, each once

#### Scenario: Tile that cannot be read
- **WHEN** a collection lists `https://example.org/tiles/missing.md`, which answers HTTP 404
- **THEN** the explorer shows an element with `role="alert"` that holds that address and a message naming `404`

### Requirement: Tile explorer reads tiles in batches
The tile explorer SHALL read tiles in batches of at most 50, in list order, and SHALL show each batch as soon as it is read. While tiles remain to read, it SHALL say how many are read out of how many, in a `role="status"` region, and the list SHALL be busy until the first batch is shown.

#### Scenario: Large catalog
- **WHEN** the catalog's collections list 180 tiles
- **THEN** the explorer shows the first 50 tiles once they are read, says `Read 50 of 180 tiles`, and shows the others as their batches are read

### Requirement: Tile explorer table
The tile explorer SHALL show the tiles the search and filters let through as a table in a card, one row per tile, with the columns Tile, Collections, Place and Actions, stacking its rows below 30rem. The Tile cell SHALL hold the tile's label as text, the Collections cell the titles of the catalog collections that list the tile, separated by commas, or `No collection`, and the Place cell the place badge of the other explorers, with `Added by you` for a user's tile.

#### Scenario: Tile of two collections
- **WHEN** the explorer lists a tile that the collections "Laureates" and "Books" list
- **THEN** its row's Collections cell says `Laureates, Books`

#### Scenario: Tile of no collection
- **WHEN** the explorer lists a user tile that no collection lists
- **THEN** its row's Collections cell says `No collection`, and its Place cell holds the "Browser" or "Remote" badge and `Added by you`

### Requirement: Tile explorer View button
The Actions cell of each read tile SHALL hold a "View" outline icon button with the View icon, whose accessible name is `View <label>`; the Actions heading SHALL be hidden visually and kept for screen readers, and the row of a tile that cannot be read SHALL have no button. "View" SHALL send `mods.open` for the mod in its config's `viewer`, with the tile's address as `tile`, and, when a collection lists it, the first such collection's source as `from`.

#### Scenario: View a tile
- **WHEN** the user presses the "View" icon button of a tile that "Laureates" lists
- **THEN** the tile viewer is the visible mod and shows the tile, with Laureates as its collection, and the Tiles item is the current one

### Requirement: Tile explorer search
The tile explorer SHALL have a search field. Typing in it SHALL show only the read tiles whose label, metadata string values, in lists and nested mappings too, or body hold the typed text, ignoring letter case. The explorer SHALL say how many tiles it shows out of how many it lists. An empty search SHALL show every tile the filters let through.

#### Scenario: Search a metadata value
- **WHEN** the user types `boye` and one tile has `authors: ["Karin Boye"]`
- **THEN** only that tile is shown, and the explorer says `1 of <n> tiles`

#### Scenario: Search the body
- **WHEN** the user types `dystopia`, which only one tile's body holds
- **THEN** only that tile is shown

### Requirement: Tile explorer filters
The tile explorer SHALL have three filters, each a native select: Collection (All, each catalog collection that lists a tile, and No collection), Place (All, Browser and Remote), and Field (Any, and each metadata field name of the read tiles, sorted). Each SHALL show only the tiles it matches: listed by that collection, or by none; stored or remote; having that field. The filters and the search SHALL combine.

#### Scenario: Tiles of no collection
- **WHEN** the user chooses No collection
- **THEN** only the tiles that no catalog collection lists are shown

#### Scenario: Field and search together
- **WHEN** the user chooses the field `cover` and types `kang`
- **THEN** only the tiles that have `cover` and hold `kang` are shown

### Requirement: Tile explorer imports and adds tiles
The tile explorer SHALL have, above its list, the "Import…" and "Add by URL…" buttons of the other explorers, which send `userCatalog.import` and `userCatalog.add`. A refusal SHALL be shown in its status region.

#### Scenario: Import loose tiles
- **WHEN** the user presses "Import…" in the tile explorer, picks `a.md` and `b.md`, and presses "Import" in the review
- **THEN** the explorer lists both tiles with the "Browser" badge and `No collection`

### Requirement: Tile explorer on a phone
On a 360×740 viewport, the tile explorer's search field and filters SHALL stack above the table, each the full width, each row of the table SHALL be a block the full width, its cells one under the other, and nothing SHALL scroll sideways. The selects and buttons, the "View" icon buttons included, SHALL be at least 32px tall, and the icon buttons at least 32px wide.

#### Scenario: Explorer on a phone
- **WHEN** the tile explorer lists tiles with long labels on a 360×740 viewport
- **THEN** the search field, the three filters and each row of the table take the full width, the labels wrap, each "View" icon button is at least 32px square, and the frame does not scroll sideways

### Requirement: Tile explorer colors
The tile explorer SHALL take every color from the theme's tokens and the shared parts, the table's row separators included. Its badges' text SHALL have a contrast of at least 4.5:1 with their fill, and its search field, selects and "View" icon buttons SHALL keep a visible focus ring, in the light and in the dark color scheme.

#### Scenario: Explorer in both schemes
- **WHEN** the tile explorer lists a stored and a remote tile, in the light and then the dark color scheme
- **THEN** each badge has a contrast of at least 4.5:1 with its fill, the focused search field shows its focus ring, and the focused "View" icon button shows its focus ring

### Requirement: Tile explorer vanilla config
The tile explorer's vanilla config SHALL use `tile_viewer` as viewer.

#### Scenario: Vanilla config opens the tile viewer
- **WHEN** the tile explorer runs in the vanilla app and the user presses a tile's "View" icon button
- **THEN** the tile viewer shows the tile

### Requirement: Tile explorer cases
The tile explorer's cases SHALL answer `catalog.list` with a catalog of fixture collections and tiles before mounting, and SHALL cover the list's order, a tile that cannot be read, the table's Collections and Place cells, the search, each filter, "Import…" and "View": the case answers `mods.open` with `null`, and `requests` shows a `mods.open` for the mod in its config's `viewer` with the tile's address as `tile`.

#### Scenario: Viewing a tile in a case
- **WHEN** a case answers `catalog.list` with one fixture collection, mounts the explorer with `viewer` `tile_viewer`, answers `mods.open` with `null`, and presses the "View" icon button of its first tile
- **THEN** the case's `requests` holds a `mods.open` with `mod` `tile_viewer`, that tile's address as `tile` and the collection's source as `from`

### Requirement: Tile viewer exports and removes user tiles
For a stored tile, the tile viewer SHALL have "Export" and "Remove" buttons, which send `userCatalog.export` and `userCatalog.remove` with the kind `tile` and the tile's address as `entry`. For a remote user tile it SHALL have "Remove" only, and for any other tile none of them. After a removal, it SHALL say in a `role="status"` region that the tile was removed from your catalog, and hide these buttons.

#### Scenario: Removed from the viewer
- **WHEN** the viewer shows a stored tile and the user presses "Remove" and confirms
- **THEN** the viewer says that the tile was removed from your catalog and shows no "Export" or "Remove"

#### Scenario: Tile of a remote collection
- **WHEN** the viewer shows a tile that only an instance collection lists
- **THEN** it shows no "Export" or "Remove"

## REMOVED Requirements

### Requirement: Collection viewer
**Reason**: The collection explorer moves from the Tiles item to the Collections item, so the scenario "Viewer keeps Tiles active" no longer holds.
**Migration**: Replaced by "Collection viewer shows a collection", with the same behavior and the Collections item.
