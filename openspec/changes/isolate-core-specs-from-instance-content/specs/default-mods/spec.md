# Spec Delta

## MODIFIED Requirements

### Requirement: Mod explorer
The mod explorer `mod_explorer` SHALL declare `open` for `"*"`, and SHALL list each mod of the catalog, from `catalog.list`, in catalog order, with the title and description it gets from `mods.inspect`. A mod that cannot be inspected SHALL be listed with its source and the error message. A `mods` key in its config SHALL be ignored. Selecting a mod SHALL send `mods.open` for the mod in its config's `viewer`, with the selected mod's source as the `target` parameter.

#### Scenario: Vanilla explorer lists the sample
- **WHEN** the mod explorer runs in the vanilla app
- **THEN** its frame lists each mod of the vanilla catalog, in catalog order, with its title and description

#### Scenario: Vanilla explorer lists the flashcards sample
- **WHEN** the mod explorer runs in the vanilla app
- **THEN** its frame lists no mod that the vanilla catalog does not list

#### Scenario: Select a mod
- **WHEN** the mod explorer lists a mod and the user selects it
- **THEN** the mod viewer is the visible mod and shows the selected mod's title
- **AND** the app's address is a run link with `mod=mod_viewer` and the selected mod's source as `target`

#### Scenario: Mod that cannot be inspected
- **WHEN** the catalog's mods hold `https://example.org/mods/missing/mod_conf.yaml`
- **THEN** the explorer's frame lists `https://example.org/mods/missing/mod_conf.yaml` with a message that names `404`

### Requirement: Mod explorer vanilla config
The mod explorer's vanilla config SHALL use `mod_viewer` as viewer and SHALL hold no `mods` key: the mods it lists are the vanilla catalog's.

#### Scenario: Select the flashcards sample
- **WHEN** the user selects a mod in the mod explorer of the vanilla app
- **THEN** the mod viewer is the visible mod and shows that mod
- **AND** the app's address is a run link with `mod=mod_viewer` and that mod's source as `target`

#### Scenario: Vanilla explorer lists the country map sample
- **WHEN** the mod explorer runs in the vanilla app
- **THEN** the mods it lists are those of the vanilla catalog, in its order

### Requirement: Mod viewer
The mod viewer `mod_viewer` SHALL declare `open` for `"*"`, and SHALL show the mod named by its `target` parameter, using `mods.inspect`: title, version, description, source, API range and whether it matches the app's mod API version, tile type, default mosaic, config, and each declared permission with its reason and whether it would be granted. It SHALL NOT need a collection.

#### Scenario: View the sample mod
- **WHEN** the app is opened at the run link of `mod_viewer` whose `target` is a mod with a config and a default mosaic
- **THEN** the viewer's frame shows the mod's title, its version, its description, its config values, and its default mosaic's address
- **AND** it shows the mod's API range, marked as matching, and no "Name" row

#### Scenario: View a mod with a permission
- **WHEN** the viewer shows a fixture mod that declares `show` for `https://upload.wikimedia.org` with the reason `Shows the book covers`
- **THEN** the viewer's frame shows that permission with its reason, marked as granted

#### Scenario: View a mod for another API
- **WHEN** the viewer shows a mod with `api: "^0.3.0"`
- **THEN** the viewer's frame shows `^0.3.0` and the app's mod API version, marked as not matching

#### Scenario: View a mod without a range
- **WHEN** the viewer shows a mod file without `api`
- **THEN** the viewer's frame says that the mod declares no API range

#### Scenario: No target
- **WHEN** the app is opened at `#/run?mod=mod_viewer`
- **THEN** the viewer's frame says that no mod was given

#### Scenario: Missing target
- **WHEN** the app is opened at `#/run?mod=mod_viewer&target=./mods/missing`
- **THEN** the viewer's frame shows an error that names `404`

### Requirement: Default mods show how to get the app's look
The default mods SHALL get their look only from the theme: semantic HTML, the color scheme, and the `data-tes-variant` attribute. Their own styles SHALL set layout only (display, grid, flex, gaps, widths, alignment, overflow) and SHALL NOT set colors, borders, backgrounds, fonts, radii or shadows. No class or `style` attribute in them SHALL exist to change the look.

#### Scenario: Own styles are layout only
- **WHEN** the mod explorer, the mod viewer, the collection explorer, the collection viewer and the tile viewer are running and the rules of each frame's stylesheets outside the `teselarium` layer are listed
- **THEN** no rule sets a color, background, border, font, border radius or shadow property

#### Scenario: Explorer lists mods as cards
- **WHEN** the mod explorer runs
- **THEN** each mod's title is shown in an `<article>` whose computed background color is the value of `--tes-card`
- **AND** the article holds a button whose accessible name contains that title

#### Scenario: Explorer shows a failure as an alert
- **WHEN** the explorer's `mods` list holds `./mods/missing`
- **THEN** its frame shows an element with `role="alert"` that holds `./mods/missing` and a message naming `404`, with the computed border color of `--tes-destructive`

#### Scenario: Viewer's main action is primary
- **WHEN** the viewer shows a mod with a default mosaic that declares `show` for `https://upload.wikimedia.org`
- **THEN** the "Run with sample tiles" button's computed background color is the value of `--tes-primary`, and the "Run without tiles" button's is the value of `--tes-background`

#### Scenario: Viewer shows permission statuses as badges
- **WHEN** the viewer shows a mod with a default mosaic that declares `show` for `https://upload.wikimedia.org`
- **THEN** the `show` permission for `https://upload.wikimedia.org` has a badge with the text `granted` and `data-tes-variant="success"`

#### Scenario: Collection explorer lists collections as cards
- **WHEN** the collection explorer runs
- **THEN** each collection's title is shown in an `<article>` whose computed background color is the value of `--tes-card`
- **AND** the article holds a button whose accessible name contains that title

#### Scenario: Collection explorer shows a failure as an alert
- **WHEN** the collection explorer's `collections` list holds `./tiles/missing.yaml`
- **THEN** its frame shows an element with `role="alert"` that holds `./tiles/missing.yaml` and a message naming `404`, with the computed border color of `--tes-destructive`

#### Scenario: Tile viewer draws the tile as a card
- **WHEN** the tile viewer shows a tile
- **THEN** the heading, source, metadata and body are in an `<article>` whose computed background color is the value of `--tes-card`, with an `<hr>` between the source and the metadata and another between the metadata and the body, and the Next button's computed background color is the value of `--tes-primary` when it is shown

### Requirement: Collection explorer vanilla config
The collection explorer's vanilla config SHALL use `collection_viewer` as viewer and SHALL hold no `collections` key: the collections it lists are the vanilla catalog's.

#### Scenario: Vanilla explorer lists the books after the laureates
- **WHEN** the collection explorer runs in the vanilla app
- **THEN** its frame lists the vanilla catalog's collections, in its order, and no other collection

### Requirement: Collection viewer filters its tiles
The collection viewer SHALL have a filter field. Typing in it SHALL show only the tiles whose label holds the typed text, ignoring letter case, and SHALL say how many tiles are shown out of the collection's. An empty filter SHALL show every tile.

#### Scenario: Filter by file name
- **WHEN** the viewer shows a collection and the user types in the filter, in capital letters, text that the labels of some of its tiles hold in small letters
- **THEN** only the tiles whose label holds that text in any letter case are shown, and the frame says how many are shown out of the collection's number of tiles

#### Scenario: Clear the filter
- **WHEN** the user empties the filter
- **THEN** every tile of the collection is shown

### Requirement: Mosaic explorer vanilla config
The mosaic explorer's vanilla config SHALL use `mosaic_viewer` as viewer and SHALL hold no `mosaics` key: the mosaics it lists are the vanilla catalog's, which hold no default mosaic of a mod unless "List the default mosaics of mods" is on.

#### Scenario: Only the sample mosaics
- **WHEN** the mosaic explorer runs in the vanilla app, with "List the default mosaics of mods" off
- **THEN** its frame lists the vanilla catalog's mosaics, and none of them is the default mosaic of a catalog mod

### Requirement: Mosaic viewer
The mosaic viewer `mosaic_viewer` SHALL declare `open` for `"*"`, and SHALL show the mosaic named by its `target` parameter, using `mosaics.inspect`: title, description, source, its mod, its collection, its config overrides as indented `key: value` lines, its aliases as `field ← names` lines, and each `show` permission with its host, reason and whether it would be granted. It SHALL request no tile.

#### Scenario: View the laureates' map
- **WHEN** the app is opened at the run link of `mosaic_viewer` whose `target` is a mosaic with two aliases and a `show` line the app grants
- **THEN** the viewer's frame shows the mosaic's title, its description and source, one `field ← names` line per alias, and the `show` permission marked as granted
- **AND** no tile file is requested

#### Scenario: View the books mosaic
- **WHEN** the viewer shows a mosaic with the config override `columns: 8` and no aliases
- **THEN** its frame shows the config override `columns: 8` and no aliases

### Requirement: Mosaic viewer shows its mod and collection
The mosaic viewer SHALL inspect the mosaic's mod with `mods.inspect` and show its title, version and API range, marked as matching or not, and SHALL inspect its collection with `collections.inspect` and show its title and number of tiles. A mosaic without a collection SHALL say so. A mod or collection that cannot be inspected SHALL be shown as an alert with its address and the error message, and the rest of the mosaic SHALL still be shown.

#### Scenario: Mod and collection of the laureates' map
- **WHEN** the viewer shows a mosaic whose mod's API range matches and whose collection has `n` tiles
- **THEN** its frame shows the mod's title with its version and its API range marked as matching, and the collection's title with `n tiles`

#### Scenario: Missing collection
- **WHEN** the viewer shows a mosaic whose collection answers HTTP 404
- **THEN** its frame shows the mosaic's title, its mod, and an alert that names the collection's address and `404`

### Requirement: Mosaic viewer links its mod and collection
The mod's title SHALL be a button that sends `mods.open` for the mod in the viewer's config's `mod_viewer` with the mod's source as `target`, and the collection's title SHALL be a button that sends `mods.open` for the mod in its config's `collection_viewer` with the collection's source as `target`. `mod_viewer` and `collection_viewer` SHALL be the defaults when the config names none.

#### Scenario: Open the mod viewer
- **WHEN** the viewer shows a mosaic and the user activates its mod's title
- **THEN** the mod viewer is the visible mod and shows that mod

#### Scenario: Open the collection viewer
- **WHEN** the user activates its collection's title
- **THEN** the collection viewer is the visible mod and shows that collection

### Requirement: Mosaic viewer opens and checks the mosaic
The mosaic viewer SHALL have an "Open mosaic" button, its primary action, that sends `mosaics.open` with the mosaic's source, and a "Check mosaic" button that sends `mosaics.check` with it. While the check runs, the button SHALL be disabled and the viewer SHALL say that the mosaic is being checked. The report SHALL then be shown as the mod viewer shows a mod's, without a tests list.

#### Scenario: Open the mosaic
- **WHEN** the viewer shows a mosaic and the user presses "Open mosaic"
- **THEN** the mosaic's mod is the visible mod, opened from that mosaic, and the viewer is hidden and still running

#### Scenario: Check passes
- **WHEN** the user presses "Check mosaic" on a mosaic with no finding
- **THEN** the viewer shows a "Check passed" report with no findings

#### Scenario: Check with a mosaic finding
- **WHEN** the user checks a mosaic whose aliases name a field its mod's tile type does not declare
- **THEN** the report says "Check passed with warnings" and lists a `bundle` warning that names the field

### Requirement: Viewer tables stack in a narrow frame
When its frame is narrower than 30rem, the collection viewer's tile table and the mod viewer's and mosaic viewer's permission tables SHALL show each row as a block, its values one under the other, without the header row. A tile SHALL show its label, then its address. A permission SHALL show its category and status, then its host, then its reason. No table SHALL be wider than its frame. In a frame 30rem or wider, the tables SHALL keep their columns.

#### Scenario: Collection viewer on a phone
- **WHEN** the collection viewer shows a collection with a tile named `a_tile_with_a_long_file_name.md` on a 412×915 viewport
- **THEN** that item shows its label on one line, with its address below it
- **AND** the viewer's document cannot scroll sideways

#### Scenario: Mosaic viewer permissions on a small phone
- **WHEN** the mosaic viewer shows a mosaic with several `show` lines on a 360×740 viewport
- **THEN** each permission's status badge, host and reason are inside the frame, and the viewer's document cannot scroll sideways

#### Scenario: Mod viewer permissions on a phone
- **WHEN** the mod viewer shows a mod that declares `show` for `https://upload.wikimedia.org` on a 360×740 viewport
- **THEN** the `show` permission for `https://upload.wikimedia.org` shows its status badge `granted` inside the frame

#### Scenario: Wide frame keeps the columns
- **WHEN** the mosaic viewer shows a mosaic with several `show` lines on a 1280×800 viewport
- **THEN** its permission table shows the header row `Category`, `Host`, `Reason`, `Status`, and each permission's values side by side

### Requirement: Stacked rows keep one separator each
A row of the viewers' tables that is stacked in a narrow frame SHALL have one separator, under its last value, and none between its values. The table's last row has none, as in a wide frame.

#### Scenario: Stacked rows keep one separator each
- **WHEN** the mosaic viewer shows a mosaic with several `show` lines on a 360×740 viewport
- **THEN** each permission but the last has a line under its reason, and no permission has one between its category, host and reason

### Requirement: Stacked tables keep their semantics
A table that stacks its rows in a narrow frame SHALL still be exposed to assistive technology as a table: each row as a row, each value as a cell named by its column's heading, and the column headings as column headers, although the header row is not shown.

#### Scenario: Cells keep their column headings
- **WHEN** the mosaic viewer shows a mosaic with several `show` lines on a 360×740 viewport
- **THEN** its permission table has the role `table`, four column headers `Category`, `Host`, `Reason` and `Status`, and one row per permission whose cells have the role `cell`

### Requirement: Tile viewer keeps its position on one line
The tile viewer's position in its collection, `<i> of <n>`, SHALL stay on one line at any frame width. When the collection's title and the position do not fit on one line, the title SHALL wrap. In a wide frame, the title SHALL be at the start of the line and only as wide as its text, and Next SHALL end the line.

#### Scenario: Position on a phone
- **WHEN** the tile viewer shows the seventh of the 17 tiles of a collection with a long title, opened from it, on a 412×915 viewport
- **THEN** `7 of 17` is on one line, and the collection's title is fully shown

#### Scenario: Title on a wide frame
- **WHEN** the tile viewer shows a tile of its collection on a 1280×800 viewport
- **THEN** the collection's title starts the line and is only as wide as its text, and Next ends the line
