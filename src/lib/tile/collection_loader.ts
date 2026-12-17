import { BROWSER_FILE_PROTOCOL } from "../files/index.ts";
import type { FileFetchOptions } from "../files/index.ts";
import type { CollectionFormat } from "./collection_format.ts";
import {
  buildIssueSlot,
  LOCAL_FILE_PROTOCOL,
  planTileCollection,
} from "./collection_plan.ts";
import type { PlannedSlot } from "./collection_plan.ts";
import type { TileIssue } from "./tile_issues.ts";
import { loadTileBatch } from "./tile_batch.ts";
import type { TileLoadResult } from "./tile_batch.ts";
import type { Tile } from "./tile_loader.ts";

/** A loaded tile collection. Tiles and issues follow the order of the entries. */
export interface TileCollection {
  /** Resolved absolute URL of the collection file. */
  source: string;
  title: string;
  /** Empty when the file has none. */
  description: string;
  tiles: Tile[];
  issues: TileIssue[];
}

/** One tile entry of the collection: a planned slot, or a loaded tile. */
type CollectionSlot = PlannedSlot | { kind: "tile"; tile: Tile };

/**
 * Picked files are only given to the tiles of a collection that is itself
 * local, and stored files to the tiles of a collection that is itself
 * stored, so a collection from a site cannot read the user's files.
 */
function buildTileOptions(
  collectionUrl: URL,
  options: FileFetchOptions,
): FileFetchOptions {
  const isLocalCollection = collectionUrl.protocol === LOCAL_FILE_PROTOCOL;
  const isStoredCollection = collectionUrl.protocol === BROWSER_FILE_PROTOCOL;
  const tileOptions: FileFetchOptions = {
    fetch: options.fetch,
    localFiles: isLocalCollection ? options.localFiles : undefined,
    browserFiles: isStoredCollection ? options.browserFiles : undefined,
  };
  return tileOptions;
}

/** A loaded tile as its slot, or a tile that failed as an error issue. */
function buildLoadedSlot(result: TileLoadResult): CollectionSlot {
  if (result.kind === "tile") {
    const tileSlot: CollectionSlot = { kind: "tile", tile: result.tile };
    return tileSlot;
  }
  return buildIssueSlot("error", result.source, result.message);
}

interface TileLoad {
  slotIndex: number;
  href: string;
}

function listTileLoads(slots: PlannedSlot[]): TileLoad[] {
  const tileLoads: TileLoad[] = [];
  for (const [slotIndex, slot] of slots.entries()) {
    if (slot.kind === "load") {
      tileLoads.push({ slotIndex, href: slot.href });
    }
  }
  return tileLoads;
}

/** Loads the planned tiles, at most `MAX_PARALLEL_TILE_LOADS` at a time, each in its slot. */
async function loadPlannedTiles(
  slots: PlannedSlot[],
  tileOptions: FileFetchOptions,
): Promise<CollectionSlot[]> {
  const tileLoads = listTileLoads(slots);
  const hrefs: string[] = [];
  for (const tileLoad of tileLoads) {
    hrefs.push(tileLoad.href);
  }
  const loadResults = await loadTileBatch(hrefs, tileOptions);
  const results: CollectionSlot[] = [...slots];
  for (const [loadIndex, tileLoad] of tileLoads.entries()) {
    results[tileLoad.slotIndex] = buildLoadedSlot(loadResults[loadIndex]);
  }
  return results;
}

function assembleTileCollection(
  collectionUrl: URL,
  collectionFormat: CollectionFormat,
  loadedSlots: CollectionSlot[],
): TileCollection {
  const tiles: Tile[] = [];
  const issues: TileIssue[] = [];
  for (const slot of loadedSlots) {
    if (slot.kind === "tile") {
      tiles.push(slot.tile);
    }
    if (slot.kind === "issue") {
      issues.push(slot.issue);
    }
  }
  const tileCollection: TileCollection = {
    source: collectionUrl.href,
    title: collectionFormat.title,
    description: collectionFormat.description,
    tiles,
    issues,
  };
  return tileCollection;
}

/**
 * Loads a tile collection from a path or URL, then every tile it lists, at
 * most 6 at a time. Raises `FileFetchError`, `YamlParseError` or
 * `CollectionFormatError` when the collection file itself fails. Tiles that
 * fail become issues, and the rest of the list still loads.
 */
export async function loadTileCollection(
  location: string,
  options: FileFetchOptions = {},
): Promise<TileCollection> {
  const collectionPlan = await planTileCollection(location, options);
  const loadedSlots = await loadPlannedTiles(
    collectionPlan.slots,
    buildTileOptions(collectionPlan.collectionUrl, options),
  );
  const tileCollection = assembleTileCollection(
    collectionPlan.collectionUrl,
    collectionPlan.collectionFormat,
    loadedSlots,
  );
  return tileCollection;
}
