# Tile Explorer, Collection Explorer and Collection Viewer

The tile explorer and the collection explorer are the Explore components for tiles and for tile collections, and the collection viewer the Viewer component of collections; the [tile viewer](../viewer/README.md) is that of tiles. They ship as the default mods `tile_explorer` in `default_mods/tile_explorer/`, `collection_explorer` in `default_mods/collection_explorer/` and `collection_viewer` in `default_mods/collection_viewer/` (see the [default mods folder](../../../../default_mods/README.md)). The vanilla app's Tiles section opens the tile explorer, and its Collections section the collection explorer.

All three are ordinary sandboxed mods. The tile explorer uses only the engine API: `catalog.list` to read the catalog, `collections.inspect` to read the collection indexes, `tiles.inspect` to read the tiles (see [Inspecting tiles](../../lib/core/engine/README.md#inspecting-tiles)), `mods.open` to open the tile viewer, and `userCatalog.import` and `userCatalog.add` for its toolbar; it follows `catalog.changed`. The collection explorer and viewer use only the engine API too: `catalog.list`, for the explorer to read the catalog and for the viewer to find its collection's entry, `collections.inspect` to read a collection's file without loading its tiles (see [Inspecting collections](../../lib/core/engine/README.md#inspecting-collections)), `mods.open`, for the explorer to open the collection viewer and for the viewer to open a tile in the [tile viewer](../viewer/README.md), and the `userCatalog.*` requests, for the user's own collections (see [The user catalog](../../lib/core/engine/README.md#the-user-catalog)). An instantiation can switch them off or replace them by putting another mod in their folder.

## Tile explorer

### What it does

- It lists every tile of the [catalog](../../main/README.md#the-instance-catalog) once, by address. It reads the catalog with `catalog.list`, then the index of each catalog collection with `collections.inspect`, all at once, and lists first the tiles of each collection, in catalog order and then entry order, then the user's tiles (the catalog's `tiles`) that no collection lists. A tile that two collections list is listed once, in the place of the first. Which collections list a tile is read from the same indexes, never stored. A collection that cannot be inspected is shown as an alert, with its source and the error, above the list, and adds no tile.
- It reads the tiles with `tiles.inspect`, 50 at a time, in list order, and shows each batch as soon as it is read, so a catalog with hundreds of tiles shows its first tiles at once. While tiles remain to read, a `role="status"` line under the list says how many are read, such as "Read 50 of 180 tiles"; it is empty once all are read. Until the first batch is shown, the list region ("Tiles") is busy (`aria-busy="true"`) and says "Loading tiles…".
- The tiles are the default mods' tile table (`ui/tile_table.ts`), a stacking table in a card, which the collection viewer's editor shares: one row per tile, in list order, with the columns of selection, "Tile", "Collections", "Place" and "Actions". The theme gives the rows their separators and a highlight on hover.
  - **Selection**: a checkbox per read tile, named "Select <label>", in a target at least 32px square; the header's checkbox, "Select all shown", checks or unchecks every tile the search and filters show, and is mixed while some of them are checked. A selected row has the accent background (`--tes-accent`, its text `--tes-accent-foreground`) besides its checked checkbox, so it is not marked by color alone.
  - **Tile**: the label, what `tiles.inspect` answers and nothing else computes, as text. For a tile that cannot be read, an alert with its address and the error message, such as a missing file and `404`.
  - **Collections**: the titles of the catalog collections that list the tile, such as "Laureates, Books", or "No collection".
  - **Place**: the place badge, "Browser" (secondary) for a stored tile or "Remote" (outline), and "Added by you" for a user's tile (`ui/catalog_marks.ts`, as in the other explorers).
  - **Actions**: a "View" icon button, the eye of `ui/icons.ts` alone in a square outline button (`buildIconButton` in `ui/actions.ts`, `<button data-tes-size="icon">`, see the [theme's vocabulary](../../lib/core/theme/README.md#write-html-get-the-apps-look)), whose accessible name is "View <label>", since the eye says nothing to a screen reader. A tile that cannot be read has none. The column's heading is visually hidden and kept for screen readers. The column leaves room for an "Edit" icon button.
- "View" sends `mods.open` for the mod in its config's `viewer`, with the tile's address as `tile`, and, when a collection lists it, the first such collection's source as the `from` parameter, so the tile viewer shows its place there. The explorer stays open behind it. When the viewer cannot be opened, the error goes to the last `role="status"` region.
- The tile finder (`ui/tile_finder.ts`, the default mods' shared part, which the collection editor reuses) sits above the table: a `<search>` with a "Search" field and three native selects, "Collection" (All, each catalog collection that lists a read tile, and No collection), "Place" (All, Browser, Remote) and "Field" (Any, and each metadata field name of the read tiles, sorted), then an `<output>` that says how many tiles are shown out of how many are read, such as "1 of 12 tiles". The search shows the tiles whose label, metadata strings (in lists and nested mappings too) or body hold the typed text, ignoring letter case; a tile that cannot be read is found by its address. The filters and the search combine. The options follow the tiles as they are read, so a field appears once a tile that has it is read. When nothing matches, the list says "No tile matches the search and filters."; with no tile at all, "No tiles in the catalog.". The search and filters are pure functions, `ui/tile_search.ts`.
- Above all of it, "Import…" and "Add by URL…" are the shared user catalog toolbar, as in the other explorers. A refusal goes to the last `role="status"` region.
- While any tile is checked, an action bar, the page's last element, stays at the bottom of the frame: an `<output>` that says how many are selected, such as "2 tiles selected", then "New collection…", "Add to collection…" and "Clear". Changing the search or the filters keeps the selection: it holds tiles by address, not rows.
  - "New collection…" asks for a "Title" in the bar, then "Create" starts a draft with `collections.draft` in mode `new`, sets the title and the selected tiles, in list order, with `collections.edit`, and sends `userCatalog.save` with the kind `collection` and no `entry`. The app's "Save collection" confirmation lists them; once saved, the explorer clears the selection and opens the collection viewer (its config's `collection_viewer`) for the new collection with `mods.open`. A missing title says so in the status region.
  - "Add to collection…" offers the user's collections stored in this browser, by title, in a native select, "Collection", then "Add": it starts the chosen collection's draft with `collections.draft` in mode `edit`, reads its tiles with `collections.validate`, appends the selected tiles it does not list with `collections.edit`, keeping its entries as written, and sends `userCatalog.save` with that collection as `entry`. Once saved, the selection is cleared. With no stored collection, the bar says "You have no collection of your own yet." and offers "New collection…".
  - "Cancel" goes back to the bar's actions, and a refused request goes to the last `role="status"` region.
- When the catalog changes (`catalog.changed`), it lists and reads the new catalog's tiles in place of its list, without reloading its frame, so a saved collection's tiles name it in their Collections cell. The latest catalog wins.

It gets its look from the theme and the shared parts: the stacking table in a card, the icon button, the finder's layout, the badges and the alerts. The explorer has no CSS of its own. On a frame narrower than 30rem, such as a 360×740 phone's, the search field and the selects stack above the table, each the full width, and each row of the table is a block the full width, its checkbox first, then its other cells one under the other, with its header row hidden visually but for "Select all shown"; long labels wrap, so nothing scrolls sideways, and the action bar stays at the bottom of the frame. The selects and buttons are at least 32px tall, and the "View" icon buttons 2.25rem square. The badges keep a contrast of at least 4.5:1, and the search field, the selects and the icon buttons their focus ring, in both color schemes.

### Config

`default_mods/tile_explorer/mod_conf.yaml`:

```yaml
mod:
  title: "Tiles"
  version: "0.1.0"
  api: "^0.4.4"
  description: "Lists every tile of the catalog, with the collections that list it, finds tiles by what they say, opens them in the tile viewer, and gathers the ones you select into your collections."
  entrypoint: "./main.js"
  test_path: "./test.js"
  config:
    viewer: "tile_viewer"
    collection_viewer: "collection_viewer"
  permissions:
    open:
      - host: "*"
        reason: "Reads the tiles of the app's collections and opens the one you pick"
```

- `viewer`: the mod reference opened by "View". `tile_viewer` is the default mod name of the tile viewer, and the default when the config names none.
- `collection_viewer`: the mod reference a new collection opens in, `collection_viewer` by default.
- `api: "^0.4.4"`: the first mod API with `collections.draft` and `collections.edit`, and `tiles.inspect` since `0.4.3`.
- `open` for `"*"`: the explorer inspects collections and tiles, and opens the viewer, from any site. Stored tiles need no permission. It is granted because the explorer is served from the app's origin.

## Collection explorer

### What it does

- Above its list, "Import…" sends `userCatalog.import`, which opens the app's import dialog, and "Add by URL…" sends `userCatalog.add`, the app's "Add by URL" dialog: outline buttons, the default mods' shared user catalog toolbar (`ui/catalog_toolbar.ts`), the mosaic explorer's too. They fit a phone's width, on one row or wrapped, each at least 32px tall. A refusal, such as a hidden mod's, goes to the `role="status"` region. What they add is listed when `catalog.changed` comes, without a reload.
- While the collections load, its list region ("Collections") is busy (`aria-busy="true"`) and says "Loading collections…".
- It reads the collections of the [catalog](../../main/README.md#the-instance-catalog) with `catalog.list`. For each of them, in catalog order, it sends `collections.inspect` and lists the collection as a card with its title, then a badge for where its file lives, "Browser" (secondary) for `place` `"browser"` or "Remote" (outline) for `"remote"`, and "Added by you" under the title for a collection the user listed (`ui/catalog_marks.ts`, shared with the mosaic explorer, with the same contrast in both color schemes), its description, its number of tiles (such as "17 tiles") and a "View" button, at the card's bottom, whose accessible name is "View <title>" so a screen reader still names the collection. A collection that cannot be inspected is listed as an alert with its source, the resolved address, and the error message (for example a missing collection file and `404`).
- When the catalog changes (`catalog.changed`), it lists the new catalog's collections in place of its list, inspected again, without reloading its frame. The list is busy meanwhile, and the latest catalog wins.
- When the user selects a collection, it sends `mods.open` for the mod in its config's `viewer`, with the collection's source as the `target` parameter. The stage opens the viewer in a new sandbox, and the explorer stays open behind it, so back returns to it as it was left. When the viewer cannot be opened, for example because it is switched off, the error goes to a `role="status"` region and the explorer stays visible.
- It never requests a tile: the number of tiles is the length of the index's `tiles`.

It gets its look as the [mod explorer](../../mods/explorer/README.md) does, from the default mods' shared card grid: each collection is an `<article>`, drawn as a card, with "View" and its icon at the bottom, a failure is a `role="alert"` element, the loading list is `aria-busy`, and the explorer has no CSS of its own.

### Config

`default_mods/collection_explorer/mod_conf.yaml`:

```yaml
mod:
  title: "Collections"
  version: "0.1.0"
  api: "^0.4.0"
  description: "Lists tile collections and opens them in the collection viewer."
  entrypoint: "./main.js"
  test_path: "./test.js"
  config:
    viewer: "collection_viewer"
  permissions:
    open:
      - host: "*"
        reason: "Lists the app's collections and opens the one you pick"
```

- `viewer`: the mod reference opened for a selected collection. `collection_viewer` is the default mod name of the viewer, and the default when the config names none.
- The collections it lists are the catalog's, whose lists the instantiation sets in the instance catalog (`src/main/instance_catalog.ts`); the vanilla instance catalog lists the two sample collections of `samples/tiles/`: the Nobel Prize in Literature laureates, then their books, and none of the collections the mods' default mosaics name. A `collections` key in its config is ignored.
- `open` for `"*"`: the explorer inspects collections and opens the viewer from any site. It is granted because the explorer is served from the app's origin.

## Collection viewer

### What it does

- It reads its `target` parameter. Without one, or with an empty one, it says "No collection was given." and sends nothing.
- Otherwise it sends `collections.inspect` with the target, and shows "Loading the collection…" as `aria-busy` meanwhile. When the collection cannot be inspected, for any reason, it shows the error message as an alert: a missing file names the address and `404`, a file without a `tiles` list says that `tiles` must be a list, and a site that refuses the app says that the site may be unreachable or may not allow this app to read its files.
- It shows the collection in a header card, as the other viewers do: the title as the page's level 1 heading, the description and the source, as a data list. Its one action is "Edit", for a collection stored in this browser, or "Edit a copy", for any other, an outline button that opens edit mode in place (see [Edit mode](#edit-mode)).
- "Where it comes from", only for a collection the catalog lists as the user's (`listedBy: "user"`, read with `catalog.list`, which it follows with `catalog.changed`): the default mods' shared user entry section (`ui/user_entry_section.ts`), as in the mosaic viewer. For a stored collection, its "Folder" and "Path", or its "File", when it was "Imported" and last "Updated", "Unexported changes" while it has some, the note that it is kept only in this browser, then "Update from file…", "Export", "History…" (outline buttons, sending `userCatalog.update`, `userCatalog.export` and `userCatalog.history` with the kind `collection` and the collection's source as `entry`) and "Remove" (destructive, `userCatalog.remove`). For a collection added by URL, "You added it by URL on <time>." and "Remove" only, and for any other collection no section. After a removal, a `role="status"` message under the header says "The collection was removed from your catalog." and the section has no buttons: the collection's tiles stay in the catalog. After an update, or a restore from the history, it inspects the collection anew and shows it again. A refusal is shown as an alert in the same place. On a phone the three buttons fit the width, wrapped as needed, each at least 32px tall.
- When the collection has entry issues, an "Entry issues" section lists each one with its level as a badge (`destructive` for an error, `warning` for a warning), its message and its source. There is no such section when there are none.
- A "Tiles" section lists the tiles, in entry order, as a table in a card (an `<article>`): the theme gives the rows their separators and a highlight on hover. The "Tile" column holds each tile's label as a link button (`data-tes-variant="link"`) named after it, since it opens another viewer, the file name of its address, decoded (`caf%C3%A9.md` is labeled `café.md`; a name that is not valid percent-encoding is kept as it is), and the "Address" column its full address, in muted text. When two tiles share a file name, each is labeled by its parent folder and file name (`a/index.md`, `b/index.md`). The rare labels that still clash are kept: the addresses tell them apart. The table is the default mods' shared stacking table: in a frame narrower than 30rem, such as a phone's, each tile is a block, its label, then its address below it, each across the card, without the header row, so no column is squeezed and the table is never wider than the frame. The header row is hidden visually, not removed, and the table's parts carry explicit table roles (`table`, `rowgroup`, `row`, `columnheader`, `cell`), so assistive technology still reads it as a table whatever its layout.
- A "Filter by file name" search field, at most 24rem wide, shows only the tiles whose label holds the typed text, ignoring letter case. It matches the label, the file name (with its folder when two tiles share one), not the address, which most tiles of a collection share up to the file name. A muted line under it, outside the card, says how many are shown, such as "Showing 2 of 17 tiles". The line is `aria-live="polite"`, so screen readers announce it, rather than `role="status"`, which the theme draws as a box. Hidden rows get the `hidden` attribute. An empty filter shows every tile. The field is outside any form, since the mod's sandbox does not allow forms.
- Selecting a tile sends `mods.open` for the mod in its config's `tile_viewer`, with the tile's address as `tile` and the collection's source as the `from` parameter: the stage opens the [tile viewer](../viewer/README.md) in a new sandbox, which shows the tile with its place in the collection, and the collection viewer stays open behind it, so back returns to it as it was left. When the tile viewer cannot be opened, for example because it is switched off (`-32003`), the error goes to a `role="status"` region at the end of the page, apart from the tile count, and the collection viewer stays visible. Hidden rows keep their buttons out of the tab order.
- In view mode it never requests a tile itself: the tile viewer it opens loads the selected one.

Its labels and its filter are pure modules, `src/tile_labels.ts` and `src/tile_filter.ts`, which its test cases call directly. Its own CSS sets layout only.

### Edit mode

Edit mode edits a draft: the full text of a collection file (see [Collection drafts](../../lib/core/engine/README.md#collection-drafts)). The app reads and writes the YAML: the viewer starts the draft with `collections.draft`, sends each change of the form with `collections.edit`, which keeps the file's comments and each kept tile entry as written, and fills the form from the `draft` of the latest `collections.validate` answer, so it never parses YAML. It is the default mods' shared editor (`ui/draft_editor.ts`), the [mosaic viewer](../../mosaics/viewer/README.md#edit-mode)'s too, so the two editors work alike.

**Where it starts.** "Edit" and "Edit a copy", or the `mode` link parameter: `edit` for the stored `target`, with `collections.draft` in mode `edit`, whose "Save" sends `userCatalog.save` with the target as `entry`; `copy` for a copy of the `target`, with `collections.draft` in mode `copy`, whose relative tile paths the engine made absolute, and whose "Save" sends `copiedFrom`. `mode=edit` for a collection that is not stored shows the collection with the alert "Only collections stored in this browser can be edited. Use "Edit a copy" to save a copy of your own.", and any other value `The mode "<mode>" is not one of edit, copy.` The heading is `Edit "<title>"` or `Copy of "<title>"`.

**The page.** A kept draft's notice, the "Form" and "YAML" tabs, the problems of the latest validation, then the save bar:

- "Form" has "General", the title and the description fields, their names above them, and "Tiles", the draft's tiles as the tile explorer's table (`ui/tile_table.ts`) with the columns Tile, Place and Actions, in entry order. Each tile goes by its label, read with `tiles.inspect`, or by its file name until it is read. Its Actions cell holds three outline icon buttons, "Move <label> up" (arrow up), "Move <label> down" (arrow down) and "Remove <label>". "Move up" swaps the tile with the one before it, which moves around it, so the pressed button keeps the focus, named after the same tile, and pressing it again moves the tile on; at the ends of the list the buttons are `aria-disabled`. "Remove" gives the focus to the next tile's "Remove", or to "Add tiles…". An entry that does not resolve, such as a relative `path` in a copy, is an alert row with its entry as written, its error and a "Remove" icon button. The form keeps its tiles as the user changes them, and sends the whole list, `tiles` of `collections.edit`, after each change, one edit after the other; an entry that does not resolve is named by its position (`{ entry }`).
- "Add tiles…" shows, in place of the form, the tile explorer's search, filters and table (`ui/tile_finder.ts`, `ui/tile_listing.ts`, `ui/tile_reading.ts`), listing the catalog's tiles as the tile explorer does, with the selection column and no Actions column, the tiles the draft lists checked and disabled, then "Add" and "Cancel". "Add" appends the checked tiles to the form, in list order, and `collections.edit` writes each as the [tile reference rule](../../lib/tile/README.md#collection-drafts) says; both give the focus back to "Add tiles…".
- "YAML" is the draft's text in a monospace textarea named "Collection file", with its problems under it, each with "Line <n>" when it has one. While the text cannot be read, the "Form" tab is disabled and says why. The viewer validates the draft half a second after the user stops typing, and a newer validation replaces an older one.
- The save bar, sticky at the bottom of the frame: the tile count, such as "10 tiles", then "Save", and Ctrl+S or Cmd+S, and "Cancel". A saved copy replaces the viewer's sandbox with the viewer of the saved collection (`mods.open` with `replace: true`); a saved stored collection is inspected anew and shown in view mode; `null` keeps edit mode and the draft. "Cancel" with unsaved changes asks with `ui.confirm` first.
- The unsaved draft is kept in the viewer's storage slot, `draft:<target>` or `draft:copy:<target>`, and offered again with "Restore draft" and "Discard" when edit mode opens for the same collection. Saving, discarding or cancelling drops it.

**On a phone and in both schemes.** Below 30rem the form is one column: the tabs on one row, each field's name above it, each tile row a full-width block whose label wraps, its icon buttons at least 32px square, and the picker stacked as in the tile explorer, without scrolling sideways. The icon buttons keep the base stylesheet's focus ring in light and in dark.

### Config and permission

`default_mods/collection_viewer/mod_conf.yaml`:

```yaml
mod:
  title: "Collection Viewer"
  version: "0.1.0"
  api: "^0.4.4"
  description: "Shows a tile collection's title, description, entry issues and tiles, without loading them."
  entrypoint: "./main.js"
  test_path: "./test.js"
  config:
    tile_viewer: "tile_viewer"
  permissions:
    open:
      - host: "*"
        reason: "Shows the collection you are viewing and opens the tiles you pick"
```

- `tile_viewer`: the mod reference opened for a selected tile. `tile_viewer` is the default mod name of the tile viewer, and the default when the config names none. What the viewer shows comes from its `target` parameter.
- `api: "^0.4.4"`: the first mod API with `collections.draft`, `collections.validate` and `collections.edit`.
- `open` for `"*"`: the viewer inspects a collection, starts its draft, reads its tiles and the catalog's in edit mode, and opens the tile viewer from any site, since `collections.inspect`, `collections.draft`, `tiles.inspect` and `mods.open` are all checked against `open`. It is granted because the viewer is served from the app's origin.

## Tests

The tile explorer's cases ship in `default_mods/tile_explorer/test/`, built into `test.js`. They answer `catalog.list` with the fixture collections and tiles of its `fixtures/` folder (two collections that share a tile, a collection with a missing tile, and a loose tile) before mounting, and check the list's order, a tile that cannot be read, the batches of a 180-tile catalog and their progress line, the table's Collections and Place cells, the search, each filter, "Import…" and the "View" icon button, answering `mods.open` with `null` to check the request, the selection across searches and from the header, "New collection…" from three tiles, answering `userCatalog.save` and `mods.open`, the stored collections "Add to collection…" offers, and the notice without any. A case cannot add tiles to a stored collection, since its fixtures are not stored in a browser: the e2e tests do. The search and filter functions and the finder's controls are unit tested in `default_mods/ui/tile_search.test.ts` and `default_mods/ui/tile_finder.test.ts`. `e2e/default_mods.spec.ts` runs the cases in the app, and checks what a case cannot see: tiles imported through "Import…" listed without a reload, the layout on a 360×740 viewport (rows stacked as full-width blocks, 32px targets, square icon buttons), and the badges' contrast and the focus ring of the search field and of a "View" icon button in light and dark; the selection on a phone (each stacked row's checkbox first, a 32px target, and the action bar at the bottom of the frame), the selected row's background and text contrast in both schemes, and both actions end to end, saving a new collection of three stored tiles and adding two to a stored collection, whose Collections cells then name it. The icon button itself is checked by `e2e/mod_theme.spec.ts` and the parity check.

The tests of the collection explorer and viewer ship with them, in `test/`, built into `test.js` and declared with `test_path`, so checking `collection_explorer` or `collection_viewer` in the mod viewer runs them (see [Tests](../../../../default_mods/README.md#tests) in the default mods folder). They mount the mod with the fixture collections of its `fixtures/` folder, which the explorer's cases give it by answering `catalog.list`, and check what it draws, the requests it sends and its look. The explorer's cases also check a user collection's badge and mark, and "Import…" and "Add by URL…", answering their requests; the viewer's cases answer `catalog.list` with the shown collection as a stored, a remote and an instance collection, and remove a stored one. Its edit cases start a copy, refuse `mode=edit` for a remote collection, send "History…" for a stored one, remove and move tiles in the form, show a broken YAML line, add two tiles from the picker, keep and restore a draft, and save a copy, answering `userCatalog.save` and `mods.open`. The collection viewer's cases also select a tile, answering `mods.open` with `null` to check the request, or leaving it unanswered to check that the refusal (`-32002`) is shown. `e2e/default_mods.spec.ts` tests what a case cannot see: the sandbox, the stage, the links they open, a site that refuses the app, that the explorer requests no tile, that a tile selected in the viewer opens in the tile viewer with its place in the collection, that a collection imported from the explorer is listed without a reload, the badges and buttons on a 360×740 viewport with the badges' contrast in light and dark, that removing a collection from the viewer keeps its tiles, and edit mode: its tile rows and save bar on a 360×740 viewport, the icon buttons' focus ring in light and dark, "Move up" with the Enter key, and a save that adds a stored tile, end to end.

## Links

For an app at `https://example.org/`:

| Link | Shows |
|---|---|
| `https://example.org/#/run?mod=tile_explorer` | the tile explorer, in the Tiles section |
| `https://example.org/#/run?mod=collection_explorer` | the collection explorer, in the Collections section |
| `https://example.org/#/run?mod=collection_viewer&target=./samples/tiles/literature_nobel_laureates/collection.yaml` | the viewer, showing the sample collection of Nobel laureates |
| `https://example.org/#/run?mod=collection_viewer&target=https%3A%2F%2Fexample.org%2Fsamples%2Ftiles%2Fliterature_nobel_laureates%2Fcollection.yaml` | the same collection, by its source (what the explorer opens) |
| `https://example.org/#/run?mod=collection_viewer` | "No collection was given." |

Selecting `Nobel Prize in Literature laureates` in the explorer opens `#/run?mod=collection_viewer&target=https%3A%2F%2Fexample.org%2Fsamples%2Ftiles%2Fliterature_nobel_laureates%2Fcollection.yaml`. A viewer the explorer opened stays in the Collections section, also after a reload. A viewer link that is shared and opened on its own was opened by no section's mod, so it is in no section, and no sidebar item is current.

Selecting the first tile, `2010__mario_vargas_llosa.md`, in that viewer opens `#/run?mod=tile_viewer&tile=https%3A%2F%2Fexample.org%2Fsamples%2Ftiles%2Fliterature_nobel_laureates%2F2010__mario_vargas_llosa.md&from=https%3A%2F%2Fexample.org%2Fsamples%2Ftiles%2Fliterature_nobel_laureates%2Fcollection.yaml`, which stays in the Collections section too.
