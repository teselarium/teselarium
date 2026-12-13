import { describe, expect, it } from "vitest";
import { createMemoryBrowserDatabase } from "../core/storage/index.ts";
import { listTileCollections, planRemoval } from "./membership.ts";
import type { CollectionMembers } from "./membership.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

const TILE_A = "teselarium-browser:///r1/tiles/a.md";
const TILE_B = "teselarium-browser:///r1/tiles/b.md";

const LAUREATES: CollectionMembers = {
  source: "teselarium-browser:///r1/collection.yaml",
  title: "Laureates",
  tiles: [TILE_A, TILE_B],
};

const POETS: CollectionMembers = {
  source: "https://tiles.example.net/poets/collection.yaml",
  title: "Poets",
  tiles: [TILE_B],
};

function buildStoredEntry(
  kind: UserCatalogEntry["kind"],
  address: string,
): UserCatalogEntry {
  const entry: UserCatalogEntry = {
    kind,
    address,
    place: "browser",
    root: "r1",
    provenance: {
      folder: "laureates",
      path: address.slice("teselarium-browser:///r1/".length),
      addedAt: "2026-11-20T10:00:00.000Z",
      updatedAt: null,
      changedSinceExport: false,
      copiedFrom: null,
    },
    syncedAt: "2026-11-20T10:00:00.000Z",
  };
  return entry;
}

function readTitle(collection: CollectionMembers): string {
  return collection.title;
}

function readAddress(entry: UserCatalogEntry): string {
  return entry.address;
}

describe("listTileCollections", function describeMembership(): void {
  it("Tile of a collection", function listsCollections(): void {
    expect(
      listTileCollections(TILE_B, [LAUREATES, POETS]).map(readTitle),
    ).toEqual(["Laureates", "Poets"]);
    expect(
      listTileCollections(TILE_A, [LAUREATES, POETS]).map(readTitle),
    ).toEqual(["Laureates"]);
  });

  it("lists none for a tile of no collection", function listsNone(): void {
    expect(
      listTileCollections("teselarium-browser:///r1/notes.md", [LAUREATES]),
    ).toEqual([]);
  });
});

describe("planRemoval", function describeRemoval(): void {
  it("Collection removed", async function keepsTiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const collection = buildStoredEntry("collection", LAUREATES.source);
    await database.apply({
      putFiles: [
        { address: collection.address, text: "collection: {}" },
        { address: TILE_A, text: "A" },
        { address: TILE_B, text: "B" },
      ],
      putEntries: [
        collection,
        buildStoredEntry("tile", TILE_A),
        buildStoredEntry("tile", TILE_B),
      ],
      deleteAddresses: [],
    });

    await database.apply(planRemoval(collection));

    const entries = await database.readEntries();
    expect(entries.map(readAddress)).toEqual([TILE_A, TILE_B]);
    expect(await database.readText(collection.address)).toBeNull();
    expect(await database.readText(TILE_A)).toBe("A");
  });

  it("Stored mod removed", async function removesModFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const main = "teselarium-browser:///r1/my_mod/main.js";
    const icon = "teselarium-browser:///r1/my_mod/icon.svg";
    const mod: UserCatalogEntry = {
      ...buildStoredEntry(
        "mod",
        "teselarium-browser:///r1/my_mod/mod_conf.yaml",
      ),
      files: [main, icon],
    };
    await database.apply({
      putFiles: [
        { address: mod.address, text: "mod: {}" },
        { address: main, text: "export function mount() {}" },
        { address: icon, bytes: new ArrayBuffer(4), type: "image/svg+xml" },
      ],
      putEntries: [mod],
      deleteAddresses: [],
    });

    await database.apply(planRemoval(mod));

    expect(await database.readEntries()).toEqual([]);
    expect(await database.readText(mod.address)).toBeNull();
    expect(await database.readText(main)).toBeNull();
    expect(await database.readBlob(icon)).toBeNull();
  });

  it("removes a tile's entry and file only", function removesTile(): void {
    const tile = buildStoredEntry("tile", TILE_A);

    expect(planRemoval(tile).deleteAddresses).toEqual([TILE_A]);
  });
});
