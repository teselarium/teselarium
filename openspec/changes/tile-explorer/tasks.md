# Tasks

## 1. `tiles.inspect`

- [x] 1.1 Add a case table of tile sources, titles and labels for the label rule, used by the engine's and the default mods' unit tests, and verify both suites read it
- [x] 1.2 Add `tiles.inspect` to `src/lib/core/engine/tiles_methods.ts`, loading each batch with the tile loader's limit of 6 and resolving metadata paths as for given tiles, and verify with unit tests "Two tiles", "Missing tile" and "Tile without a title"
- [x] 1.3 Check the `open` permission per remote tile origin and the params, and verify with unit tests "Tile on a site not allowed" and "Too many tiles"
- [x] 1.4 Type `tiles.inspect` in `default_mods/mod_api.d.ts`, set `MOD_API_VERSION` to the next free patch (`0.4.3` in the roadmap's order), add its surface guard entry and version note, and verify `npm run build` passes the type test and the guard
- [x] 1.5 Add "label" (of a tile) to the glossary of `docs/teselarium_spec.md`, and verify it states the rule of "Labels of inspected tiles"
- [x] 1.6 Document `tiles.inspect` in the engine README and `docs/mod_plugin_spec.md`, and verify the documented answer matches `mod_api.d.ts`

## 2. The shared tile finder

- [x] 2.1 Write the pure search and filter functions (label, deep metadata strings, body; collection, place, field) in `default_mods/ui/`, and verify with `ui/*.test.ts` each scenario of "Tile explorer search" and "Tile explorer filters"
- [x] 2.2 Build the tile finder part (search field, three native selects, the count line, the list region) from the shared parts, and verify with `ui/*.test.ts` its accessible names and that it calls back with the visible tiles
- [x] 2.3 Add the part to the shared parts table of `default_mods/README.md`, and verify the table names its module

## 3. Tile explorer mod

- [x] 3.1 Create `default_mods/tile_explorer/` (mod file with `open` for `"*"`, `viewer: "tile_viewer"`, entrypoint and tests), listing tiles from the collection indexes and `catalog.tiles` in batches, and verify with cases "Tiles of two collections and a loose tile", "Tile that cannot be read" and "Large catalog"
- [x] 3.2 Draw the cards with the label, place badge, `Added by you`, the collections line and "View", and verify with cases "Tile of two collections" and "Viewing a tile in a case"
- [x] 3.3 Add the shared toolbar ("Import…", "Add by URL…") and follow `catalog.changed`, and verify with a case that answers `userCatalog.import` and with the e2e test "Tile imported behind the tile explorer"
- [x] 3.4 Add e2e tests of the tile explorer on a 360×740 viewport (stacked search and filters, full-width cards, no sideways scroll, 32px targets) and in light and dark (badge contrast, focus ring), and verify they pass
- [x] 3.5 Write `docs/modules/tiles/explorer/README.md`'s tile explorer section, and verify it lists the engine methods the mod uses

## 4. Tile viewer

- [x] 4.1 Move the tile viewer's heading rule to `default_mods/ui/tile_label.ts`, checked against the shared case table, and verify the tile viewer's cases still pass
- [x] 4.2 Add "Export" and "Remove" for user tiles to `default_mods/tile_viewer/` with the shared user entry section, reading the tile's entry from `catalog.list`, with cases for a stored, a remote user and an instance tile, and verify the cases pass
- [x] 4.3 Update `docs/modules/tiles/viewer/README.md`, and verify it describes the new buttons

## 5. Sidebar and Settings

- [x] 5.1 Add the Tiles (`tile_explorer`) and Collections (`collection_explorer`) sections to the vanilla registry, and the tile icon to `src/main/catalog_icons.ts`, and verify with unit tests the scenarios of "Vanilla sections with Tiles and Collections" and "Catalog kind icons"
- [x] 5.2 Verify with unit tests "Tile explorer switched off", "Collection explorer switched off", "Hide Tiles" and "Hide Collections", and with an e2e test the vanilla Settings page's switches
- [x] 5.3 Update the e2e tests that open the collection explorer through the Tiles item to use Collections, add an e2e test of the sidebar on a 360×740 viewport and of the tile icon in light and dark, and verify they pass
- [x] 5.4 Update `docs/modules/main/README.md` (sections) and `docs/modules/README.md` (default mods), and verify they name the tile explorer

## 6. Tile table

- [x] 6.1 Style `<button data-tes-size="icon">` in the base stylesheet as a 2.25rem square keeping its variant, add the icon button pair to the parity gallery and test mod, and its row to the theme's vocabulary table, and verify with `e2e/theme_parity.spec.ts` the scenarios of "Icon buttons" in light and dark
- [x] 6.2 Add the icon button builder to `default_mods/ui/` (icon from `ui/icons.ts`, name in `aria-label`, `data-tes-size="icon"`), with its part style guard entry and its row in the shared parts table of `default_mods/README.md`, and verify with `ui/*.test.ts` its accessible name and markup
- [x] 6.3 Replace the tile explorer's cards with the stacking table in a card (Tile, Collections, Place, a visually hidden Actions heading with the "View" icon button, an alert row for a tile that cannot be read), and verify with the cases "Tile of two collections", "Tile of no collection", "Viewing a tile in a case", the marks, the search and the filters
- [x] 6.4 Update the tile explorer's e2e tests: on a 360×740 viewport (rows stacked as full-width blocks, labels wrapping, no sideways scroll, 32px targets, 32px-square icon buttons), in light and dark (badge contrast, the focus ring of the search field and of a "View" icon button), the import test with `No collection`, and "Tile explorer passes its check" with the new case names; verify they pass
- [x] 6.5 Update `docs/modules/tiles/explorer/README.md` (the table, the icon button) and the theme module's README (the icon button), and verify they describe the table and the vocabulary row

## 7. Release and verification

- [x] 7.1 Add `.changeset/tile-explorer.md` with a patch bump (the mod API takes a patch bump) and a one-line summary: "A Tiles section to browse, search and filter every tile; collections move to their own section"
- [x] 7.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify each passes
