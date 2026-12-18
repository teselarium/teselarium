import type {
  CatalogEntry,
  InspectedTile,
  ModEngine,
  ModOpenParams,
} from "../../mod_api.d.ts";
import type { TileFinder } from "../../ui/tile_finder.ts";
import { describeError } from "./error_messages.ts";
import type { TileListing } from "../../ui/tile_listing.ts";

/**
 * What the explorer draws in and opens with: the engine, the viewer's mod
 * reference, the tile finder and its list region, the region of the
 * collections that cannot be read, the reading progress, the status region
 * for refusals and errors from opening the viewer, the current listing, and
 * the count of listings started, so only the latest one is drawn; then the
 * selected tiles, by address, which searches and filters keep, the action
 * bar they show, and the user's stored collections they can be added to.
 * Mutable.
 */
export interface ExplorerView {
  engine: ModEngine;
  viewer: string;
  /** The mod reference a new collection opens in. */
  collectionViewer: string;
  finder: TileFinder;
  collectionAlerts: HTMLElement;
  progress: HTMLElement;
  status: HTMLElement;
  listing: TileListing;
  listingCount: number;
  selected: Set<string>;
  /** The action bar of selected tiles, in the page only while a tile is selected. */
  selectionBar: HTMLElement;
  /** What the action bar shows: its actions, the new collection's title, or the collections to add to. */
  selectionStep: "actions" | "title" | "collection";
  /** The user's collections stored in this browser, by source and title, in catalog order. */
  storedCollections: { source: string; title: string }[];
}

function showOpenError(view: ExplorerView, error: unknown): void {
  view.status.textContent = describeError(error);
}

/** The user's catalog entry of a tile, or `null` for a tile only a collection lists. */
export function findUserTile(
  view: ExplorerView,
  source: string,
): CatalogEntry | null {
  return view.listing.userTiles.get(source) ?? null;
}

/**
 * Opens the viewer for a tile, with its address as `tile`, and the first
 * collection that lists it as `from`, so the viewer shows its place there.
 */
export function openViewer(view: ExplorerView, tile: InspectedTile): void {
  view.status.textContent = "";
  const from = view.listing.membership.get(tile.source)?.[0];
  const openParams: ModOpenParams = { mod: view.viewer, tile: tile.source };
  if (from !== undefined) {
    openParams.params = { from };
  }
  const request = view.engine.request("mods.open", openParams);
  request.catch(showOpenError.bind(undefined, view));
}
