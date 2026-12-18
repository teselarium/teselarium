/**
 * Tests of the tile explorer, which `mods.check` runs after mounting it.
 * Each case answers `catalog.list` with fixture collections and tiles
 * before mounting the explorer, so the cases pass whatever samples and
 * catalog the app ships (default_mods/README.md).
 */

import type { ModTestRegistration } from "../../mod_api.d.ts";
import {
  drawsCardBackground,
  filtersByCollection,
  filtersByFieldAndSearch,
  filtersByPlace,
  importsWhenAsked,
  keepsOwnStylesToLayout,
  listsEachTileOnce,
  listsUnreadableTileAsAlert,
  marksUserTiles,
  namesTheCollectionsOfEachTile,
  opensLooseTileWithoutCollection,
  opensViewerForSelectedTile,
  readsTilesInBatches,
  searchesBody,
  searchesMetadata,
} from "./explorer_cases.ts";
import {
  keepsSelectionAcrossSearches,
  makesCollectionFromThreeTiles,
  offersStoredCollections,
  saysNoStoredCollection,
  selectsAllShown,
} from "./selection_cases.ts";

export default function registerExplorerTests(t: ModTestRegistration): void {
  t.test(
    "lists the tiles of each collection, then the loose ones, each once",
    listsEachTileOnce,
  );
  t.test(
    "lists a tile that cannot be read as an alert",
    listsUnreadableTileAsAlert,
  );
  t.test(
    "reads the tiles 50 at a time, showing each batch",
    readsTilesInBatches,
  );
  t.test(
    "names the collections that list each tile",
    namesTheCollectionsOfEachTile,
  );
  t.test("marks a user tile Added by you", marksUserTiles);
  t.test(
    "opens the viewer for the selected tile, from its collection",
    opensViewerForSelectedTile,
  );
  t.test(
    "opens a tile of no collection without a from",
    opensLooseTileWithoutCollection,
  );
  t.test("searches the metadata values", searchesMetadata);
  t.test("searches the bodies", searchesBody);
  t.test("filters by collection", filtersByCollection);
  t.test("filters by place", filtersByPlace);
  t.test("filters by field, with a search", filtersByFieldAndSearch);
  t.test("imports with an answer", importsWhenAsked);
  t.test("keeps its own styles to layout", keepsOwnStylesToLayout);
  t.test("draws the table on the card background", drawsCardBackground);
  t.test("Selection across searches", keepsSelectionAcrossSearches);
  t.test("selects every shown tile from the header", selectsAllShown);
  t.test("Collection from three tiles", makesCollectionFromThreeTiles);
  t.test("offers the stored collections to add to", offersStoredCollections);
  t.test("No stored collection", saysNoStoredCollection);
}
