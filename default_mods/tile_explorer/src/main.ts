/**
 * Default mod: lists every tile of the catalog once, the tiles of each
 * catalog collection and then the user's tiles that no collection lists,
 * as a table with the collections that list each one, where its file lives
 * and whether the user added it, and opens the viewer for the one the user
 * picks. It reads the collection indexes with `collections.inspect` and the
 * tiles with `tiles.inspect`, 50 at a time, showing each batch as soon as it
 * is read.
 * The search field and the filters find tiles by what they say. "Import…"
 * and "Add by URL…" open the app's user catalog dialogs, and the explorer
 * lists the catalog again when it changes.
 *
 * Like the other default mods, it is built from the default mods' shared
 * interface (default_mods/ui/): the tile finder, and a stacking table in a
 * card, whose "View" is an icon button. Its look comes from the theme and
 * those parts.
 */

import type {
  Catalog,
  InspectedTile,
  ModContext,
  ModEngine,
} from "../../mod_api.d.ts";
import { buildTileFinder } from "../../ui/tile_finder.ts";
import {
  buildExplorerPage,
  renderCollectionAlerts,
  renderReadTiles,
  showTilesLoading,
} from "./explorer_page.ts";
import type { ExplorerView } from "./explorer_view.ts";
import { renderTileTable } from "./tile_table.ts";
import { addReadAddress, listCatalogTiles } from "./tile_listing.ts";
import type { TileListing } from "./tile_listing.ts";
import {
  describeReadProgress,
  readTileBatch,
  splitIntoBatches,
} from "./tile_reading.ts";

/** The viewer opened for a selected tile when the config names none. */
const DEFAULT_VIEWER = "tile_viewer";

/** Starts a listing: the list is busy, and any listing started before is dropped. Returns its number. */
function startListing(view: ExplorerView): number {
  view.listingCount += 1;
  showTilesLoading(view);
  return view.listingCount;
}

/** Records the addresses the batch's tiles were read at, so their membership and marks are found. */
function recordReadAddresses(
  listing: TileListing,
  listed: string[],
  readTiles: InspectedTile[],
): void {
  for (const [index, tile] of readTiles.entries()) {
    addReadAddress(listing, listed[index], tile.source);
  }
}

/**
 * Reads the listing's tiles batch by batch, drawing each batch as soon as
 * it is read and saying how many are read, until a newer listing starts.
 */
async function readListedTiles(
  view: ExplorerView,
  listing: number,
): Promise<void> {
  const total = view.listing.sources.length;
  const readTiles: InspectedTile[] = [];
  view.progress.textContent = describeReadProgress(0, total);
  for (const batch of splitIntoBatches(view.listing.sources)) {
    const batchTiles = await readTileBatch(view.engine, batch);
    if (listing !== view.listingCount) {
      return;
    }
    recordReadAddresses(view.listing, batch, batchTiles);
    readTiles.push(...batchTiles);
    renderReadTiles(view, [...readTiles]);
    view.progress.textContent = describeReadProgress(readTiles.length, total);
  }
  if (total === 0) {
    renderReadTiles(view, []);
  }
}

/** Lists the catalog's tiles and reads them, unless a newer listing started meanwhile. */
async function drawListing(
  view: ExplorerView,
  listing: number,
  catalog: Catalog,
): Promise<void> {
  const tileListing = await listCatalogTiles(view.engine, catalog);
  if (listing !== view.listingCount) {
    return;
  }
  view.listing = tileListing;
  renderCollectionAlerts(view, tileListing);
  await readListedTiles(view, listing);
}

/** Lists the catalog the engine answers now. */
async function listCatalog(view: ExplorerView): Promise<void> {
  const listing = startListing(view);
  const catalog = await view.engine.request("catalog.list", {});
  await drawListing(view, listing, catalog);
}

/** `catalog.changed`: lists the new catalog in place of the list, without reloading the frame. */
function followCatalogChange(view: ExplorerView, catalog: Catalog): void {
  const listing = startListing(view);
  void drawListing(view, listing, catalog);
}

/** Draws nothing: the finder's callback until the view that draws its tiles exists. */
function drawNoTiles(): void {}

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default async function mount(
  engine: ModEngine,
  context: ModContext,
): Promise<void> {
  const view: ExplorerView = {
    engine,
    viewer: String(context.config.viewer ?? DEFAULT_VIEWER),
    finder: buildTileFinder({
      listLabel: "Tiles",
      onChange: drawNoTiles,
    }),
    collectionAlerts: document.createElement("div"),
    progress: document.createElement("p"),
    status: document.createElement("p"),
    listing: {
      sources: [],
      membership: new Map(),
      collections: [],
      userTiles: new Map(),
      failedCollections: [],
    },
    listingCount: 0,
  };
  view.finder.onChange = renderTileTable.bind(undefined, view);
  view.progress.setAttribute("role", "status");
  view.status.setAttribute("role", "status");
  buildExplorerPage(view, context.mod.title);
  engine.on("catalog.changed", followCatalogChange.bind(undefined, view));
  await listCatalog(view);
}
