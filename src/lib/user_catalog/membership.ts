import type { BrowserDatabaseChanges } from "../core/storage/index.ts";
import { listUnreferencedMedia } from "./media_references.ts";
import type { StoredMediaReferences } from "./media_references.ts";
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
 * stored one, its file and versions, and, for a stored mod, the files it
 * brought (see "A mod brings its files"). A collection's tiles are entries of
 * their own, so they stay, and a removed tile stays listed by the
 * collections that list it, which then report it missing. A removed stored
 * tile's media are removed too, unless another stored tile still refers to
 * them, as `storedMediaReferences` (`readStoredMediaReferences`) says.
 */
export function planRemoval(
  entry: UserCatalogEntry,
  storedMediaReferences: StoredMediaReferences = new Map(),
): Required<BrowserDatabaseChanges<UserCatalogEntry>> {
  const remaining = new Map(storedMediaReferences);
  remaining.delete(entry.address);
  const changes: Required<BrowserDatabaseChanges<UserCatalogEntry>> = {
    putFiles: [],
    putEntries: [],
    putVersions: [],
    deleteVersions: [],
    deleteAddresses: [
      entry.address,
      ...(entry.files ?? []),
      ...listUnreferencedMedia(storedMediaReferences, remaining),
    ],
  };
  return changes;
}
