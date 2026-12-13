import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildCollectionArchive,
  readCollectionArchiveName,
} from "./entry_archives.ts";
import type { ArchivedEntry } from "./folder_archive.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

const IMPORT_TIME = "2026-11-20T10:00:00.000Z";
const SAVE_TIME = "2026-11-21T10:00:00.000Z";

const COLLECTION_TEXT = [
  "collection:",
  '  title: "Laureates"',
  "  tiles:",
  '    - path: "./tiles/a.md"',
  '    - url: "https://tiles.example.net/b.md"',
  "",
].join("\n");

function buildStoredEntry(
  kind: UserCatalogEntry["kind"],
  root: string,
  folder: string | null,
  path: string,
): UserCatalogEntry {
  const entry: UserCatalogEntry = {
    kind,
    address: `teselarium-browser:///${root}/${path}`,
    place: "browser",
    root,
    provenance: {
      folder,
      path,
      addedAt: IMPORT_TIME,
      updatedAt: null,
      changedSinceExport: true,
      copiedFrom: null,
    },
    syncedAt: IMPORT_TIME,
  };
  return entry;
}

function archive(entry: UserCatalogEntry, text: string): ArchivedEntry {
  const archived: ArchivedEntry = { entry, text, currentVersion: SAVE_TIME };
  return archived;
}

function readZipTexts(bytes: Uint8Array): Record<string, string> {
  const texts: Record<string, string> = {};
  for (const [path, content] of Object.entries(unzipSync(bytes))) {
    texts[path] = strFromU8(content);
  }
  return texts;
}

describe("buildCollectionArchive", function describeCollectionArchive(): void {
  it("Collection with stored and remote tiles", function archivesStoredTiles(): void {
    const collection = archive(
      buildStoredEntry(
        "collection",
        "r1",
        "nobel",
        "laureates/collection.yaml",
      ),
      COLLECTION_TEXT,
    );
    const tileA = archive(
      buildStoredEntry("tile", "r1", "nobel", "laureates/tiles/a.md"),
      "# A",
    );
    const otherRootTile = archive(
      buildStoredEntry("tile", "r2", null, "laureates/tiles/a.md"),
      "# Other",
    );

    const collectionArchive = buildCollectionArchive(
      collection,
      [tileA.entry.address, "https://tiles.example.net/b.md"],
      [otherRootTile, tileA],
    );

    expect(collectionArchive.name).toBe("laureates.zip");
    expect(readZipTexts(collectionArchive.bytes)).toEqual({
      "collection.yaml": COLLECTION_TEXT,
      "tiles/a.md": "# A",
    });
    expect(collectionArchive.changes.putEntries).toEqual([
      {
        ...collection.entry,
        provenance: {
          ...collection.entry.provenance,
          changedSinceExport: false,
        },
        syncedAt: SAVE_TIME,
      },
      {
        ...tileA.entry,
        provenance: { ...tileA.entry.provenance, changedSinceExport: false },
        syncedAt: SAVE_TIME,
      },
    ]);
  });

  it("keeps a tile outside the collection's folder inside the archive", function widensBase(): void {
    const collection = archive(
      buildStoredEntry("collection", "r1", "nobel", "lists/laureates.yaml"),
      COLLECTION_TEXT,
    );
    const tile = archive(
      buildStoredEntry("tile", "r1", "nobel", "tiles/a.md"),
      "# A",
    );

    const collectionArchive = buildCollectionArchive(
      collection,
      [tile.entry.address],
      [tile],
    );

    expect(Object.keys(readZipTexts(collectionArchive.bytes))).toEqual([
      "lists/laureates.yaml",
      "tiles/a.md",
    ]);
  });
});

describe("readCollectionArchiveName", function describeArchiveName(): void {
  it("names the archive after the collection's folder", function namesAfterFolder(): void {
    expect(
      readCollectionArchiveName(
        buildStoredEntry(
          "collection",
          "r1",
          "nobel",
          "laureates/collection.yaml",
        ),
      ),
    ).toBe("laureates.zip");
    expect(
      readCollectionArchiveName(
        buildStoredEntry("collection", "r1", "laureates", "collection.yaml"),
      ),
    ).toBe("laureates.zip");
  });

  it("names a single file's archive after the file", function namesAfterFile(): void {
    expect(
      readCollectionArchiveName(
        buildStoredEntry("collection", "r1", null, "poets.yml"),
      ),
    ).toBe("poets.zip");
  });
});
