import type {
  CatalogEntry,
  ModEngine,
  ModInspection,
} from "../../mod_api.d.ts";
import { describeError } from "./error_messages.ts";

/** A mod of the catalog with its marks: its inspection, or why it cannot be inspected. */
export type ModEntry =
  | { catalogEntry: CatalogEntry; inspection: ModInspection; error: null }
  | { catalogEntry: CatalogEntry; inspection: null; error: string };

async function inspectCatalogEntry(
  engine: ModEngine,
  catalogEntry: CatalogEntry,
): Promise<ModEntry> {
  try {
    const inspection = await engine.request("mods.inspect", {
      mod: catalogEntry.source,
    });
    const entry: ModEntry = { catalogEntry, inspection, error: null };
    return entry;
  } catch (error) {
    const failedEntry: ModEntry = {
      catalogEntry,
      inspection: null,
      error: describeError(error),
    };
    return failedEntry;
  }
}

/** Inspects each catalog mod, one after another, so the list keeps the catalog's order. */
export async function inspectMods(
  engine: ModEngine,
  catalogEntries: readonly CatalogEntry[],
): Promise<ModEntry[]> {
  const entries: ModEntry[] = [];
  for (const catalogEntry of catalogEntries) {
    entries.push(await inspectCatalogEntry(engine, catalogEntry));
  }
  return entries;
}
