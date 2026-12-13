import type { BrowserDatabaseChanges } from "../core/storage/index.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/**
 * What membership reads of a collection: its address, its title, and the
 * resolved addresses of the tiles it lists. A collection's index has them,
 * read without loading any tile.
 */
export interface CollectionMembers {
  source: string;
  title: string;
  tiles: readonly string[];
}

/**
 * The collections that list the tile at `tileAddress`, in their order.
 * Membership is read from the collection files, never stored, so it is
 * always what the collections say now.
 */
export function listTileCollections(
  tileAddress: string,
  collections: readonly CollectionMembers[],
): CollectionMembers[] {
  const listing: CollectionMembers[] = [];
  for (const collection of collections) {
    if (collection.tiles.includes(tileAddress)) {
      listing.push(collection);
    }
  }
  return listing;
}

/**
 * The changes that remove a user entry of any kind: its entry and, for a
 * stored one, its file and versions. A collection's tiles are entries of
 * their own, so they stay, and a removed tile stays listed by the
 * collections that list it, which then report it missing.
 */
export function planRemoval(
  entry: UserCatalogEntry,
): Required<BrowserDatabaseChanges<UserCatalogEntry>> {
  const changes: Required<BrowserDatabaseChanges<UserCatalogEntry>> = {
    putFiles: [],
    putEntries: [],
    putVersions: [],
    deleteVersions: [],
    deleteAddresses: [entry.address],
  };
  return changes;
}
