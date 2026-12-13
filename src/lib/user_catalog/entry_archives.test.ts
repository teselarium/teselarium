import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import {
  buildCollectionArchive,
  buildModArchive,
  buildTileArchive,
  readFolderArchiveName,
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
  const archived: ArchivedEntry = {
    entry,
    text,
    currentVersion: SAVE_TIME,
    media: [],
  };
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

describe("readFolderArchiveName", function describeArchiveName(): void {
  it("names the archive after the collection's folder", function namesAfterFolder(): void {
    expect(
      readFolderArchiveName(
        buildStoredEntry(
          "collection",
          "r1",
          "nobel",
          "laureates/collection.yaml",
        ),
      ),
    ).toBe("laureates.zip");
    expect(
      readFolderArchiveName(
        buildStoredEntry("collection", "r1", "laureates", "collection.yaml"),
      ),
    ).toBe("laureates.zip");
  });

  it("names a single file's archive after the file", function namesAfterFile(): void {
    expect(
      readFolderArchiveName(
        buildStoredEntry("collection", "r1", null, "poets.yml"),
      ),
    ).toBe("poets.zip");
  });
});

const COVER_BYTES = [255, 216, 255, 224];

function withMedia(
  archived: ArchivedEntry,
  addresses: string[],
): ArchivedEntry {
  const media: ArchivedEntry["media"] = [];
  for (const address of addresses) {
    media.push({ address, bytes: new Uint8Array(COVER_BYTES).buffer });
  }
  const archivedWithMedia: ArchivedEntry = { ...archived, media };
  return archivedWithMedia;
}

function listZipBytes(bytes: Uint8Array): Record<string, number[]> {
  const files: Record<string, number[]> = {};
  for (const [path, content] of Object.entries(unzipSync(bytes))) {
    files[path] = [...content];
  }
  return files;
}

describe("buildTileArchive", function describeTileArchive(): void {
  it("Tile with a cover exported", function archivesTileWithCover(): void {
    const tile = withMedia(
      archive(
        buildStoredEntry("tile", "r1", "nobel", "tiles/han_kang.md"),
        'cover: "./covers/han_kang.jpg"',
      ),
      ["teselarium-browser:///r1/tiles/covers/han_kang.jpg"],
    );

    const tileArchive = buildTileArchive(tile);

    expect(tileArchive.name).toBe("han_kang.zip");
    const files = listZipBytes(tileArchive.bytes);
    expect(Object.keys(files).sort()).toEqual([
      "covers/han_kang.jpg",
      "han_kang.md",
    ]);
    expect(files["covers/han_kang.jpg"]).toEqual(COVER_BYTES);
    expect(
      tileArchive.changes.putEntries[0].provenance.changedSinceExport,
    ).toBe(false);
  });

  it("keeps media outside the tile's folder inside the archive", function widensTileBase(): void {
    const tile = withMedia(
      archive(buildStoredEntry("tile", "r1", "nobel", "tiles/a.md"), "# A"),
      ["teselarium-browser:///r1/covers/a.jpg"],
    );

    const files = listZipBytes(buildTileArchive(tile).bytes);

    expect(Object.keys(files).sort()).toEqual(["covers/a.jpg", "tiles/a.md"]);
  });
});

describe("buildCollectionArchive with media", function describeCollectionMedia(): void {
  it("Collection with covers exported", function archivesCovers(): void {
    const collection = archive(
      buildStoredEntry("collection", "r1", "laureates", "collection.yaml"),
      COLLECTION_TEXT,
    );
    const tileA = withMedia(
      archive(buildStoredEntry("tile", "r1", "laureates", "tiles/a.md"), "# A"),
      [
        "teselarium-browser:///r1/tiles/covers/a.jpg",
        "teselarium-browser:///r1/tiles/covers/shared.jpg",
      ],
    );
    const tileB = withMedia(
      archive(buildStoredEntry("tile", "r1", "laureates", "tiles/b.md"), "# B"),
      [
        "teselarium-browser:///r1/tiles/covers/shared.jpg",
        "teselarium-browser:///r2/elsewhere.jpg",
      ],
    );

    const collectionArchive = buildCollectionArchive(
      collection,
      [
        "teselarium-browser:///r1/tiles/a.md",
        "teselarium-browser:///r1/tiles/b.md",
      ],
      [tileA, tileB],
    );

    expect(Object.keys(listZipBytes(collectionArchive.bytes)).sort()).toEqual([
      "collection.yaml",
      "tiles/a.md",
      "tiles/b.md",
      "tiles/covers/a.jpg",
      "tiles/covers/shared.jpg",
    ]);
  });
});

describe("buildModArchive", function describeModArchive(): void {
  it("Mod exported", function archivesModFiles(): void {
    const mod = buildStoredEntry("mod", "r1", "mods", "my_mod/mod_conf.yaml");
    const main = new TextEncoder().encode("export function mount() {}\n");
    const icon = new TextEncoder().encode("<svg></svg>");

    const archived = buildModArchive({
      ...archive(mod, "mod: {}\n"),
      media: [
        {
          address: "teselarium-browser:///r1/my_mod/main.js",
          bytes: main.buffer,
        },
        {
          address: "teselarium-browser:///r1/my_mod/icon.svg",
          bytes: icon.buffer,
        },
      ],
    });

    expect(archived.name).toBe("my_mod.zip");
    expect(readZipTexts(archived.bytes)).toEqual({
      "mod_conf.yaml": "mod: {}\n",
      "main.js": "export function mount() {}\n",
      "icon.svg": "<svg></svg>",
    });
    expect(archived.changes.putEntries[0].syncedAt).toBe(SAVE_TIME);
  });
});
