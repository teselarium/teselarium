import type { InstanceCatalog } from "../../lib/core/engine/index.ts";

/**
 * An instance catalog of the test-owned mods, collections and mosaics that
 * e2e tests serve under `/test-mods/` (e2e/test_mods.ts, `serveTestCatalog`):
 * the tiles, notes and pins mods, the Three items and Labelled tiles
 * collections, and the Labelled items, Pinned items and long-titled mosaics.
 * The e2e builds import this file in place of `src/main/instance_catalog.ts`
 * (see vite.config.ts), so it exports the same name, and no test of the
 * default run can depend on what the vanilla catalog lists. A test that does
 * not serve these entries sees them as entries that cannot be inspected.
 */
export const INSTANCE_CATALOG: InstanceCatalog = {
  mods: ["./test-mods/tiles/", "./test-mods/notes/", "./test-mods/pins/"],
  collections: [
    "./test-mods/tiles/item_collection.yaml",
    "./test-mods/mosaics/labels/collection.yaml",
  ],
  mosaics: [
    "./test-mods/mosaics/labels.yaml",
    "./test-mods/mosaics/pinned.yaml",
    "./test-mods/long_titles/mosaic.yaml",
  ],
};
