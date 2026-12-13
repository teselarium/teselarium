import { describe, expect, it } from "vitest";
import {
  buildRemoteEntry,
  buildUserCollectionEntries,
  buildUserModEntries,
  buildUserMosaicEntries,
  buildUserTileEntries,
  findStoredEntry,
  findUserEntry,
  readExportFileName,
  upgradeEntryKind,
} from "./index.ts";
import type { UserCatalogEntry } from "./index.ts";

const STORED_ENTRY: UserCatalogEntry = {
  kind: "mosaic",
  address: "teselarium-browser:///r1/maps/nobel_map.yaml",
  place: "browser",
  root: "r1",
  provenance: {
    folder: "my-mosaics",
    path: "maps/nobel_map.yaml",
    addedAt: "2026-11-20T10:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: "2026-11-20T10:00:00.000Z",
};

const REMOTE_ENTRY: UserCatalogEntry = {
  kind: "mosaic",
  address: "https://mosaics.example.net/maps/laureates.yml",
  place: "remote",
  root: null,
  provenance: {
    folder: null,
    path: null,
    addedAt: "2026-11-20T11:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: null,
};

describe("buildUserMosaicEntries", function describeUserMosaics(): void {
  it("Stored and remote entries", function buildsBothKinds(): void {
    const mosaics = buildUserMosaicEntries([STORED_ENTRY, REMOTE_ENTRY]);

    expect(mosaics).toEqual([
      {
        source: STORED_ENTRY.address,
        place: "browser",
        provenance: STORED_ENTRY.provenance,
      },
      {
        source: REMOTE_ENTRY.address,
        place: "remote",
        provenance: REMOTE_ENTRY.provenance,
      },
    ]);
  });

  it("copies the provenance", function copiesProvenance(): void {
    const mosaics = buildUserMosaicEntries([STORED_ENTRY]);

    expect(mosaics[0].provenance).not.toBe(STORED_ENTRY.provenance);
  });
});

function buildEntryOfKind(
  kind: UserCatalogEntry["kind"],
  path: string,
): UserCatalogEntry {
  const entry: UserCatalogEntry = {
    ...STORED_ENTRY,
    kind,
    address: `teselarium-browser:///r1/${path}`,
    provenance: { ...STORED_ENTRY.provenance, path },
  };
  return entry;
}

function listSources(listed: readonly { source: string }[]): string[] {
  const sources: string[] = [];
  for (const entry of listed) {
    sources.push(entry.source);
  }
  return sources;
}

describe("entries of each kind", function describeEntryKinds(): void {
  const entries = [
    buildEntryOfKind("tile", "tiles/b.md"),
    buildEntryOfKind("collection", "laureates/collection.yaml"),
    buildEntryOfKind("mosaic", "nobel_map.yaml"),
    buildEntryOfKind("tile", "tiles/a.md"),
    buildEntryOfKind("collection", "poets.yml"),
    buildEntryOfKind("mosaic", "poets_map.yaml"),
    buildEntryOfKind("mod", "clock/mod_conf.yaml"),
    buildEntryOfKind("mod", "my_mod/mod_conf.yaml"),
  ];

  it("lists each kind's entries in order of addition", function keepsOrderPerKind(): void {
    expect(listSources(buildUserMosaicEntries(entries))).toEqual([
      "teselarium-browser:///r1/nobel_map.yaml",
      "teselarium-browser:///r1/poets_map.yaml",
    ]);
    expect(listSources(buildUserCollectionEntries(entries))).toEqual([
      "teselarium-browser:///r1/laureates/collection.yaml",
      "teselarium-browser:///r1/poets.yml",
    ]);
    expect(listSources(buildUserTileEntries(entries))).toEqual([
      "teselarium-browser:///r1/tiles/b.md",
      "teselarium-browser:///r1/tiles/a.md",
    ]);
    expect(listSources(buildUserModEntries(entries))).toEqual([
      "teselarium-browser:///r1/clock/mod_conf.yaml",
      "teselarium-browser:///r1/my_mod/mod_conf.yaml",
    ]);
  });

  it("gives a remote entry its kind", function givesRemoteKind(): void {
    const entry = buildRemoteEntry(
      "https://tiles.example.net/laureates/collection.yaml",
      "collection",
      new Date("2026-11-20T11:00:00.000Z"),
    );

    expect(entry.kind).toBe("collection");
  });
});

describe("upgradeEntryKind", function describeUpgradeKind(): void {
  it("Entries kept from before", function upgradesToMosaic(): void {
    const { kind: _kind, ...withoutKind } = STORED_ENTRY;
    const oldEntry = withoutKind as UserCatalogEntry;

    expect(upgradeEntryKind(oldEntry)).toEqual(STORED_ENTRY);
  });
});

describe("buildRemoteEntry", function describeRemoteEntry(): void {
  it("Remote entry", function buildsRemoteEntry(): void {
    const entry = buildRemoteEntry(
      REMOTE_ENTRY.address,
      "mosaic",
      new Date("2026-11-20T11:00:00.000Z"),
    );

    expect(entry).toEqual(REMOTE_ENTRY);
  });
});

describe("findUserEntry and findStoredEntry", function describeFindEntry(): void {
  it("finds a user entry of either kind", function findsUserEntry(): void {
    const entries = [STORED_ENTRY, REMOTE_ENTRY];

    expect(findUserEntry(entries, REMOTE_ENTRY.address)).toBe(REMOTE_ENTRY);
    expect(findUserEntry(entries, "https://example.org/a.yaml")).toBeNull();
  });

  it("finds only stored entries", function findsStoredEntry(): void {
    const entries = [STORED_ENTRY, REMOTE_ENTRY];

    expect(findStoredEntry(entries, STORED_ENTRY.address)).toBe(STORED_ENTRY);
    expect(findStoredEntry(entries, REMOTE_ENTRY.address)).toBeNull();
  });
});

describe("readExportFileName", function describeExportFileName(): void {
  it("names the file after the last segment of its path", function namesAfterPath(): void {
    expect(readExportFileName(STORED_ENTRY)).toBe("nobel_map.yaml");
  });

  it("Single file", function namesSingleFile(): void {
    const singleFileEntry: UserCatalogEntry = {
      ...STORED_ENTRY,
      provenance: {
        ...STORED_ENTRY.provenance,
        folder: null,
        path: "poets.yml",
      },
    };

    expect(readExportFileName(singleFileEntry)).toBe("poets.yml");
  });
});
