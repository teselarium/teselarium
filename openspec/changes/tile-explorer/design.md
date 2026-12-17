# Design

## Context

After `unified-import`, `catalog.list` answers `tiles`, the user's tiles, and the catalog's collections, each readable with `collections.inspect` as an index of tile addresses, without loading tiles. The collection viewer already filters its tiles by label with a pure function (`collection_viewer/src/tile_filter.ts`). Mods cannot read a tile's metadata or body outside their mount context, so a tile explorer needs a new engine method. The default mods share interface parts in `default_mods/ui/`.

## Goals / Non-Goals

**Goals:**

- One place to see every tile of the catalog, its collections, and find it by what it says.
- A tile list, search and filters that `collection-editor` reuses to pick tiles.
- A catalog with hundreds of tiles shows its first tiles at once.

**Non-Goals:**

- Filters that know tile types: tiles of collections meant for different mods follow different types, and a type comes from a mod, not from a tile.
- Thumbnails in the explorer's rows: "View" opens the tile viewer, which shows them.
- A persistent search index.
- Selecting several tiles at once: that comes with `collection-editor`'s picker.

## Decisions

### `tiles.inspect` reads tiles in batches

The explorer builds its list of addresses from the collection indexes and `catalog.tiles`, then asks `tiles.inspect` for 50 at a time. The engine loads each batch with the tile loader's limit of 6 parallel requests, and answers plain data: label, metadata (relative paths resolved), body as written, or the error. The body is included so the search can look in it; tiles are text, at most 1 MB each.

*Alternative:* a `tiles.list` that answers every tile of the catalog. Rejected: one answer would wait for the slowest tile, and the explorer would show nothing until then.

*Alternative:* mount the explorer with all tiles as its context. Rejected: the mount context is for the tiles a mod works on, it is validated against a tile type, and it would wait for every tile before the mod starts.

### One rule for a tile's label

A tile's label, its `title` when it is a non-empty string and the decoded file name of its source otherwise, is today worked out by the tile viewer for its heading. It becomes one function in `default_mods/ui/tile_label.ts`, which the tile viewer imports, and which the engine's `tiles.inspect` mirrors: the engine cannot import from `default_mods/`, so a shared case table of sources, titles and labels, used by the engine's unit tests and by `ui/*.test.ts`, keeps both sides answering the same label. The explorer's rows and the editor's rows show the `label` that `tiles.inspect` answers, and compute nothing.

### The tile viewer's user entry buttons

The tile viewer's "Export" and "Remove" use the shared user entry section that `unified-import` moved to `default_mods/ui/`, with the kind `tile`.

### Membership from the indexes

The explorer reads which collections list a tile from the same collection indexes it used to build its list. Nothing is stored, as `unified-import` decided. A tile listed by `url` in one collection and by `path` in another is the same tile when both resolve to the same address.

### The shared tile finder

The list, the search field, the three filters and the "n of m tiles" line are one part, `default_mods/ui/tile_finder.ts`. It takes the read tiles and the membership map, and calls back with the visible tiles. The search and filter functions are pure and tested apart from the DOM. The tile explorer draws the visible tiles as its table; `collection-editor` will add checkboxes to pick tiles. The collection viewer keeps its own filter by label, a different meaning (find a tile in this collection's list), so it does not use this part.

### Tiles as a table

The explorer shows its tiles as a table in a card, built on the default mods' stacking table, as the collection viewer lists a collection's tiles: Tile (the label, as text), Collections (their titles, or "No collection"), Place (the place badge and "Added by you") and Actions. Fixed columns let the eye run down a column to compare tiles, and below 30rem each row stacks as a block, so a phone never scrolls sideways. The Actions column holds a "View" icon button named `View <label>`, and leaves room for an "Edit" icon button later; the label stays text, so a row has one control per action. The Actions heading is visually hidden, since the icons need no caption.

*Alternative:* cards in the shared card grid, as the other explorers. Rejected: three cards to a row, each with its own badges and line, are hard to read and compare.

*Alternative:* a list, one tile per row with its details on a second line. Rejected: the badges and collections sit wherever the label ends, so tiles cannot be compared down a column.

*Alternative:* a sheet, one column per metadata field. Rejected: tiles of different collections follow different types, so most cells are empty and the columns grow with every field read, and on a phone it scrolls sideways.

### Icon buttons in the theme

An icon-only button is a general pattern, shadcn's `Button size="icon"`, so it joins the theme's vocabulary rather than being a default mods' part: in mods, `data-tes-size="icon"` on a `<button>`, styled by the base stylesheet as a 2.25rem square that keeps the button's variant, with its name in `aria-label`. The parity check compares it with the app's. A small shared builder in `default_mods/ui/` makes the button with its icon (`ui/icons.ts`) and accessible name, so "View" and a later "Edit" are built alike. No tooltip explains the icon: touch devices cannot show one, so the eye and the pencil carry the meaning, and the accessible name carries it for screen readers.

### Sidebar sections

"Tiles" now names the tile explorer, the content's smallest unit, and the collection explorer becomes "Collections". Both are optional mod-link sections. The section registry is instance configuration: an instantiation that kept the old meaning of "Tiles" keeps its own registry until it updates. The tile icon is a new drawing in `catalog_icons.ts`, in lines like the collection and mod icons.

### Filters as native selects

The filters are native `<select>` elements, styled by the base stylesheet, which work with a keyboard and on touch with no extra code. Their options are built from the read tiles, so a field appears once a tile that has it is read.

## Risks / Trade-offs

- [A remote catalog with thousands of tiles means thousands of requests] → They run 6 at a time, 50 per batch, and the list is usable from the first batch. A later change can stop reading after a limit and read more on demand.
- [Search covers only the tiles read so far] → The status line says how many are read, so a search that finds nothing while tiles remain says it is still reading.
- [Renaming the Tiles item changes where users find collections] → The Collections item comes right after Tiles, with the same icon the Tiles item had.
- [A field name filter lists every field of every tile] → Names are sorted, and the select stays one control.

## Migration Plan

Instantiations that copied the vanilla section registry get the new Tiles and Collections items when they update it. Section ids follow the labels: the Tiles section keeps the id `tiles`, now for the tile explorer, and the Collections section takes the new id `collections`. Remembered switches are kept by id, so a Tiles switch the user turned off now hides the tile explorer, and the Collections section starts on.
