import { describe, expect, it } from "vitest";
import { MAX_STORED_MEDIA_BYTES } from "../files/index.ts";
import type { LocalFiles, PickedFile } from "../files/index.ts";
import { createMemoryBrowserDatabase } from "../core/storage/index.ts";
import type { BrowserDatabase } from "../core/storage/index.ts";
import { loadModFile } from "../mod/index.ts";
import type { ModFile } from "../mod/index.ts";
import { loadMosaicFile } from "../mosaic/index.ts";
import type { LoadedMosaic } from "../mosaic/index.ts";
import { loadTile, readTileCollectionIndex } from "../tile/index.ts";
import type { Tile, TileCollectionIndex } from "../tile/index.ts";
import {
  applyReview,
  findStoredEntry,
  listDefaultChecked,
  planImport,
  planRemoval,
  planUpdate,
  readStoredMediaReferences,
} from "./index.ts";
import type {
  ImportReview,
  ImportReviewRow,
  ReviewSources,
  UserCatalogEntry,
} from "./index.ts";

const IMPORT_TIME = new Date("2026-12-01T10:00:00.000Z");
const UPDATE_TIME = new Date("2026-12-02T10:00:00.000Z");
const JPEG_BYTES = [255, 216, 255, 224];
const PNG_BYTES = [137, 80, 78, 71];

type Database = BrowserDatabase<UserCatalogEntry>;

function pickText(path: string, text: string): PickedFile {
  const pickedFile: PickedFile = { path, content: new Blob([text]) };
  return pickedFile;
}

function pickBytes(path: string, bytes: number[]): PickedFile {
  const pickedFile: PickedFile = {
    path,
    content: new Blob([new Uint8Array(bytes)]),
  };
  return pickedFile;
}

function writeTile(title: string, metadataLines: string[], body = ""): string {
  const text = [
    "---",
    `title: ${title}`,
    ...metadataLines,
    "---",
    body,
    "",
  ].join("\n");
  return text;
}

const COLLECTION_TEXT = [
  "collection:",
  "  title: Laureates",
  "  tiles:",
  "    - path: ./tiles/han_kang.md",
  "    - path: ./tiles/fosse.md",
  "",
].join("\n");

function readPickedMosaic(
  address: string,
  localFiles: LocalFiles,
): Promise<LoadedMosaic> {
  return loadMosaicFile(address, {
    localFiles,
    defaultModsFolder: "https://example.org/default_mods/",
  });
}

function readPickedCollection(
  address: string,
  localFiles: LocalFiles,
): Promise<TileCollectionIndex> {
  return readTileCollectionIndex(address, { localFiles });
}

function readPickedTile(
  address: string,
  localFiles: LocalFiles,
): Promise<Tile> {
  return loadTile(address, { localFiles });
}

function readPickedMod(
  address: string,
  localFiles: LocalFiles,
): Promise<ModFile> {
  return loadModFile(address, { localFiles });
}

function createRootOne(): string {
  return "r1";
}

async function readSources(database: Database): Promise<ReviewSources> {
  const sources: ReviewSources = {
    entries: await database.readEntries(),
    storedFiles: database,
    storedVersions: database,
    readMosaic: readPickedMosaic,
    readCollection: readPickedCollection,
    readTile: readPickedTile,
    readMod: readPickedMod,
    createRoot: createRootOne,
  };
  return sources;
}

function findRow(review: ImportReview, path: string): ImportReviewRow {
  for (const row of review.rows) {
    if (row.path === path) {
      return row;
    }
  }
  throw new Error(`The review has no row for "${path}"`);
}

async function importFolder(
  database: Database,
  folder: string,
  picked: PickedFile[],
): Promise<ImportReview> {
  const review = await planImport(picked, folder, await readSources(database));
  await database.apply(
    applyReview(review, listDefaultChecked(review), IMPORT_TIME),
  );
  return review;
}

async function readStoredBytes(
  database: Database,
  address: string,
): Promise<number[] | null> {
  const media = await database.readBlob(address);
  if (media === null) {
    return null;
  }
  const bytes = [...new Uint8Array(media.bytes)];
  return bytes;
}

async function removeStoredEntry(
  database: Database,
  address: string,
): Promise<void> {
  const entries = await database.readEntries();
  const entry = findStoredEntry(entries, address);
  if (entry === null) {
    throw new Error(`No stored entry at "${address}"`);
  }
  await database.apply(
    planRemoval(entry, await readStoredMediaReferences(entries, database)),
  );
}

function pickLaureates(withFosseCover: boolean): PickedFile[] {
  const picked = [
    pickText("collection.yaml", COLLECTION_TEXT),
    pickText(
      "tiles/han_kang.md",
      writeTile("Han Kang", ['cover: "./covers/han_kang.jpg"']),
    ),
    pickText(
      "tiles/fosse.md",
      writeTile("Fosse", ['cover: "./covers/fosse.jpg"']),
    ),
    pickBytes("tiles/covers/han_kang.jpg", JPEG_BYTES),
  ];
  if (withFosseCover) {
    picked.push(pickBytes("tiles/covers/fosse.jpg", JPEG_BYTES));
  }
  return picked;
}

describe("Import dialog with media", function describeImportDialog(): void {
  it("Folder with other files", async function ignoresUnreferencedFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickText(
          "nobel_map.yaml",
          'mosaic:\n  mod: "https://mods.example.net/m/"\n  collection: "https://tiles.example.net/c/"\n',
        ),
        pickText("notes.txt", "notes"),
        pickBytes("cover.png", PNG_BYTES),
      ],
      "my-mosaics",
      await readSources(database),
    );

    expect(review.rows.map(readRowPath)).toEqual(["nobel_map.yaml"]);
    expect(review.ignoredCount).toBe(2);
  });

  it("Cover kept for its tile", async function keepsCover(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickText("a.md", writeTile("A", ['cover: "./cover.png"'])),
        pickBytes("cover.png", PNG_BYTES),
      ],
      "notes",
      await readSources(database),
    );

    expect(findRow(review, "a.md").media).toHaveLength(1);
    expect(review.ignoredCount).toBe(0);
  });
});

function readRowPath(row: ImportReviewRow): string {
  return row.path;
}

describe("Tiles bring their media", function describeTilesBringMedia(): void {
  it("Collection with covers", async function storesCovers(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(
      database,
      "laureates",
      pickLaureates(true),
    );

    const collection = findRow(review, "collection.yaml");
    expect(collection.tileSummary?.listed).toBe(2);
    expect(collection.tileSummary?.media).toBe(2);
    expect(collection.mediaWarnings).toEqual([]);
    expect(
      await readStoredBytes(
        database,
        "teselarium-browser:///r1/tiles/covers/han_kang.jpg",
      ),
    ).toEqual(JPEG_BYTES);
    const fosseCover = await database.readBlob(
      "teselarium-browser:///r1/tiles/covers/fosse.jpg",
    );
    expect(fosseCover?.type).toBe("image/jpeg");
  });

  it("Image in a body", async function storesBodyImage(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", [], "![Map](./map.png)")),
      pickBytes("map.png", PNG_BYTES),
    ]);

    expect(
      await readStoredBytes(database, "teselarium-browser:///r1/map.png"),
    ).toEqual(PNG_BYTES);
  });

  it("Image stored next to its tile", async function storesWithType(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    await importFolder(database, "laureates", [
      pickText("tiles/a.md", writeTile("A", ['cover: "./cover.png"'])),
      pickBytes("tiles/cover.png", PNG_BYTES),
    ]);

    const media = await database.readBlob(
      "teselarium-browser:///r1/tiles/cover.png",
    );
    expect(media?.type).toBe("image/png");
  });

  it("gives single files' media their tile's root", async function storesSingleFileMedia(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const review = await planImport(
      [
        pickText("a.md", writeTile("A", ['cover: "./cover.png"'])),
        pickBytes("cover.png", PNG_BYTES),
      ],
      null,
      await readSources(database),
    );

    await database.apply(
      applyReview(review, listDefaultChecked(review), IMPORT_TIME),
    );

    expect(
      await readStoredBytes(database, "teselarium-browser:///r1/cover.png"),
    ).toEqual(PNG_BYTES);
  });
});

describe("Media no tile refers to", function describeUnreferencedMedia(): void {
  it("Unused photo", async function ignoresUnusedPhoto(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "notes", [
      pickText("tiles/a.md", writeTile("A", ['cover: "./cover.jpg"'])),
      pickBytes("tiles/cover.jpg", JPEG_BYTES),
      pickBytes("holiday.jpg", JPEG_BYTES),
    ]);

    expect(review.ignoredCount).toBe(1);
    expect(
      await database.readBlob("teselarium-browser:///r1/tiles/cover.jpg"),
    ).not.toBeNull();
    expect(
      await database.readBlob("teselarium-browser:///r1/holiday.jpg"),
    ).toBeNull();
  });

  it("does not store a file of another kind that a tile names", async function ignoresPdf(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", ['notes: "./notes.pdf"'])),
      pickText("notes.pdf", "%PDF"),
    ]);

    expect(review.ignoredCount).toBe(1);
    expect(findRow(review, "a.md").mediaWarnings).toEqual([]);
  });
});

describe("Media that will not show", function describeMissingMedia(): void {
  it("Cover left out of the folder", async function warnsMissingCover(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickText("a.md", writeTile("A", ['cover: "./cover.jpg"'])),
        pickText("b.md", writeTile("B", [], "![Map](./maps/b.png)")),
      ],
      "notes",
      await readSources(database),
    );

    const row = findRow(review, "a.md");
    expect(row.mediaWarnings).toEqual([
      '"./cover.jpg" is not in this browser, so it will not show',
    ]);
    expect(row.status).toBe("new");
    expect(listDefaultChecked(review).has(row.address)).toBe(true);
    expect(findRow(review, "b.md").mediaWarnings).toEqual([
      '"./maps/b.png" is not in this browser, so it will not show',
    ]);
  });

  it("warns under the collection's row", async function warnsUnderCollection(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      pickLaureates(false),
      "laureates",
      await readSources(database),
    );

    const collection = findRow(review, "collection.yaml");
    expect(collection.tileSummary?.media).toBe(1);
    expect(collection.mediaWarnings).toEqual([
      '"./covers/fosse.jpg" is not in this browser, so it will not show',
    ]);
  });

  it("gives no warning for media already stored", async function keepsStoredMedia(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", pickLaureates(true));

    const review = await planImport(
      [
        pickText(
          "tiles/han_kang.md",
          writeTile("Han Kang 2", ['cover: "./covers/han_kang.jpg"']),
        ),
      ],
      "laureates",
      await readSources(database),
    );

    expect(findRow(review, "tiles/han_kang.md").mediaWarnings).toEqual([]);
  });
});

describe("Size of stored media", function describeMediaSize(): void {
  it("Large video", async function refusesLargeVideo(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "talks", [
      pickText("a.md", writeTile("A", ['video: "./talk.mp4"'])),
      {
        path: "talk.mp4",
        content: new Blob([new Uint8Array(MAX_STORED_MEDIA_BYTES + 1)]),
      },
    ]);

    expect(findRow(review, "a.md").mediaWarnings).toEqual([
      '"./talk.mp4" is larger than 25 MB, so it will not be stored',
    ]);
    expect(review.ignoredCount).toBe(0);
    expect(
      await database.readText("teselarium-browser:///r1/a.md"),
    ).not.toBeNull();
    expect(
      await database.readBlob("teselarium-browser:///r1/talk.mp4"),
    ).toBeNull();
  });
});

describe("Media follow their tiles", function describeMediaLifecycle(): void {
  it("Shared cover kept", async function keepsSharedCover(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", ['cover: "./cover.jpg"'])),
      pickText("b.md", writeTile("B", [], "![Cover](./cover.jpg)")),
      pickBytes("cover.jpg", JPEG_BYTES),
    ]);
    const coverAddress = "teselarium-browser:///r1/cover.jpg";

    await removeStoredEntry(database, "teselarium-browser:///r1/a.md");
    expect(await database.readBlob(coverAddress)).not.toBeNull();

    await removeStoredEntry(database, "teselarium-browser:///r1/b.md");
    expect(await database.readBlob(coverAddress)).toBeNull();
  });

  it("removes media a tile no longer refers to once updated", async function removesDroppedMedia(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", ['cover: "./cover.jpg"'])),
      pickBytes("cover.jpg", JPEG_BYTES),
    ]);
    const entries = await database.readEntries();
    const entry = findStoredEntry(entries, "teselarium-browser:///r1/a.md");
    if (entry === null) {
      throw new Error("The tile was not stored");
    }

    const review = await planUpdate(
      pickText("a.md", writeTile("A", [])),
      entry,
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    expect(
      await database.readBlob("teselarium-browser:///r1/cover.jpg"),
    ).toBeNull();
    expect(
      await database.readVersions("teselarium-browser:///r1/cover.jpg"),
    ).toEqual([]);
  });

  it("stores newly referred media, and replaces a changed one", async function replacesChangedMedia(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", ['cover: "./cover.jpg"'])),
      pickBytes("cover.jpg", JPEG_BYTES),
    ]);

    const review = await planImport(
      [
        pickText(
          "a.md",
          writeTile("A", ['cover: "./cover.jpg"', 'map: "./map.png"']),
        ),
        pickBytes("cover.jpg", [1, 2, 3]),
        pickBytes("map.png", PNG_BYTES),
      ],
      "notes",
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    expect(
      await readStoredBytes(database, "teselarium-browser:///r1/cover.jpg"),
    ).toEqual([1, 2, 3]);
    expect(
      await readStoredBytes(database, "teselarium-browser:///r1/map.png"),
    ).toEqual(PNG_BYTES);
  });

  it("removes a missing tile's media", async function removesMissingTileMedia(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "notes", [
      pickText("a.md", writeTile("A", ['cover: "./cover.jpg"'])),
      pickText("b.md", writeTile("B", [])),
      pickBytes("cover.jpg", JPEG_BYTES),
    ]);

    const review = await planImport(
      [pickText("b.md", writeTile("B", []))],
      "notes",
      await readSources(database),
    );
    const checked = new Set(["teselarium-browser:///r1/a.md"]);
    await database.apply(applyReview(review, checked, UPDATE_TIME));

    expect(
      await database.readBlob("teselarium-browser:///r1/cover.jpg"),
    ).toBeNull();
  });
});
