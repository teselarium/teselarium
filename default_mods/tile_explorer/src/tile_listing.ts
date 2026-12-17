import type {
  Catalog,
  CatalogEntry,
  CollectionInspection,
  ModEngine,
} from "../../mod_api.d.ts";
import type { FinderCollection } from "../../ui/tile_search.ts";
import { describeError } from "./error_messages.ts";

/** A catalog collection that cannot be inspected: its source and why. */
export interface FailedCollection {
  source: string;
  error: string;
}

/**
 * The catalog's tiles, before any is read: each tile's address once, in
 * list order, the collections that list each one, the catalog's
 * collections, the user's tiles by address, and the collections that cannot
 * be inspected. Membership is read from the collection indexes, never
 * stored. Mutable: reading the tiles adds the addresses they resolve to.
 */
export interface TileListing {
  sources: string[];
  membership: Map<string, string[]>;
  collections: FinderCollection[];
  userTiles: Map<string, CatalogEntry>;
  failedCollections: FailedCollection[];
}

type CollectionResult =
  | { inspection: CollectionInspection; failure: null }
  | { inspection: null; failure: FailedCollection };

async function inspectCatalogCollection(
  engine: ModEngine,
  catalogEntry: CatalogEntry,
): Promise<CollectionResult> {
  try {
    const inspection = await engine.request("collections.inspect", {
      collection: catalogEntry.source,
    });
    const result: CollectionResult = { inspection, failure: null };
    return result;
  } catch (error) {
    const failedResult: CollectionResult = {
      inspection: null,
      failure: { source: catalogEntry.source, error: describeError(error) },
    };
    return failedResult;
  }
}

/** Adds a tile to the listing, once, and the collection to its membership. */
function addListedTile(
  listing: TileListing,
  source: string,
  collection: string | null,
): void {
  const listingCollections = listing.membership.get(source);
  if (listingCollections === undefined) {
    listing.sources.push(source);
    listing.membership.set(source, collection === null ? [] : [collection]);
    return;
  }
  if (collection !== null && !listingCollections.includes(collection)) {
    listingCollections.push(collection);
  }
}

function addInspectedCollection(
  listing: TileListing,
  inspection: CollectionInspection,
): void {
  listing.collections.push({
    source: inspection.source,
    title: inspection.title,
  });
  for (const tile of inspection.tiles) {
    addListedTile(listing, tile, inspection.source);
  }
}

/**
 * Lists the catalog's tiles: first the tiles of each collection, in catalog
 * order and then entry order, then the user's tiles that no collection
 * lists. The collections are inspected at once, and listed in catalog order.
 */
export async function listCatalogTiles(
  engine: ModEngine,
  catalog: Catalog,
): Promise<TileListing> {
  const inspecting: Promise<CollectionResult>[] = [];
  for (const catalogEntry of catalog.collections) {
    inspecting.push(inspectCatalogCollection(engine, catalogEntry));
  }
  const listing: TileListing = {
    sources: [],
    membership: new Map(),
    collections: [],
    userTiles: new Map(),
    failedCollections: [],
  };
  for (const result of await Promise.all(inspecting)) {
    if (result.inspection === null) {
      listing.failedCollections.push(result.failure);
    } else {
      addInspectedCollection(listing, result.inspection);
    }
  }
  for (const tileEntry of catalog.tiles) {
    listing.userTiles.set(tileEntry.source, tileEntry);
    addListedTile(listing, tileEntry.source, null);
  }
  return listing;
}

/**
 * Records that the tile listed at `listed` was read at `source`, such as a
 * location the engine resolved, so its membership and user entry are found
 * by either address.
 */
export function addReadAddress(
  listing: TileListing,
  listed: string,
  source: string,
): void {
  if (listed === source) {
    return;
  }
  const listingCollections = listing.membership.get(listed);
  if (listingCollections !== undefined && !listing.membership.has(source)) {
    listing.membership.set(source, listingCollections);
  }
  const userTile = listing.userTiles.get(listed);
  if (userTile !== undefined && !listing.userTiles.has(source)) {
    listing.userTiles.set(source, userTile);
  }
}
