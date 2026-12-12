# Proposal

## Why

After `unified-import`, tiles are entries of their own and can be in no collection, one or several. But the app can only show tiles through a collection: there is no place to see every tile, find one by what it says, or see which collections hold it. Mods cannot read a tile's metadata outside a mount either: `collections.inspect` gives addresses only.

This is the fourth of five changes (`unified-import`, `stored-media`, `stored-mods`, `tile-explorer`, `collection-editor`), and needs `unified-import`. Its tile list is the one `collection-editor` reuses to pick tiles.

## What Changes

- A new default mod, the tile explorer (`tile_explorer`), lists every tile of the catalog: the user's tiles, and the tiles of every catalog collection, each once.
- Each tile is a card with its label, its place badge, `Added by you` for the user's tiles, the collections that list it or "In no collection", and "View", which opens the tile viewer.
- A search field finds tiles whose label, metadata values or body hold the typed text. Filters narrow the list by collection (or no collection), by place, and by a metadata field the tile has. The list says how many tiles it shows out of how many.
- Tiles are read in batches while the list fills, so a large catalog shows its first tiles at once, with a progress line.
- The explorer has "Import…" and "Add by URL…", as the other explorers do.
- A new engine method, `tiles.inspect`, reads tiles by address and answers their label, metadata and body, without mounting a mod.
- The tile viewer exports and removes user tiles.
- The sidebar's "Tiles" item opens the tile explorer, with a tile icon. The collection explorer moves to a new "Collections" item, with the collection icon, after "Tiles".
- The tile list, its search and its filters are a shared interface part of the default mods, so the collection editor can reuse them.

Mod API: a patch bump, the next after `stored-mods` (`0.4.3` in the roadmap's order). `tiles.inspect` is a new method. Existing methods and keys are unchanged.

Phones and color schemes: on a 360×740 viewport the search field and filters stack above the list, the cards take the full width, and nothing scrolls sideways. The explorer uses the theme's tokens and the shared parts' badges, whose contrast is checked in light and dark. The new tile icon is drawn in the item's text color in both schemes.

## Capabilities

### New Capabilities

None. The tile explorer is a default mod, specified with the others in `default-mods`.

### Modified Capabilities

- `default-mods`: the tile explorer, its search, filters, cases and vanilla config; the tile viewer exports and removes user tiles; the collection viewer's scenarios name the Collections item; explorers follow catalog changes, the tile explorer too.
- `mod-engine-api`: `tiles.inspect`.
- `mod-api-version`: the version's next patch.
- `app-sidebar`: vanilla sections with Tiles (tile explorer) and Collections (collection explorer); the tile icon.
- `app-settings`: the vanilla Settings page has a Collections switch; hiding Tiles and Collections.

## Impact

- `default_mods/tile_explorer/` (new), `default_mods/ui/` (the tile list part), `default_mods/tile_viewer/`, `default_mods/mod_api.d.ts`.
- `src/lib/core/engine/tiles_methods.ts`: `tiles.inspect`, with the tile loader's concurrency limit.
- `src/main/`: the section registry, `catalog_icons.ts` (tile icon), `default_mods.ts`.
- `e2e/`: sidebar and explorer tests that name Tiles.
- Docs: the glossary of `docs/teselarium_spec.md` (a tile's label), `docs/modules/tiles/` (explorer), the engine README, `docs/mod_plugin_spec.md`, `default_mods/README.md`.
