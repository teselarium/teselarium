import type {
  CatalogEntry,
  CollectionInspection,
  ModEngine,
} from "../../mod_api.d.ts";
import { describeError } from "./error_messages.ts";

/** A collection of the catalog with its marks: its inspection, or why it cannot be inspected. */
export type CollectionEntry =
  | {
      catalogEntry: CatalogEntry;
      inspection: CollectionInspection;
      error: null;
    }
  | { catalogEntry: CatalogEntry; inspection: null; error: string };

async function inspectCatalogEntry(
  engine: ModEngine,
  catalogEntry: CatalogEntry,
): Promise<CollectionEntry> {
  try {
    const inspection = await engine.request("collections.inspect", {
      collection: catalogEntry.source,
    });
    const entry: CollectionEntry = { catalogEntry, inspection, error: null };
    return entry;
  } catch (error) {
    const failedEntry: CollectionEntry = {
      catalogEntry,
      inspection: null,
      error: describeError(error),
    };
    return failedEntry;
  }
}

/** Inspects each catalog collection, one after another, so the list keeps the catalog's order. */
export async function inspectCollections(
  engine: ModEngine,
  catalogEntries: readonly CatalogEntry[],
): Promise<CollectionEntry[]> {
  const entries: CollectionEntry[] = [];
  for (const catalogEntry of catalogEntries) {
    entries.push(await inspectCatalogEntry(engine, catalogEntry));
  }
  return entries;
}
