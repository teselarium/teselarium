# default-mods Specification

## Purpose

Ships the vanilla app's Explore, Viewer and Maker components as default mods: ordinary sandboxed mods in a default mods folder, which an instantiation can switch off or replace. This app ships the first two, the mod explorer and the mod viewer. They use only the engine API, like any mod.

## Requirements

### Requirement: Default mods folder
Default mods SHALL live in the default mods folder, `./default_mods/` next to the app, one folder per mod named after the mod, each with a `mod_conf.yaml`. They SHALL be served from the app's origin, so they get their declared permissions. A default mod name SHALL resolve to the folder of that name in the default mods folder, whatever `title` the mod file declares, so an instantiation replaces a default mod by putting another mod in its folder.

#### Scenario: Explorer from the default folder
- **WHEN** the app at `https://example.org/` opens the Mods section
- **THEN** the mod's source is `https://example.org/default_mods/mod_explorer/mod_conf.yaml` and its `open` permission is granted

#### Scenario: Replaced viewer
- **WHEN** the default mods folder's `mod_viewer/mod_conf.yaml` declares `title: "Fancy Viewer"` and the explorer opens `mod_viewer`
- **THEN** that mod is opened

### Requirement: Default mod settings
The app SHALL have default mod settings with the default mods folder and the list of switched-off default mods. The vanilla app SHALL use `./default_mods/` and no switched-off mods. Which mod, if any, is shown for `#/` SHALL be decided by the Home section of the sidebar's registry, not by the default mod settings.

#### Scenario: Vanilla settings
- **WHEN** the vanilla app is opened and the user opens Mods
- **THEN** the mod explorer runs, and opening the mod viewer is allowed

#### Scenario: Vanilla home is not a mod
- **WHEN** the vanilla app is opened with no hash
- **THEN** no mod frame is visible and the Home page is shown

### Requirement: Default mods are ordinary mods
Default mods SHALL run in a sandbox with the same policy, grants and engine API as any other mod, and SHALL have no other access to the app.

#### Scenario: Explorer sandbox
- **WHEN** the mod explorer is running
- **THEN** its frame has the sandbox value `allow-scripts` and reading `parent.document` inside it fails with a security error

### Requirement: Mod explorer
The mod explorer `mod_explorer` SHALL declare `open` for `"*"`, and SHALL list each mod of the catalog, from `catalog.list`, in catalog order, with the title and description it gets from `mods.inspect`. A mod that cannot be inspected SHALL be listed with its source and the error message. A `mods` key in its config SHALL be ignored. Selecting a mod SHALL send `mods.open` for the mod in its config's `viewer`, with the selected mod's source as the `target` parameter.

#### Scenario: Explorer lists the catalog's mods
- **WHEN** the mod explorer runs with a catalog that lists several mods
- **THEN** its frame lists each of them, in catalog order, with its title and description

#### Scenario: Select a mod
- **WHEN** the mod explorer lists a mod and the user selects it
- **THEN** the mod viewer is the visible mod and shows the selected mod's title
- **AND** the app's address is a run link with `mod=mod_viewer` and the selected mod's source as `target`

#### Scenario: Mod that cannot be inspected
- **WHEN** the catalog's mods hold `https://example.org/mods/missing/mod_conf.yaml`
- **THEN** the explorer's frame lists `https://example.org/mods/missing/mod_conf.yaml` with a message that names `404`

### Requirement: Mod explorer vanilla config
The mod explorer's vanilla config SHALL use `mod_viewer` as viewer and SHALL hold no `mods` key: the mods it lists are the vanilla catalog's.

#### Scenario: Vanilla config lists the vanilla catalog's mods
- **WHEN** the mod explorer runs in the vanilla app
- **THEN** its frame lists exactly the vanilla catalog's mods, in its order, and selecting one shows it in the mod viewer

### Requirement: Mod viewer
The mod viewer `mod_viewer` SHALL declare `open` for `"*"`, and SHALL show the mod named by its `target` parameter, using `mods.inspect`: title, version, description, source, API range and whether it matches the app's mod API version, tile type, default mosaic, config, and each declared permission with its reason and whether it would be granted. It SHALL NOT need a collection.

#### Scenario: View a mod with a config and a default mosaic
- **WHEN** the app is opened at the run link of `mod_viewer` whose `target` is a mod with a config and a default mosaic
- **THEN** the viewer's frame shows the mod's title, its version, its description, its config values, and its default mosaic's address
- **AND** it shows the mod's API range, marked as matching, and no "Name" row

#### Scenario: View a mod with a permission
- **WHEN** the viewer shows a fixture mod that declares `show` for `https://upload.wikimedia.org` with the reason `Shows the book covers`
- **THEN** the viewer's frame shows that permission with its reason, marked as granted

#### Scenario: View a mod for another API
- **WHEN** the viewer shows a mod with `api: "^1.0.0"`
- **THEN** the viewer's frame shows `^1.0.0` and the app's mod API version, marked as not matching

#### Scenario: View a mod without a range
- **WHEN** the viewer shows a mod file without `api`
- **THEN** the viewer's frame says that the mod declares no API range

#### Scenario: No target
- **WHEN** the app is opened at `#/run?mod=mod_viewer`
- **THEN** the viewer's frame says that no mod was given

#### Scenario: Missing target
- **WHEN** the app is opened at `#/run?mod=mod_viewer&target=./mods/missing`
- **THEN** the viewer's frame shows an error that names `404`

### Requirement: Mod viewer reports a missing or failing target
Without `target`, or with an empty `target`, the mod viewer SHALL say that no mod was given. When the mod named by `target` cannot be inspected, for any reason, it SHALL show the error message.

#### Scenario: Empty target
- **WHEN** the app is opened at `#/run?mod=mod_viewer&target=`
- **THEN** the viewer's frame says that no mod was given

#### Scenario: Target with a format error
- **WHEN** the viewer is opened with a target mod file that has `theme: "dark"` under `mod`
- **THEN** the viewer's frame shows an error whose message says that `theme` must be `"default"` or `"none"`

### Requirement: Mod viewer runs the mod
The mod viewer SHALL offer to open the viewed mod's default mosaic (only when the mod declares one), to run the mod with a collection whose address the user types, or to run it without tiles. Opening the default mosaic SHALL send `mosaics.open` with the mod's `defaultMosaic` as `mosaic`. The other choices SHALL send `mods.open` with the mod's source as `mod` and, when there is one, the typed collection as `collection`. A typed address SHALL be sent as typed, without surrounding spaces, whether it is a full address or a relative path, which is resolved against the app's address.

#### Scenario: Run with the sample tiles
- **WHEN** the viewer shows a mod whose default mosaic names a collection with three tiles of its type, and the user chooses "Open default mosaic"
- **THEN** the viewed mod is the visible mod, opened from its default mosaic, and receives the three tiles
- **AND** the mod viewer is hidden and still running

#### Scenario: Run with a typed collection
- **WHEN** the user types the address of a collection with two books and chooses to run the mod with it
- **THEN** the viewed mod receives the two books

#### Scenario: Run with a relative collection address
- **WHEN** the app's address is `https://example.org/`, a collection with two books is at `https://example.org/test-mods/two_books.yaml`, and the user types `./test-mods/two_books.yaml` and chooses to run the mod with it
- **THEN** the opened run link's `collection` is `./test-mods/two_books.yaml`
- **AND** the viewed mod receives the two books, and the viewer shows no alert

#### Scenario: Run with a bare relative path
- **WHEN** the app's address is `https://example.org/`, a collection with two books is at `https://example.org/test-mods/two_books.yaml`, and the user types `test-mods/two_books.yaml` and chooses to run the mod with it
- **THEN** the viewed mod receives the two books

#### Scenario: Run without tiles
- **WHEN** the user chooses to run the viewed mod without tiles
- **THEN** the opened link has no `collection` and the mod runs with no tiles

#### Scenario: Mod without a sample collection
- **WHEN** the viewer shows a mod that declares no `default_mosaic`
- **THEN** the viewer offers no choice to open a default mosaic

### Requirement: Default mods show how to get the app's look
The default mods SHALL get their look only from the theme and the default mods' shared parts: semantic HTML, the color scheme, and the `data-tes-variant` and `data-tes-part` attributes. Their own styles SHALL set layout only (display, grid, flex, gaps, widths, alignment, overflow) and SHALL NOT set colors, borders, backgrounds, fonts, radii or shadows. No class or `style` attribute in them SHALL exist to change the look.

#### Scenario: Own styles are layout only
- **WHEN** the mod explorer, the mod viewer, the collection explorer, the collection viewer, the tile viewer, the mosaic explorer and the mosaic viewer are running and the rules of each frame's stylesheets outside the `teselarium` layer are listed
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
- **THEN** the "Open default mosaic" button's computed background color is the value of `--tes-primary`, and the "Run without tiles" button's is the value of `--tes-muted`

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

### Requirement: Mod viewer checks the mod
While the mod viewer shows a mod, it SHALL have a "Check mod" button that sends `mods.check` with the viewed mod's source, and the typed collection whenever the collection field is not empty, sent as typed, without surrounding spaces, as "Run with this collection" sends it. Without a mod to show, it SHALL have no such button. While the check runs, the button SHALL be disabled and the viewer SHALL say that the mod is being checked.

#### Scenario: Checking in progress
- **WHEN** the user presses "Check mod" for a mod whose `mount` takes 3 seconds
- **THEN** until the report arrives, the button is disabled and the viewer says that the mod is being checked

#### Scenario: No button without a mod
- **WHEN** the app is opened at `#/run?mod=mod_viewer`
- **THEN** the viewer's frame has no "Check mod" button

#### Scenario: Check with a relative collection address
- **WHEN** the app's address is `https://example.org/`, the viewer shows a mod that declares a default mosaic, and the user types `./test-mods/missing.yaml`, which answers HTTP 404, and presses "Check mod"
- **THEN** the report shows an error finding whose source is `https://example.org/test-mods/missing.yaml` and whose message names `404`
- **AND** the mod's default mosaic is not requested

### Requirement: Mod viewer shows the check report
The mod viewer SHALL show the report's status as a badge, with `data-tes-variant` `success` for `"pass"`, `warning` for `"warn"` and `destructive` for `"fail"`, each test case with its status and message, and each finding with its step, level, source and message. When the request fails, it SHALL show the error message as an alert. The mod viewer SHALL stay the visible mod.

#### Scenario: Mod with passing tests
- **WHEN** the viewer shows a mod whose check passes, with a test file of two cases, and the user presses "Check mod"
- **THEN** the viewer's frame shows that the check passed, with a `success` badge and no findings
- **AND** it lists the mod's two cases, both passed
- **AND** the mod viewer is still the visible mod

#### Scenario: Failing mod
- **WHEN** the viewer shows a mod whose entrypoint answers HTTP 404 and the user presses "Check mod"
- **THEN** the viewer's frame shows that the check failed, with a `destructive` badge and a bundle error that names the entrypoint's address and `404`

#### Scenario: Failing case
- **WHEN** the viewer checks a mod whose case `lists books` fails with `no books`
- **THEN** the viewer's frame shows a `destructive` badge and lists `lists books` as failed with the message `no books`

### Requirement: Default mods ship their tests
Each default mod SHALL declare `test_path` and ship a test file whose cases check its behavior from inside its own sandbox. Checking a default mod with `mods.check` SHALL give a report with status `"pass"`, `testsChecked` `true` and every case passed.

#### Scenario: Explorer passes its check
- **WHEN** the visible mod viewer checks `mod_explorer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Viewer passes its check
- **WHEN** the visible mod viewer checks `mod_viewer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Collection explorer passes its check
- **WHEN** the visible mod viewer checks `collection_explorer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Collection viewer passes its check
- **WHEN** the visible mod viewer checks `collection_viewer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Tile viewer passes its check
- **WHEN** the visible mod viewer checks `tile_viewer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Mosaic explorer passes its check
- **WHEN** the visible mod viewer checks `mosaic_explorer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

#### Scenario: Mosaic viewer passes its check
- **WHEN** the visible mod viewer checks `mosaic_viewer`
- **THEN** the report has status `"pass"`, `testsChecked` `true`, at least one test, and every test has status `"pass"`

### Requirement: Default mod test fixtures
The mods, collections and mosaics a default mod's cases inspect SHALL be fixtures shipped in a `fixtures/` folder of that default mod, named by their address in the default mods folder, so the cases pass wherever the app is served, whatever samples it ships and whatever its catalog holds. Fixtures SHALL NOT be listed by the vanilla catalog.

#### Scenario: Cases without the samples
- **WHEN** an app built without `samples/` checks `mod_viewer`
- **THEN** the report has status `"pass"` and every test has status `"pass"`

#### Scenario: Fixture address
- **WHEN** the app at `https://example.org/` is built with the fixture mod `default_mods/mod_viewer/fixtures/other_api/mod_conf.yaml`
- **THEN** that file is served at `https://example.org/default_mods/mod_viewer/fixtures/other_api/mod_conf.yaml`

#### Scenario: Collection cases without the samples
- **WHEN** an app built without `samples/` checks `collection_explorer` and `collection_viewer`
- **THEN** each report has status `"pass"` and every test has status `"pass"`

#### Scenario: Mosaic cases without the samples
- **WHEN** an app built without `samples/` checks `mosaic_explorer` and `mosaic_viewer`
- **THEN** each report has status `"pass"` and every test has status `"pass"`

### Requirement: Explorer cases
The mod explorer's cases SHALL answer `catalog.list` with a catalog of fixture mods before mounting, and SHALL cover listing the catalog's mods as cards, listing a mod that cannot be inspected as an alert, and selecting a mod: the case answers `mods.open` with `null`, and `requests` shows a `mods.open` for the mod in its config's `viewer` with the selected mod's source as the `target` parameter.

#### Scenario: Selecting a mod in a case
- **WHEN** a case of the mod explorer answers `catalog.list` with a catalog whose `mods` holds one fixture mod, mounts it with a config whose `viewer` is `mod_viewer`, answers `mods.open` with `null`, and selects that mod
- **THEN** the case's `requests` holds a `mods.open` with `mod` `mod_viewer` and `params.target` the fixture mod's source

### Requirement: Viewer cases
The mod viewer's cases SHALL cover showing the metadata of the mod named by its `target` parameter, the API range marked as matching, not matching or missing, a missing, empty or failing `target`, and each run choice: the case answers `mods.open` and `mosaics.open` with `null`, and `requests` shows the request that the choice sends.

#### Scenario: Run without tiles in a case
- **WHEN** a case of the mod viewer mounts it with a fixture mod as `params.target`, answers `mods.open` with `null`, and chooses to run the mod without tiles
- **THEN** the case's `requests` holds a `mods.open` with the fixture mod's source as `mod` and no `collection`

#### Scenario: Open the default mosaic in a case
- **WHEN** a case mounts the viewer with a fixture mod that declares a default mosaic, answers `mosaics.open` with `null`, and chooses "Open default mosaic"
- **THEN** the case's `requests` holds a `mosaics.open` with the fixture mod's `defaultMosaic` as `mosaic`

### Requirement: Collection explorer
The collection explorer `collection_explorer` SHALL declare `open` for `"*"`, and SHALL list each collection of the catalog, from `catalog.list`, in catalog order, with the title, description and number of tiles it gets from `collections.inspect`. A collection that cannot be inspected SHALL be listed with its source and the error message. A `collections` key in its config SHALL be ignored. Selecting a collection SHALL send `mods.open` for the mod in its config's `viewer`, with the collection's source as the `target` parameter.

#### Scenario: Explorer lists the catalog's collections
- **WHEN** the collection explorer runs with a catalog that lists several collections
- **THEN** its frame lists each of them, in catalog order, with its title, its description and its number of tiles

#### Scenario: Select a collection
- **WHEN** the collection explorer lists a collection and the user selects it
- **THEN** the collection viewer is the visible mod and shows the selected collection's title
- **AND** the app's address is a run link with `mod=collection_viewer` and the selected collection's source as `target`

#### Scenario: Collection that cannot be inspected
- **WHEN** the catalog's collections hold `https://example.org/tiles/missing.yaml`, which answers HTTP 404
- **THEN** the explorer's frame lists `https://example.org/tiles/missing.yaml` with a message that names `404`

#### Scenario: Explorer requests no tile
- **WHEN** the collection explorer runs
- **THEN** no tile file is requested

#### Scenario: Viewer switched off
- **WHEN** `collection_viewer` is switched off and the user selects a collection in the explorer
- **THEN** the explorer stays visible and shows an error that names `collection_viewer`

### Requirement: Collection explorer vanilla config
The collection explorer's vanilla config SHALL use `collection_viewer` as viewer and SHALL hold no `collections` key: the collections it lists are the vanilla catalog's.

#### Scenario: Vanilla config lists the vanilla catalog's collections
- **WHEN** the collection explorer runs in the vanilla app
- **THEN** its frame lists exactly the vanilla catalog's collections, in its order, and selecting one shows it in the collection viewer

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

### Requirement: Collection viewer labels tiles by file name
Each tile of the collection viewer's list SHALL be labeled by the file name of its address, decoded, and SHALL show its full address. When two tiles of the list have the same file name, each of them SHALL be labeled by its parent folder and file name. Selecting a tile SHALL open it (see "Collection viewer opens tiles").

#### Scenario: File name label
- **WHEN** the viewer shows a collection with the tile `https://example.org/tiles/2024__han_kang.md`
- **THEN** that item is labeled `2024__han_kang.md` and shows `https://example.org/tiles/2024__han_kang.md`

#### Scenario: Encoded file name
- **WHEN** the viewer shows a collection with the tile `https://example.org/tiles/caf%C3%A9.md`
- **THEN** that item is labeled `café.md`

#### Scenario: Same file name in two folders
- **WHEN** the viewer shows a collection with the tiles `https://example.org/a/index.md` and `https://example.org/b/index.md`
- **THEN** they are labeled `a/index.md` and `b/index.md`

### Requirement: Collection viewer filters its tiles
The collection viewer SHALL have a filter field. Typing in it SHALL show only the tiles whose label holds the typed text, ignoring letter case, and SHALL say how many tiles are shown out of the collection's. An empty filter SHALL show every tile.

#### Scenario: Filter by file name
- **WHEN** the viewer shows a collection and the user types in the filter, in capital letters, text that the labels of some of its tiles hold in small letters
- **THEN** only the tiles whose label holds that text in any letter case are shown, and the frame says how many are shown out of the collection's number of tiles

#### Scenario: Clear the filter
- **WHEN** the user empties the filter
- **THEN** every tile of the collection is shown

### Requirement: Collection viewer reports a missing or failing target
Without `target`, or with an empty `target`, the collection viewer SHALL say that no collection was given. When the collection named by `target` cannot be inspected, for any reason, it SHALL show the error message.

#### Scenario: Empty target
- **WHEN** the app is opened at `#/run?mod=collection_viewer&target=`
- **THEN** the viewer's frame says that no collection was given

#### Scenario: Collection that cannot be fetched
- **WHEN** the viewer is opened with a target that answers HTTP 404
- **THEN** the viewer's frame shows an error whose message names the target's address and `404`

#### Scenario: Collection whose site refuses the app
- **WHEN** the viewer is opened with a target whose request the browser rejects
- **THEN** the viewer's frame shows an error that names the target's address and says that the site may be unreachable or may not allow this app to read its files

#### Scenario: Collection with the wrong structure
- **WHEN** the viewer is opened with a target collection file that has no `tiles` list
- **THEN** the viewer's frame shows an error whose message says that `tiles` must be a list

### Requirement: Collection explorer cases
The collection explorer's cases SHALL answer `catalog.list` with a catalog of fixture collections before mounting, and SHALL cover listing the catalog's collections as cards, listing a collection that cannot be inspected as an alert, a user collection's badge and mark, "Import…" and "Add by URL…", and selecting a collection: the case answers `mods.open` with `null`, and `requests` shows a `mods.open` for the mod in its config's `viewer` with the selected collection's source as the `target` parameter.

#### Scenario: Selecting a collection in a case
- **WHEN** a case of the collection explorer answers `catalog.list` with a catalog whose `collections` holds one fixture collection, mounts it with a config whose `viewer` is `collection_viewer`, answers `mods.open` with `null`, and selects that collection
- **THEN** the case's `requests` holds a `mods.open` with `mod` `collection_viewer` and `params.target` the fixture collection's source

#### Scenario: Import in a case
- **WHEN** a case of the collection explorer answers `userCatalog.import` with `true` and presses "Import…"
- **THEN** the case's `requests` holds a `userCatalog.import`

### Requirement: Collection viewer cases
The collection viewer's cases SHALL cover showing the name, description, source and tiles of the collection named by its `target` parameter, entry issues, labels of tiles that share a file name, the filter, a missing, empty or failing `target`, and selecting a tile: the case answers `mods.open` with `null`, and `requests` shows a `mods.open` for the mod in its config's `tile_viewer` with the tile's address as `tile` and the collection's source as `params.from`. They SHALL also cover selecting a tile whose `mods.open` is not answered, whose refusal the viewer shows.

#### Scenario: Shared file names in a case
- **WHEN** a case of the collection viewer mounts it with a fixture collection as `params.target` that lists two tiles named `index.md` in two folders
- **THEN** the case finds two items labeled with each tile's parent folder and `index.md`

#### Scenario: Selecting a tile in a case
- **WHEN** a case of the collection viewer mounts it with a fixture collection as `params.target`, answers `mods.open` with `null`, and selects the collection's first tile
- **THEN** the case's `requests` holds a `mods.open` with `mod` `tile_viewer`, that tile's address as `tile` and `params.from` the collection's source

#### Scenario: Refused open in a case
- **WHEN** a case of the collection viewer mounts it with a fixture collection as `params.target` and selects a tile without answering `mods.open`
- **THEN** the viewer still shows the collection, and its `role="status"` region holds the `-32002` refusal's message

### Requirement: Tile viewer
The tile viewer `tile_viewer` SHALL declare `open` for `"*"` and have no tile type. It SHALL show the first tile it receives: a heading, the tile's source, its metadata and its body, drawn by `<tes-tile-body>`. The heading SHALL be the tile's `title` when it is a non-empty string, and the decoded file name of its source otherwise. Without a tile, it SHALL say that no tile was given.

#### Scenario: View a tile
- **WHEN** the app is opened at the run link of `tile_viewer` whose `tile` is a tile with `title: "Kallocain"` and a body
- **THEN** the viewer's frame shows the heading `Kallocain`, the tile's source and its rendered body

#### Scenario: Tile without a title
- **WHEN** the viewer shows the tile `https://example.org/notes/reading_list.md`, which has no `title`
- **THEN** its heading is `reading_list.md`

#### Scenario: No tile
- **WHEN** the app is opened at `#/run?mod=tile_viewer`
- **THEN** the viewer's frame says that no tile was given

### Requirement: Tile viewer draws the tile as one card
The tile viewer SHALL draw the tile as one card: the heading and the source, then a separator and the metadata, then another separator and the body. A tile with an empty body SHALL show neither the second separator nor a body.

#### Scenario: Body in the card
- **WHEN** the viewer shows a tile with metadata and a body
- **THEN** one `<article>` holds the heading, the source, an `<hr>`, the metadata, another `<hr>` and the body, in that order

#### Scenario: Empty body
- **WHEN** the viewer shows a tile whose body is empty
- **THEN** its card ends with the metadata, without a second `<hr>`

### Requirement: Tile viewer shows the metadata
The tile viewer SHALL show the metadata as a description list in frontmatter order, laid out in two columns: each key, with its value beside it. A value that is not a list or a mapping SHALL be shown as written, on the key's row. A list SHALL be a list without bullets, one item per line, in the value column. A mapping SHALL be a nested description list, laid out the same way, in the value column. A tile with empty metadata SHALL show that the file has no metadata instead.

#### Scenario: Nested values
- **WHEN** the viewer shows a tile with `authors: ["Karin Boye"]`, `pages: 156`, `read: true` and `edition: { year: 1940 }`
- **THEN** the metadata lists `authors` with a list holding `Karin Boye`, `pages` with `156`, `read` with `true`, and `edition` with a nested list holding `year` and `1940`, in that order

#### Scenario: Value beside its key
- **WHEN** the viewer shows a tile with `pages: 156` and `genres: ["Dystopian", "Political"]`
- **THEN** `156` is on the same line as `pages`, right of it
- **AND** `Dystopian` and `Political` are on two lines, each right of the key column and without a bullet

#### Scenario: File without metadata
- **WHEN** the viewer shows a markdown file without frontmatter
- **THEN** its frame says that the file has no metadata, and shows the file's text as the body

### Requirement: Tile viewer counts metadata lines
The tile viewer SHALL count the lines of the metadata from its values: a value that is not a list or a mapping takes 1 line, and an image address 2. A list takes the lines of its items, and a mapping those of its values. An empty list or mapping takes 1 line.

#### Scenario: Line counts
- **WHEN** the viewer counts `pages: 156`, `cover: "https://example.org/cover.png"`, `genres: ["Dystopian", "Political"]` and `edition: { year: 1940, place: "Stockholm" }`
- **THEN** they take 1, 2, 2 and 2 lines

### Requirement: Tile viewer collapses long metadata
The tile viewer SHALL show a "Metadata" heading above the metadata. Metadata that takes more than 6 lines SHALL start collapsed, with a button next to the heading that shows all the fields, then shows fewer again. Collapsed, the fields SHALL show in frontmatter order while they fit in 6 lines, and the fields after the first that does not fit SHALL be hidden. Each viewer SHALL start collapsed, also after Previous or Next. Metadata that fits in 6 lines SHALL have no button.

#### Scenario: Long metadata starts collapsed
- **WHEN** the viewer shows a tile with `pages: 156`, `read: true`, `year: 1940`, `language: "Swedish"`, `genres` with 5 items and `source: "https://example.org/books/kallocain"`
- **THEN** it shows `pages`, `read`, `year`, `language`, the first item of `genres` and a line saying `and 4 more`, and hides `source`
- **AND** a button next to the "Metadata" heading says `Show all 6 fields`

#### Scenario: Show all the fields
- **WHEN** the user activates `Show all 6 fields`
- **THEN** every field and every item of `genres` is shown, the `and 4 more` line is hidden, and the button says `Show fewer fields`
- **AND** activating it again shows the collapsed metadata

#### Scenario: Short metadata
- **WHEN** the viewer shows a tile with `title`, `pages` and `read`
- **THEN** every field is shown and there is no button

### Requirement: Tile viewer metadata button looks like a button
The button next to the "Metadata" heading SHALL look like a button without a pointer over it, as the theme's outline button, and SHALL be no taller than the heading.

#### Scenario: Button shape
- **WHEN** the viewer shows a tile whose metadata starts collapsed
- **THEN** the button next to the "Metadata" heading has a visible border and the background of the theme's outline button, `--tes-background`, without a pointer over it
- **AND** it is no taller than the heading

### Requirement: Tile viewer cuts a long list
When collapsed, a list that does not fit SHALL show its first items that fit, followed by a line that says how many more items it has, which counts as one of the 6 lines. The first field SHALL always show, a list at least with its first item.

#### Scenario: Long first list
- **WHEN** the viewer shows a tile whose first field is a list of 20 short items
- **THEN** it shows the first 5 items and a line saying `and 15 more`

### Requirement: Tile viewer links metadata addresses
Each metadata string that is an absolute `http:` or `https:` address SHALL be shown as a link to it with `data-tes-link`, so that following it asks the user as any link of a body does.

#### Scenario: Web address
- **WHEN** the viewer shows a tile with `source: "https://example.org/books/kallocain"`
- **THEN** the value is a link to that address with `data-tes-link`, and clicking it sends `links.open` with that address

### Requirement: Tile viewer shows image thumbnails
When a metadata address's path ends with an image extension (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif` or `.svg`, in any letter case, without its query or fragment), its link SHALL also show a thumbnail of the image, two lines of text high, before the address, loaded lazily. A thumbnail that fails to load SHALL be hidden, leaving the link.

#### Scenario: Image thumbnail
- **WHEN** the viewer shows a tile with `image: "https://media.example.net/covers/Kallocain.JPG?w=200"`, and the image loads
- **THEN** the value is a link to that address that shows a thumbnail of the image, two lines of text high

#### Scenario: Image that fails
- **WHEN** the viewer shows a tile whose `image` ends with `.jpg` and answers HTTP 404
- **THEN** no broken image is shown, and the link to the address is still shown

### Requirement: Tile viewer opens linked tiles
A click on a link of the metadata or of the body whose address's path ends with `.md`, in any letter case, SHALL be cancelled and SHALL send `mods.open` for the mod in the tile viewer's config's `tile_viewer`, with the link's address as `tile`, in a new sandbox. The request SHALL carry the viewer's collection's source as the `from` parameter only when the linked tile is in that collection.

#### Scenario: Link to another tile in the body
- **WHEN** the viewer shows a tile whose body links `./fahrenheit_451.md` and the user clicks the link
- **THEN** a new tile viewer showing that tile is visible, and no action dialog is shown
- **AND** pressing back shows the first tile viewer

#### Scenario: Linked tile outside the collection
- **WHEN** the viewer was opened with `from`, and the user clicks a link to a tile that the collection does not list
- **THEN** the new tile viewer's link has no `from`

#### Scenario: Linked tile in the opening collection
- **WHEN** the viewer was opened with a `collection`, and the user clicks a link to a tile that the collection lists
- **THEN** the new tile viewer's link has that collection's source as `from`

### Requirement: Tile viewer's collection
The tile viewer's collection SHALL be the mount context's `collection` when it is not `null`, and the collection named by the `from` parameter otherwise. With a `collection`, `from` SHALL be ignored. Without either, the viewer SHALL have no collection.

#### Scenario: Opened from the collection viewer
- **WHEN** the viewer is opened with a `tile` and a `from`, and no `collection`
- **THEN** its collection is `from`

#### Scenario: Another collection chosen in the stage bar
- **WHEN** the viewer shows a tile opened from the collection viewer, and the user chooses another collection of twelve tiles in the stage bar's collection list
- **THEN** the visible tile viewer shows the first tile of that collection, with that collection's title and `1 of 12`
- **AND** its Previous button is disabled and its Next button is enabled

#### Scenario: Stale from with a collection
- **WHEN** the viewer is opened with a `collection` and a `from` that names another collection, which also lists the viewer's tile
- **THEN** its frame shows the title of the `collection` and the tile's position in it, not in `from`

#### Scenario: Opened from its default mosaic
- **WHEN** the viewer is opened from its default mosaic
- **THEN** its frame shows the title of the mosaic's collection and `1 of <n>`

#### Scenario: Neither a collection nor from
- **WHEN** the viewer is opened with a `tile` and no `from`
- **THEN** its frame shows the tile, and neither a collection's title nor a position

### Requirement: Tile viewer shows its place in a collection
When the tile viewer has a collection, it SHALL inspect it with `collections.inspect`. When its tile's source is in the collection's tiles, it SHALL show the collection's title, as a button that opens the mod in its config's `collection_viewer` with the collection's source as `target` in a new sandbox, and the tile's position as `<i> of <n>`. Otherwise it SHALL show neither.

#### Scenario: Tile in its collection
- **WHEN** the viewer is opened with the third tile of a collection of sixteen as `tile` and that collection as `from`
- **THEN** its frame shows the collection's title and `3 of 16`

#### Scenario: Open the collection
- **WHEN** the viewer shows its place in a collection and the user activates the collection's title
- **THEN** a collection viewer showing that collection is visible

#### Scenario: Tile no longer in the collection
- **WHEN** the viewer is opened with a `from` collection that does not list its tile
- **THEN** its frame shows the tile, and neither the collection's title nor a position

### Requirement: Tile viewer steps through its collection
When the tile viewer shows its place in a collection, it SHALL have Previous and Next buttons. Each SHALL send `mods.open` for the mod in its config's `tile_viewer` with the neighbouring tile of the collection as `tile`, the collection's source as `from` and `replace` `true`. Previous SHALL be disabled on the first tile and Next on the last; the list SHALL NOT wrap around.

#### Scenario: Next tile
- **WHEN** the viewer shows tile 3 of 16 and the user presses Next
- **THEN** the visible tile viewer shows tile 4 with `4 of 16`
- **AND** pressing back shows what was visible before tile 3 was opened

#### Scenario: Last tile
- **WHEN** the viewer shows tile 16 of 16
- **THEN** the Next button is disabled and the Previous button is enabled

#### Scenario: Next from the opening collection
- **WHEN** the viewer was opened with a `collection` and the user presses Next
- **THEN** the request is a `mods.open` with the second tile of that collection as `tile`, that collection's source as `params.from` and `replace` `true`

### Requirement: Tile viewer reports a collection it cannot read
When the tile viewer's collection cannot be inspected, the tile viewer SHALL still show its tile, without a place in a collection, and SHALL send `ui.notify` with level `"warning"`, the collection's address as `source` and a message that gives the reason.

#### Scenario: Missing from collection
- **WHEN** the viewer is opened with a `from` that answers HTTP 404
- **THEN** its frame shows the tile
- **AND** the sandbox has a warning from the mod whose source is that address and whose text names `404`

### Requirement: Tile viewer vanilla config
The tile viewer's vanilla config SHALL name `tile_viewer` as `tile_viewer` and `collection_viewer` as `collection_viewer`.

#### Scenario: Vanilla config
- **WHEN** `tile_viewer` is inspected
- **THEN** its `config` is `{ "tile_viewer": "tile_viewer", "collection_viewer": "collection_viewer" }`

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

### Requirement: Tile viewer cases
The tile viewer's cases SHALL cover the heading with and without `title`, the metadata with nested values, links and thumbnails, the collapsed metadata with its line count, the button and a long list, a file without metadata, the body, no tile, the place in a fixture collection with Previous and Next sending `mods.open` with `replace` `true`, a tile not in `from`, a `from` that cannot be inspected, and a click on a link to a tile sending `mods.open`.

#### Scenario: Next in a case
- **WHEN** a case of the tile viewer mounts it with the second tile of a fixture collection as its tile and that collection as `params.from`, answers `mods.open` with `null`, and presses Next
- **THEN** the case's `requests` holds a `mods.open` with `mod` `tile_viewer`, the third tile's address as `tile`, the same `params.from` and `replace` `true`

### Requirement: Mosaic explorer
The mosaic explorer `mosaic_explorer` SHALL declare `open` for `"*"`, and SHALL list each mosaic of the catalog, from `catalog.list`, in catalog order, as a card with the title and description it gets from `mosaics.inspect`. A mosaic that cannot be inspected SHALL be listed with its source and the error message. A `mosaics` key in its config SHALL be ignored. While the mosaics load, the list SHALL be busy. The explorer SHALL send no request that loads a mod, collection or tile.

#### Scenario: Explorer lists the catalog's mosaics
- **WHEN** the mosaic explorer runs with a catalog that lists several mosaics, with "List the default mosaics of mods" off
- **THEN** its frame lists each of them, in catalog order, each with its description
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

### Requirement: Mosaic explorer vanilla config
The mosaic explorer's vanilla config SHALL use `mosaic_viewer` as viewer and SHALL hold no `mosaics` key: the mosaics it lists are the vanilla catalog's, which hold no default mosaic of a mod unless "List the default mosaics of mods" is on.

#### Scenario: Vanilla config lists the vanilla catalog's mosaics
- **WHEN** the mosaic explorer runs in the vanilla app, with "List the default mosaics of mods" off
- **THEN** its frame lists exactly the vanilla catalog's mosaics, in its order, and "View" shows one in the mosaic viewer

### Requirement: Mosaic viewer
The mosaic viewer `mosaic_viewer` SHALL declare `open` for `"*"`, and SHALL show the mosaic named by its `target` parameter, using `mosaics.inspect`: title, description, source, its mod, its collection, its config overrides as indented `key: value` lines, its aliases as `field ← names` lines, and each `show` permission with its host, reason and whether it would be granted. It SHALL request no tile.

#### Scenario: View a mosaic with aliases
- **WHEN** the app is opened at the run link of `mosaic_viewer` whose `target` is a mosaic with two aliases and a `show` line the app grants
- **THEN** the viewer's frame shows the mosaic's title, its description and source, one `field ← names` line per alias, and the `show` permission marked as granted
- **AND** no tile file is requested

#### Scenario: View the books mosaic
- **WHEN** the viewer shows a mosaic with the config override `columns: 8` and no aliases
- **THEN** its frame shows the config override `columns: 8` and no aliases

### Requirement: Mosaic viewer shows its mod and collection
The mosaic viewer SHALL inspect the mosaic's mod with `mods.inspect` and show its title, version and API range, marked as matching or not, and SHALL inspect its collection with `collections.inspect` and show its title and number of tiles. A mosaic without a collection SHALL say so. A mod or collection that cannot be inspected SHALL be shown as an alert with its address and the error message, and the rest of the mosaic SHALL still be shown.

#### Scenario: Mod and collection of a mosaic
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

### Requirement: Mosaic viewer reports a missing or failing target
Without `target`, or with an empty `target`, the mosaic viewer SHALL say that no mosaic was given and SHALL have no buttons. When the mosaic cannot be inspected, for any reason, it SHALL show the error message as an alert.

#### Scenario: No target
- **WHEN** the app is opened at `#/run?mod=mosaic_viewer`
- **THEN** the viewer's frame says that no mosaic was given, and has neither "Open mosaic" nor "Check mosaic"

#### Scenario: Mosaic with a format error
- **WHEN** the viewer is opened with a target mosaic file without `title`
- **THEN** the viewer's frame shows an error whose message says that `title` must be a non-empty string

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

### Requirement: Mosaic explorer marks default mosaics
A card of the mosaic explorer for a catalog mosaic with a `defaultOf` SHALL say `Default mosaic of <title>`, with the title of that mod, under the mosaic's title. A card of a mosaic without `defaultOf` SHALL have no such line.

#### Scenario: Vanilla default mosaics
- **WHEN** "List the default mosaics of mods" is on, and the mosaic explorer runs with a catalog that lists mosaics and a mod with a default mosaic
- **THEN** the card of that default mosaic says `Default mosaic of ` and the mod's title, and the cards of the catalog's own mosaics say no such thing

### Requirement: Explorers follow catalog changes
When the mod explorer, the tile explorer, the collection explorer or the mosaic explorer receives `catalog.changed`, it SHALL list the new catalog's entries of its kind, inspected again, in place of its list, without reloading its frame. Its list SHALL be busy while they load.

#### Scenario: Switch turned on behind the explorer
- **WHEN** the mosaic explorer is open, the user switches "List the default mosaics of mods" on in Settings, and opens Mosaics again
- **THEN** the explorer lists the default mosaics after the catalog's own mosaics, and its frame was not reloaded

#### Scenario: Tile imported behind the tile explorer
- **WHEN** the tile explorer is open and the user imports a loose tile through its "Import…"
- **THEN** the explorer lists the new tile, and its frame was not reloaded

### Requirement: Viewer tables stack in a narrow frame
When its frame is narrower than 30rem, the collection viewer's tile table and the mod viewer's and mosaic viewer's permission tables SHALL show each row as a block, its values one under the other, without the header row. A tile SHALL show its label, then its address. A permission SHALL show its category and status, then its host, then its reason. No table SHALL be wider than its frame. In a frame 30rem or wider, the tables SHALL keep their columns.

#### Scenario: Collection viewer on a phone
- **WHEN** the collection viewer shows a collection with a tile named `a_tile_with_a_long_name.md` on a 412×915 viewport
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

### Requirement: Mosaic explorer shows where mosaics live
Each card of the mosaic explorer SHALL show, after its title, a badge for where the mosaic's file lives: "Browser" (secondary) for `place` `"browser"`, or "Remote" (outline) for `"remote"`. A card of a mosaic listed by the user SHALL say `Added by you` under its title, where a default mosaic says `Default mosaic of <title>`.

#### Scenario: Imported and catalog mosaics
- **WHEN** the user imported a mosaic and the mosaic explorer runs with a catalog that lists mosaics
- **THEN** the imported mosaic's card shows "Browser" and says `Added by you`, and each mosaic of the catalog shows "Remote" and no such line

#### Scenario: Badges on a phone
- **WHEN** the mosaic explorer lists an imported mosaic with a long title on a 360×740 viewport
- **THEN** the title wraps, the badge stays beside it or under it without overlapping, and the card does not scroll sideways

### Requirement: Mosaic explorer imports and adds mosaics
The mosaic explorer SHALL have, above its list, an "Import…" button that sends `userCatalog.import` and an "Add by URL…" button that sends `userCatalog.add`, both outline buttons. A refusal SHALL be shown in its `role="status"` region. The explorer SHALL list the new catalog when it receives `catalog.changed`, as it already does.

#### Scenario: Import from the explorer
- **WHEN** the user presses "Import…" in the mosaic explorer, picks `nobel_map.yaml` and presses "Import" in the review
- **THEN** the explorer lists the new mosaic with the "Browser" badge, and its frame was not reloaded

#### Scenario: Buttons on a phone
- **WHEN** the mosaic explorer runs on a 360×740 viewport
- **THEN** "Import…" and "Add by URL…" fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Mosaic viewer shows where a user mosaic comes from
When the viewer's target is a user mosaic of the catalog, read with `catalog.list`, the viewer SHALL show a "Where it comes from" section after "Permissions":
- for a stored mosaic: the folder and the path, or the file name, the import time and the last update time, and a note that it is kept only in this browser and can be exported as a backup;
- for a remote mosaic: that it was added by URL, and when.

A mosaic that is not a user mosaic SHALL have no such section.

#### Scenario: Stored mosaic
- **WHEN** the viewer shows a mosaic imported from `my-mosaics/maps/nobel_map.yaml`
- **THEN** its "Where it comes from" section shows `my-mosaics`, `maps/nobel_map.yaml`, the import time, and the note that it is kept only in this browser

#### Scenario: Catalog mosaic has no origin section
- **WHEN** the viewer shows a mosaic the instance catalog lists
- **THEN** it has no "Where it comes from" section

#### Scenario: Section on a phone
- **WHEN** the viewer shows a stored mosaic with a long path on a 360×740 viewport
- **THEN** the path wraps and the section does not scroll sideways

### Requirement: Mosaic viewer updates, exports and removes user mosaics
For a stored mosaic, the "Where it comes from" section SHALL have "Update from file…", "Export", "History…" and "Remove" buttons, which send `userCatalog.update`, `userCatalog.export`, `userCatalog.history` and `userCatalog.remove` with the target's source, and, when it came from a folder, "Export folder", which sends `userCatalog.exportFolder` with the folder's name. It SHALL say "Unexported changes" while the mosaic is changed since export (see "Changed since export" in `user-catalog`). "Export" SHALL be there whether or not the mosaic has unexported changes, so a copy of the file can always be downloaded. For a remote user mosaic it SHALL have "Remove" only. After a removal, the viewer SHALL say in a `role="status"` region that the mosaic was removed from your catalog, and SHALL hide these buttons. After an update or a restore, it SHALL show the mosaic again, inspected anew.

#### Scenario: Removed from the viewer
- **WHEN** the viewer shows a stored mosaic and the user presses "Remove" and confirms
- **THEN** the viewer says that the mosaic was removed from your catalog and shows no "Update from file…", "Export" or "Remove"

#### Scenario: Updated from the viewer
- **WHEN** the user presses "Update from file…", picks a changed file and presses "Update"
- **THEN** the viewer shows the mosaic's new title and its new update time

#### Scenario: Edited and not exported
- **WHEN** the viewer shows a stored mosaic of the folder `my-mosaics` that was saved after its import
- **THEN** its section says "Unexported changes" and has "Export" and "Export folder"

### Requirement: Mosaic viewer edits mosaics
The mosaic viewer SHALL show an "Edit" button for a stored mosaic, and an "Edit a copy" button for any other, next to "Open mosaic". Each SHALL open edit mode in place, for that mosaic or for a copy of it whose `mod` and `collection` are made absolute (see `mosaic-editing`).

#### Scenario: Edit a copy of a catalog mosaic
- **WHEN** the viewer shows a mosaic the instance catalog lists, with a relative `mod` and `collection`, and the user presses "Edit a copy"
- **THEN** the viewer is in edit mode with the copy's draft, whose `mod` and `collection` are absolute addresses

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

### Requirement: Edit form
The edit mode's "Form" tab SHALL have fields for the title, the description, the mod's address, the collection's address or none, one row per field of the mod's tile type with the names that rename to it, and one row per `show` line with its host and reason, with "Add" and "Remove" for the lines. It SHALL show the draft's `config` read-only, with the mod's default config beside it, and say that config is edited in the YAML tab. Each change SHALL go to the draft through `mosaics.edit`.

#### Scenario: Alias from a suggestion
- **WHEN** the draft pairs a mod with a collection whose tiles name a field of the mod's tile type differently, and the user picks that name among the collection's field names in the field's row
- **THEN** the draft's YAML has `<field>: ["<name>"]` under `aliases`, and the match count rises

### Requirement: YAML tab
The edit mode's "YAML" tab SHALL be a monospace textarea with the draft's text, and SHALL list the draft's errors and warnings under it, each with "Line <n>" when it has a line. While the text has an error that keeps it from being read, the "Form" tab SHALL be disabled and say why.

#### Scenario: Broken YAML
- **WHEN** the user types a tab at the start of line 4 in the YAML tab
- **THEN** the list shows an error with "Line 4", and the "Form" tab is disabled with that reason

### Requirement: Hints while editing
While editing, the viewer SHALL validate the draft with `mosaics.validate` after the user stops typing for half a second, and show the errors, the warnings, and "<matching> of <total> tiles match". A newer validation SHALL replace an older one whose answer arrives later.

#### Scenario: Count after an alias
- **WHEN** the user adds an alias that renames a field of the collection's tiles to a field of the mod's tile type, in a draft whose tiles match only with that alias
- **THEN** after the pause, the viewer shows a higher count of matching tiles than before

### Requirement: The draft is kept
The viewer SHALL keep an unsaved draft in its storage slot, one per target, or per `draft_mod` and `draft_collection` for a new one, and offer it again with "Restore draft" and "Discard" when edit mode opens for the same mosaic. Saving or discarding SHALL drop it. "Cancel" with unsaved changes SHALL ask with `ui.confirm` before leaving edit mode.

#### Scenario: Back and forth
- **WHEN** the user changes the title, goes back to the explorer without saving, and opens edit mode for the same mosaic again
- **THEN** the viewer offers "Restore draft", and restoring it shows the changed title

### Requirement: Saving from the viewer
"Save", and Ctrl+S or Cmd+S in edit mode, SHALL send `userCatalog.save` with the draft's text, the target for a stored mosaic, and `copiedFrom` for a copy. For a new mosaic or a copy, a saved address SHALL make the viewer show that mosaic, replacing its own sandbox with `mods.open` and `replace: true`. For a stored mosaic, it SHALL return to view mode, showing the saved mosaic. `null` SHALL keep edit mode and the draft.

#### Scenario: Save a copy
- **WHEN** the user edits a copy and presses "Save", then "Save" in the confirmation
- **THEN** the viewer shows the new stored mosaic in view mode, and back leads to what was before the copy

### Requirement: Edit mode on a phone
On a 360×740 viewport, edit mode SHALL be one column: the tabs on one row, the form's rows stacking their label above their field, the textarea at full width, and "Save" and "Cancel" at least 32px tall in the save bar at the bottom of the frame, without scrolling sideways.

#### Scenario: Form on a phone
- **WHEN** the viewer edits a draft with three alias rows and two `show` lines on a 360×740 viewport
- **THEN** every row fits the width, labels sit above their fields, and the page does not scroll sideways

#### Scenario: Save bar on a phone
- **WHEN** the viewer edits a draft on a 360×740 viewport, scrolled to the top of the form
- **THEN** "Save" and "Cancel" are visible at the bottom of the frame, each at least 32px tall

### Requirement: Mosaic explorer marks changed mosaics
A card of the mosaic explorer for a stored mosaic that is changed since export (see "Changed since export" in `user-catalog`) SHALL say "Unexported changes" after `Added by you`, as a warning badge, whose text has a contrast of at least 4.5:1 with its fill in the light and in the dark color scheme.

#### Scenario: Saved mosaic in both schemes
- **WHEN** the explorer lists a mosaic saved in the app and never exported, in the light color scheme and then in the dark one
- **THEN** its card shows "Unexported changes" as a warning badge, with text at a contrast of at least 4.5:1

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

#### Scenario: Download a catalog mosaic from the explorer
- **WHEN** the explorer lists a mosaic the instance catalog lists, and the user presses its card's "Download" and presses "Save"
- **THEN** the browser downloads a file named after the last segment of the mosaic's address, with exactly the text that address serves

#### Scenario: Download from the viewer
- **WHEN** the viewer shows a mosaic the instance catalog lists and the user presses "Download" and presses "Save"
- **THEN** the browser downloads a file named after the last segment of the mosaic's address

#### Scenario: No file name in the address
- **WHEN** the user downloads a mosaic whose address ends with `/`
- **THEN** the save confirmation names the file `mosaic.yaml`

### Requirement: Shared parts take their look from the tokens
The styles of the default mods' shared parts SHALL be in the cascade layer `teselarium`, so a mod's own style overrides them as it overrides the base stylesheet, and SHALL take every color, background, border color, font, radius and shadow from the theme's tokens, never from a literal value.

#### Scenario: Shared parts take their values from the tokens
- **WHEN** the default mods are running and the rules the shared parts add to the `teselarium` layer are listed
- **THEN** every color, background, border color, font, border radius and shadow value they set is a `var(--tes-*)` reference

#### Scenario: A mod's style wins over a part
- **WHEN** a default mod adds an unlayered rule that sets `gap: 0` on an element with `data-tes-part="actions"`
- **THEN** that element's computed `column-gap` is `0px`

### Requirement: Viewers share one page layout
The mod viewer, the collection viewer and the mosaic viewer SHALL each start with a header card: an `<article>` holding, in this order, the level 1 heading with the title and its badges, the description, the source, and the viewer's action buttons, its primary action first. Every other part of the page SHALL follow the header card.

#### Scenario: Mosaic viewer header
- **WHEN** the mosaic viewer shows a mosaic
- **THEN** the first `<article>` of its frame holds the level 1 heading with the mosaic's title, its description, its source and the buttons "Open mosaic", "Edit a copy", "Check mosaic" and "Download", "Open mosaic" first
- **AND** that article comes before the mosaic's mod and collection

#### Scenario: Mod viewer header
- **WHEN** the mod viewer shows a mod with a default mosaic
- **THEN** the first `<article>` of its frame holds the level 1 heading with the mod's title and its version badge, its description, its source and the buttons "Open default mosaic", "Run without tiles" and "Check mod", "Open default mosaic" first

#### Scenario: Collection viewer header
- **WHEN** the collection viewer shows a collection
- **THEN** the first `<article>` of its frame holds the level 1 heading with the collection's title, its description and its source, and the tile list follows it

#### Scenario: Header on a phone
- **WHEN** the mosaic viewer shows a mosaic on a 360×740 viewport
- **THEN** all four action buttons are inside the header card, wrapping onto more rows as needed, and the viewer's document cannot scroll sideways

### Requirement: Viewer details are data lists
The viewers SHALL show a thing's details as data lists (`<dl data-tes-variant="data-list">`): the mod viewer's mod details, the mosaic viewer's mod and collection details, and the collection viewer's source.

#### Scenario: Mod details
- **WHEN** the mod viewer shows a mod with an API range, a tile type and a default mosaic on a 1280×800 viewport
- **THEN** "API range", "Tile type" and "Default mosaic" are terms of a data list, each on the same row as its value

#### Scenario: Mod details on a phone
- **WHEN** the mod viewer shows the same mod on a 360×740 viewport
- **THEN** each value is below its term, and the viewer's document cannot scroll sideways

### Requirement: Mosaic viewer groups its parts in cards
After its header card, the mosaic viewer SHALL show the mosaic's mod and its collection as two cards side by side when its frame is 40rem wide or wider, stacked below that width, then a "Details" card with the config and the aliases, then a "Permissions" card.

#### Scenario: Wide frame
- **WHEN** the mosaic viewer shows a mosaic with a mod and a collection on a 1280×800 viewport
- **THEN** the "Mod" card and the "Collection" card are on one row, and the "Details" and "Permissions" cards follow, each below the previous one

#### Scenario: Cards on a phone
- **WHEN** the same mosaic is shown on a 360×740 viewport
- **THEN** the "Collection" card is below the "Mod" card, every card fits the width, and the viewer's document cannot scroll sideways

### Requirement: Titles that open a viewer look like links
A title that opens another viewer SHALL be a `<button data-tes-variant="link">`: the mosaic viewer's mod and collection titles, and the collection viewer's tile names.

#### Scenario: Mod title in the mosaic viewer
- **WHEN** the mosaic viewer shows a mosaic whose mod can be inspected
- **THEN** the mod's title is a button whose computed text color is the value of `--tes-link` and whose text is underlined

#### Scenario: Tile name in the collection viewer
- **WHEN** the collection viewer shows a collection
- **THEN** each tile's name is a button whose computed text color is the value of `--tes-link`

### Requirement: Empty values are empty states
When a viewer has nothing to show for a part, such as a mosaic without aliases or a mod without permissions, it SHALL show an empty state, an element with `data-tes-part="empty"` holding a sentence that says what is missing, instead of "(none)".

#### Scenario: Mosaic without aliases
- **WHEN** the mosaic viewer shows a mosaic without aliases
- **THEN** its "Details" card has an element with `data-tes-part="empty"` whose text is "No aliases", and the frame has no "(none)" text

#### Scenario: Empty state in both color schemes
- **WHEN** the same mosaic is shown in the light and in the dark color scheme
- **THEN** in each color scheme, the empty state's computed text color is the value of `--tes-muted-foreground`

### Requirement: Explorer cards share one layout
In the mod, collection and mosaic explorers, each card SHALL show its title as a heading, then its badges, then its description, then its actions as its last row. Cards on one row SHALL have the same height, with their action rows at the bottom.

#### Scenario: Actions line up
- **WHEN** the mosaic explorer shows two mosaics on one row, whose descriptions have one line and three lines, on a 1280×800 viewport
- **THEN** the "Open" buttons of both cards have the same vertical position

#### Scenario: Cards on a phone
- **WHEN** the mosaic explorer shows two mosaics on a 360×740 viewport
- **THEN** the cards are in one column, each fits the width, and the explorer's document cannot scroll sideways

### Requirement: Actions have icons
The default mods' buttons "Open", "View", "Edit", "Edit a copy", "Check", "Download", "Import", "Add" and "Remove", and the buttons whose text starts with those words, SHALL show an icon before their text. The icon SHALL be hidden from assistive technology, so the button's accessible name stays its text.

#### Scenario: Open button of a mosaic card
- **WHEN** the mosaic explorer shows a mosaic
- **THEN** its "Open" button holds an `<svg aria-hidden="true">` before its text, and its accessible name is still "Open" followed by the mosaic's title

#### Scenario: Icons follow the button's color
- **WHEN** the mosaic viewer shows a mosaic, in the light and in the dark color scheme
- **THEN** in each color scheme, the icon of "Open mosaic" has the computed color of the button's text, the value of `--tes-primary-foreground`

### Requirement: Edit form groups its fields
The edit mode's "Form" tab SHALL group its fields in four `<fieldset>` elements with these legends, in this order: "General" (title, description, mod's address, collection's address), "Aliases", "Sites" and "Config". A group's explanation, when it has one, SHALL be its description (`aria-describedby`).

#### Scenario: Groups of the form
- **WHEN** the viewer edits a draft
- **THEN** the "Form" tab has the groups "General", "Aliases", "Sites" and "Config", in this order, each a group whose accessible name is its legend
- **AND** the "Aliases" group's accessible description is its explanation of what an alias renames

#### Scenario: Groups in both color schemes
- **WHEN** the viewer edits a draft, in the light and in the dark color scheme
- **THEN** in each color scheme, each group's computed border color is the value of `--tes-border` and its border style is `solid`

### Requirement: Edit tabs look selected, not pressed
The "Form" and "YAML" tabs SHALL be the base stylesheet's tabs, with no `data-tes-variant`, so the selected tab is drawn as the selected segment.

#### Scenario: Selected Form tab
- **WHEN** the viewer edits a draft and the "Form" tab is selected
- **THEN** neither tab has a `data-tes-variant` attribute, and the "Form" tab's computed background color is the value of `--tes-card`

### Requirement: Alias fields in a grid
The "Aliases" group SHALL lay out one field per field of the mod's tile type in columns at least 14rem wide, as many as fit. A required field SHALL show its name followed by a "required" badge, and its field's accessible name SHALL still include "required".

#### Scenario: Aliases on a wide frame
- **WHEN** the viewer edits a draft whose mod's tile type declares six fields on a 1280×800 viewport
- **THEN** the alias fields are in at least two columns
- **AND** a required field's name is followed by a badge with the text "required", and its field's accessible name contains the field's name and "required"

#### Scenario: Aliases on a phone
- **WHEN** the same draft is edited on a 360×740 viewport
- **THEN** the alias fields are in one column, each fitting the width

### Requirement: Site rows under one header
The "Sites" group SHALL show the column headings "Host" and "Reason" once, above the rows, and one row per `show` line with its host field, reason field and "Remove" button. The fields SHALL keep the accessible names "Host of site N" and "Reason of site N" without showing them. "Remove" and "Add a site" SHALL show an icon before their text.

#### Scenario: Sites on a wide frame
- **WHEN** the viewer edits a draft with two `show` lines on a 1280×800 viewport
- **THEN** the "Sites" group shows "Host" and "Reason" once, each row's host and reason fields are side by side under them, and the fields' accessible names are "Host of site 1", "Reason of site 1", "Host of site 2" and "Reason of site 2"
- **AND** no visible text "Host of site" is shown

#### Scenario: Sites on a phone
- **WHEN** the same draft is edited on a 360×740 viewport
- **THEN** each row shows its host field above its reason field, both fitting the width, and the column headings are hidden

### Requirement: The save bar stays in view
While editing, the match count, "Cancel" and "Save" SHALL be in a bar at the bottom of the frame that stays in view while the form scrolls. The page SHALL leave room below its last field, so the bar never covers a field when scrolled to the end.

#### Scenario: Save without scrolling
- **WHEN** the viewer edits a draft whose form is taller than the frame, on a 1280×800 viewport, scrolled to the top
- **THEN** "Save", "Cancel" and the match count are visible at the bottom of the frame

#### Scenario: Last field not covered
- **WHEN** the same form is scrolled to the end
- **THEN** the bottom of the "Config" group is above the top of the save bar

#### Scenario: Save bar in both color schemes
- **WHEN** the viewer edits a draft, in the light and in the dark color scheme
- **THEN** in each color scheme, the save bar's computed background color is the value of `--tes-background` and its top border color is the value of `--tes-border`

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

### Requirement: Tile viewer shows stored media
For a metadata value that is the `url` of an entry of the tile's `media`, the tile viewer SHALL show the stored file's name in place of the address, and SHALL show a thumbnail as it does for an image address when the entry's type starts with `image/`.

#### Scenario: Stored cover
- **WHEN** the viewer shows a stored tile whose `cover` is the `blob:` URL of its stored `cover.jpg`
- **THEN** the value shows `cover.jpg` with a thumbnail of the image, two lines of text high

#### Scenario: Stored sound
- **WHEN** the viewer shows a stored tile whose `theme` is the `blob:` URL of its stored `theme.mp3`
- **THEN** the value shows `theme.mp3` with no thumbnail

### Requirement: Mod explorer imports and adds mods
The mod explorer SHALL have, above its list, the "Import…" and "Add by URL…" buttons of the other explorers, which send `userCatalog.import` and `userCatalog.add`. A refusal SHALL be shown in its `role="status"` region. The explorer SHALL list the new catalog when it receives `catalog.changed`.

#### Scenario: Import from the mod explorer
- **WHEN** the user presses "Import…" in the mod explorer, picks the folder `my_mod` and presses "Import" in the review
- **THEN** the explorer lists the new mod with the "Browser" badge, and its frame was not reloaded

#### Scenario: Buttons on a phone
- **WHEN** the mod explorer runs on a 360×740 viewport
- **THEN** "Import…" and "Add by URL…" fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Mod explorer shows where mods live
Each card of the mod explorer SHALL show the place badge and the `Added by you` mark of the other explorers, with the same contrast in the light and the dark color scheme.

#### Scenario: Imported and catalog mods
- **WHEN** the user imported a mod and the mod explorer runs with a catalog that lists mods
- **THEN** the imported mod's card shows "Browser" and says `Added by you`, and each mod of the instance catalog shows "Remote" and no such line

#### Scenario: Badges in both schemes
- **WHEN** the mod explorer lists an imported mod, in the light and then the dark color scheme
- **THEN** the badge's text has a contrast of at least 4.5:1 with its fill in each scheme

### Requirement: Mod viewer updates, exports and removes user mods
For a stored mod, the mod viewer SHALL have "Update from folder…", "Export" and "Remove" buttons, which send `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` with the kind `mod` and the target's source as `entry`, and SHALL say its folder and when it was added and updated. For a remote user mod it SHALL have "Remove" only, and for any other mod none of them.

#### Scenario: Instance mod
- **WHEN** the viewer shows a mod of the instance catalog
- **THEN** it shows no "Update from folder…", "Export" or "Remove"

#### Scenario: Actions on a phone
- **WHEN** the viewer shows a stored mod on a 360×740 viewport
- **THEN** its three buttons fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Mod viewer after a removal or an update
After a removal, the mod viewer SHALL say in a `role="status"` region that the mod was removed from your catalog, and SHALL hide its user mod buttons. After an update, it SHALL show the mod again, inspected anew.

#### Scenario: Removed from the viewer
- **WHEN** the viewer shows a stored mod and the user presses "Remove" and confirms
- **THEN** the viewer says that the mod was removed from your catalog and shows no "Update from folder…", "Export" or "Remove"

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
