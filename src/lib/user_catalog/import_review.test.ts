import { describe, expect, it } from "vitest";
import type { LocalFiles, PickedFile } from "../files/index.ts";
import { createMemoryBrowserDatabase } from "../core/storage/index.ts";
import type { BrowserDatabase } from "../core/storage/index.ts";
import { loadMosaicFile } from "../mosaic/index.ts";
import type { LoadedMosaic } from "../mosaic/index.ts";
import { loadTile, readTileCollectionIndex } from "../tile/index.ts";
import type { Tile, TileCollectionIndex } from "../tile/index.ts";
import {
  applyReview,
  canApplyReview,
  classifyMatchingFile,
  isCheckableRow,
  listDefaultChecked,
  planImport,
  planUpdate,
} from "./index.ts";
import type {
  ImportReview,
  ImportReviewRow,
  ReviewSources,
  UserCatalogEntry,
} from "./index.ts";

const DEFAULT_MODS_FOLDER = "https://example.org/default_mods/";
const IMPORT_TIME = new Date("2026-11-20T10:00:00.000Z");
const SAVE_TIME = new Date("2026-11-20T18:00:00.000Z");
const UPDATE_TIME = new Date("2026-11-21T09:30:00.000Z");

function writeMosaic(title: string, collection: string): string {
  const text = [
    "mosaic:",
    `  title: "${title}"`,
    '  mod: "https://mods.example.net/book_list/"',
    `  collection: "${collection}"`,
    "",
  ].join("\n");
  return text;
}

const NOBEL_TEXT = writeMosaic(
  "Nobel map",
  "https://tiles.example.net/laureates/",
);
const POETS_TEXT = writeMosaic("Poets", "https://tiles.example.net/poets/");
const BROKEN_TEXT = 'mosaic:\n  mod: "https://mods.example.net/book_list/"\n';

function pickFile(path: string, text: string): PickedFile {
  const pickedFile: PickedFile = { path, content: new Blob([text]) };
  return pickedFile;
}

function readPickedMosaic(
  address: string,
  localFiles: LocalFiles,
): Promise<LoadedMosaic> {
  return loadMosaicFile(address, {
    localFiles,
    defaultModsFolder: DEFAULT_MODS_FOLDER,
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

/** Gives roots `root-1`, `root-2`… in order. */
class CountingRoots {
  private count = 0;

  createRoot(): string {
    this.count += 1;
    return `root-${this.count}`;
  }
}

async function readSources(
  database: BrowserDatabase<UserCatalogEntry>,
): Promise<ReviewSources> {
  const roots = new CountingRoots();
  const sources: ReviewSources = {
    entries: await database.readEntries(),
    storedFiles: database,
    storedVersions: database,
    readMosaic: readPickedMosaic,
    readCollection: readPickedCollection,
    readTile: readPickedTile,
    createRoot: roots.createRoot.bind(roots),
  };
  return sources;
}

function readRowSummary(row: ImportReviewRow): string {
  return `${row.path}: ${row.status}`;
}

function listRowSummaries(review: ImportReview): string[] {
  const summaries = review.rows.map(readRowSummary);
  return summaries;
}

function findRow(review: ImportReview, path: string): ImportReviewRow {
  for (const row of review.rows) {
    if (row.path === path) {
      return row;
    }
  }
  throw new Error(`The review has no row for "${path}"`);
}

async function importMyMosaics(
  database: BrowserDatabase<UserCatalogEntry>,
  picked: PickedFile[],
): Promise<void> {
  const review = await planImport(
    picked,
    "my-mosaics",
    await readSources(database),
  );
  await database.apply(
    applyReview(review, listDefaultChecked(review), IMPORT_TIME),
  );
}

/** Saves `text` over the stored entry in the app, as a save would. */
async function saveInApp(
  database: BrowserDatabase<UserCatalogEntry>,
  entry: UserCatalogEntry,
  text: string,
): Promise<UserCatalogEntry> {
  const savedEntry: UserCatalogEntry = {
    ...entry,
    provenance: {
      ...entry.provenance,
      updatedAt: SAVE_TIME.toISOString(),
      changedSinceExport: true,
    },
  };
  await database.apply({
    putFiles: [{ address: entry.address, text }],
    putEntries: [savedEntry],
    putVersions: [
      {
        address: entry.address,
        savedAt: SAVE_TIME.toISOString(),
        kind: "saved",
        text,
      },
    ],
    deleteAddresses: [],
  });
  return savedEntry;
}

/** Imports `nobel_map.yaml` in `my-mosaics`, then saves `editedText` over it in the app. */
async function importAndEdit(
  database: BrowserDatabase<UserCatalogEntry>,
  editedText: string,
): Promise<UserCatalogEntry> {
  await importMyMosaics(database, [pickFile("nobel_map.yaml", NOBEL_TEXT)]);
  const [entry] = await database.readEntries();
  return saveInApp(database, entry, editedText);
}

function readKind(version: { kind: string }): string {
  return version.kind;
}

describe("planImport", function describePlanImport(): void {
  it("Folder with other files", async function ignoresOtherFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("nobel_map.yaml", NOBEL_TEXT),
        pickFile("notes.txt", "Notes"),
        pickFile("cover.png", "PNG"),
      ],
      "my-mosaics",
      await readSources(database),
    );

    expect(listRowSummaries(review)).toEqual(["nobel_map.yaml: new"]);
    expect(review.ignoredCount).toBe(2);
  });

  it("New file of a folder", async function plansNewFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [pickFile("maps/nobel_map.yaml", NOBEL_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    expect(review.rows).toEqual([
      {
        kind: "mosaic",
        path: "maps/nobel_map.yaml",
        status: "new",
        title: "Nobel map",
        error: null,
        warnings: [],
        mediaWarnings: [],
        media: [],
        mediaReferences: [],
        address: "teselarium-browser:///root-1/maps/nobel_map.yaml",
        root: "root-1",
        text: NOBEL_TEXT,
        entry: null,
        versions: [],
        keepBothRoot: null,
        replacesLocalChanges: false,
        tiles: [],
        tileSummary: null,
        modFileCount: 0,
      },
    ]);
  });

  it("Picked again after a change", async function plansChangedFolder(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [
      pickFile("nobel_map.yaml", NOBEL_TEXT),
      pickFile("maps/other.yaml", POETS_TEXT),
    ]);

    const review = await planImport(
      [
        pickFile(
          "nobel_map.yaml",
          writeMosaic("Nobel map 2", "https://a.example/"),
        ),
        pickFile("maps/other.yaml", POETS_TEXT),
        pickFile("poets.yaml", POETS_TEXT),
      ],
      "my-mosaics",
      await readSources(database),
    );

    expect(listRowSummaries(review)).toEqual([
      "nobel_map.yaml: changed",
      "maps/other.yaml: unchanged",
      "poets.yaml: new",
    ]);
  });

  it("reuses the root of a folder name imported before", async function reusesRoot(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("nobel_map.yaml", NOBEL_TEXT)]);

    const review = await planImport(
      [
        pickFile("nobel_map.yaml", POETS_TEXT),
        pickFile("poets.yaml", POETS_TEXT),
      ],
      "my-mosaics",
      await readSources(database),
    );

    const [storedEntry] = await database.readEntries();
    expect(findRow(review, "nobel_map.yaml").address).toBe(storedEntry.address);
    expect(findRow(review, "nobel_map.yaml").entry).toEqual(storedEntry);
    expect(findRow(review, "poets.yaml").address).toBe(
      "teselarium-browser:///root-1/poets.yaml",
    );
  });

  it("gives each single file a root of its own", async function separatesSingleFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("nobel_map.yaml", NOBEL_TEXT),
        pickFile("poets.yaml", POETS_TEXT),
      ],
      null,
      await readSources(database),
    );

    expect(review.rows[0].address).toBe(
      "teselarium-browser:///root-1/nobel_map.yaml",
    );
    expect(review.rows[1].address).toBe(
      "teselarium-browser:///root-2/poets.yaml",
    );
  });

  it("Invalid mosaic", async function plansInvalidMosaic(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [pickFile("broken.yaml", BROKEN_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    const row = findRow(review, "broken.yaml");
    expect(row.status).toBe("invalid");
    expect(row.error).toContain('"title" must be a non-empty string');
    expect(listDefaultChecked(review)).toEqual(new Set());
  });

  it("File above 1 MB", async function plansLargeFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const largeText = `${NOBEL_TEXT}#${"x".repeat(1024 * 1024)}\n`;

    const review = await planImport(
      [pickFile("large.yaml", largeText)],
      "my-mosaics",
      await readSources(database),
    );

    expect(findRow(review, "large.yaml")).toMatchObject({
      status: "invalid",
      error: "larger than 1 MB",
      text: null,
    });
  });

  it("File deleted from the folder", async function plansMissingEntry(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [
      pickFile("nobel_map.yaml", NOBEL_TEXT),
      pickFile("old.yaml", POETS_TEXT),
    ]);

    const review = await planImport(
      [pickFile("nobel_map.yaml", NOBEL_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    expect(listRowSummaries(review)).toEqual([
      "nobel_map.yaml: unchanged",
      "old.yaml: missing",
    ]);
    expect(listDefaultChecked(review)).toEqual(new Set());
  });

  it("lists no missing entry for another folder or single files", async function keepsOtherFolders(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("old.yaml", POETS_TEXT)]);

    const otherFolder = await planImport(
      [pickFile("nobel_map.yaml", NOBEL_TEXT)],
      "other-mosaics",
      await readSources(database),
    );
    const singleFile = await planImport(
      [pickFile("nobel_map.yaml", NOBEL_TEXT)],
      null,
      await readSources(database),
    );

    expect(listRowSummaries(otherFolder)).toEqual(["nobel_map.yaml: new"]);
    expect(listRowSummaries(singleFile)).toEqual(["nobel_map.yaml: new"]);
  });

  it("Single file with a relative collection", async function warnsOutsideStore(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile(
          "nobel_map.yaml",
          writeMosaic("Nobel map", "../tiles/laureates"),
        ),
      ],
      null,
      await readSources(database),
    );

    const row = findRow(review, "nobel_map.yaml");
    expect(row.status).toBe("new");
    expect(row.warnings).toEqual([
      '"../tiles/laureates" is not in this browser, so the mosaic will not open until it is',
    ]);
    expect(listDefaultChecked(review)).toEqual(
      new Set([review.rows[0].address]),
    );
  });

  it("gives no warning for a relative collection among the picked files", async function keepsPickedReference(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile(
          "maps/nobel_map.yaml",
          writeMosaic("Nobel map", "../tiles/laureates"),
        ),
        pickFile(
          "tiles/laureates/collection.yaml",
          "collection:\n  title: L\n",
        ),
      ],
      "my-mosaics",
      await readSources(database),
    );

    expect(findRow(review, "maps/nobel_map.yaml").warnings).toEqual([]);
  });

  it("warns about a relative mod too", async function warnsRelativeMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const text = 'mosaic:\n  title: "Mine"\n  mod: "./mods/mine"\n';

    const review = await planImport(
      [pickFile("mine.yaml", text)],
      null,
      await readSources(database),
    );

    expect(findRow(review, "mine.yaml").warnings).toEqual([
      '"./mods/mine" is not in this browser, so the mosaic will not open until it is',
    ]);
  });
});

describe("Status of a matching file", function describeMatchingStatus(): void {
  const EDITED_TEXT = writeMosaic(
    "Nobel map, mine",
    "https://tiles.example.net/laureates/",
  );
  const FILE_TEXT = writeMosaic(
    "Nobel map, theirs",
    "https://tiles.example.net/laureates/",
  );

  it("Edited here, file untouched", async function plansChangedHere(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);

    const review = await planImport(
      [pickFile("nobel_map.yaml", NOBEL_TEXT)],
      "my-mosaics",
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    expect(listRowSummaries(review)).toEqual(["nobel_map.yaml: changed-here"]);
    expect(isCheckableRow(review.rows[0])).toBe(false);
    const [entry] = await database.readEntries();
    expect(await database.readText(entry.address)).toBe(EDITED_TEXT);
  });

  it("Edited on both sides", async function plansConflict(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);

    const review = await planImport(
      [pickFile("nobel_map.yaml", FILE_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    expect(listRowSummaries(review)).toEqual(["nobel_map.yaml: conflict"]);
    expect(listDefaultChecked(review)).toEqual(new Set());
    expect(review.rows[0].keepBothRoot).toEqual(expect.any(String));
  });

  it("Both changed the same way", async function plansSameEdit(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);

    const review = await planImport(
      [pickFile("nobel_map.yaml", EDITED_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    expect(listRowSummaries(review)).toEqual(["nobel_map.yaml: unchanged"]);
  });

  it("Take the file", async function takesFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const edited = await importAndEdit(database, EDITED_TEXT);
    const review = await planImport(
      [pickFile("nobel_map.yaml", FILE_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    await database.apply(
      applyReview(
        review,
        new Set(),
        UPDATE_TIME,
        new Map([[review.rows[0].address, "take-file"]]),
      ),
    );

    expect(await database.readText(edited.address)).toBe(FILE_TEXT);
    const versions = await database.readVersions(edited.address);
    expect(versions.map(readKind)).toEqual(["updated", "saved", "imported"]);
    expect(versions[1].text).toBe(EDITED_TEXT);
    const [entry] = await database.readEntries();
    expect(entry.syncedAt).toBe(UPDATE_TIME.toISOString());
    expect(entry.provenance.changedSinceExport).toBe(false);
  });

  it("Keep both", async function keepsBoth(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const edited = await importAndEdit(database, EDITED_TEXT);
    const conflictReview = await planImport(
      [pickFile("nobel_map.yaml", FILE_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    await database.apply(
      applyReview(
        conflictReview,
        new Set(),
        UPDATE_TIME,
        new Map([[conflictReview.rows[0].address, "keep-both"]]),
      ),
    );

    expect(await database.readText(edited.address)).toBe(EDITED_TEXT);
    const entries = await database.readEntries();
    expect(entries).toHaveLength(2);
    const copy = entries[1];
    const copyRoot = conflictReview.rows[0].keepBothRoot;
    expect(copy.root).toBe(copyRoot);
    expect(copy.address).toBe(
      `teselarium-browser:///${copyRoot}/nobel_map%20(from%20file).yaml`,
    );
    expect(copy.provenance).toMatchObject({
      folder: null,
      path: "nobel_map (from file).yaml",
      changedSinceExport: false,
    });
    expect(await database.readText(copy.address)).toBe(FILE_TEXT);
    const copyVersions = await database.readVersions(copy.address);
    expect(copyVersions.map(readKind)).toEqual(["imported"]);
  });

  it("Keep mine", async function keepsMine(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);
    const review = await planImport(
      [pickFile("nobel_map.yaml", FILE_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    const changes = applyReview(
      review,
      new Set(),
      UPDATE_TIME,
      new Map([[review.rows[0].address, "keep-mine"]]),
    );

    expect(changes).toEqual({
      putFiles: [],
      putEntries: [],
      putVersions: [],
      deleteVersions: [],
      deleteAddresses: [],
    });
  });

  it("changes nothing for a conflict without a choice", async function ignoresUnchosen(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);
    const review = await planImport(
      [pickFile("nobel_map.yaml", FILE_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    const changes = applyReview(
      review,
      new Set([review.rows[0].address]),
      UPDATE_TIME,
    );

    expect(changes.putFiles).toEqual([]);
  });
});

describe("classifyMatchingFile", function describeClassify(): void {
  it("is unchanged when the file is the stored text", function isUnchanged(): void {
    expect(classifyMatchingFile("b", "b", "a")).toBe("unchanged");
  });

  it("is changed when only the file differs from the synced text", function isChanged(): void {
    expect(classifyMatchingFile("b", "a", "a")).toBe("changed");
  });

  it("is changed here when only the stored text does", function isChangedHere(): void {
    expect(classifyMatchingFile("a", "b", "a")).toBe("changed-here");
  });

  it("is a conflict when both changed differently", function isConflict(): void {
    expect(classifyMatchingFile("c", "b", "a")).toBe("conflict");
  });

  it("is a conflict for a mosaic never synced", function isUnsyncedConflict(): void {
    expect(classifyMatchingFile("c", "b", null)).toBe("conflict");
  });
});

describe("canApplyReview", function describeCanApplyReview(): void {
  const EDITED_TEXT = writeMosaic(
    "Nobel map, mine",
    "https://tiles.example.net/laureates/",
  );
  const FILE_TEXT = writeMosaic(
    "Nobel map, theirs",
    "https://tiles.example.net/laureates/",
  );

  it("waits for a choice for each conflict, or a checked row", async function waitsForChoices(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importAndEdit(database, EDITED_TEXT);
    const review = await planImport(
      [
        pickFile("nobel_map.yaml", FILE_TEXT),
        pickFile("poets.yaml", POETS_TEXT),
      ],
      "my-mosaics",
      await readSources(database),
    );

    expect(canApplyReview(review, new Set(), new Map())).toBe(false);
    expect(
      canApplyReview(review, new Set([review.rows[1].address]), new Map()),
    ).toBe(true);
    expect(
      canApplyReview(
        review,
        new Set(),
        new Map([[review.rows[0].address, "keep-mine"]]),
      ),
    ).toBe(true);
  });
});

describe("planUpdate", function describePlanUpdate(): void {
  it("Update from a file", async function plansUpdate(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [
      pickFile("maps/nobel_map.yaml", NOBEL_TEXT),
    ]);
    const [entry] = await database.readEntries();

    const review = await planUpdate(
      pickFile("nobel_map (2).yaml", POETS_TEXT),
      entry,
      await readSources(database),
    );

    expect(review.rows).toHaveLength(1);
    expect(review.rows[0]).toMatchObject({
      path: "maps/nobel_map.yaml",
      status: "changed",
      address: entry.address,
      entry,
    });
  });

  it("Unchanged and invalid files", async function plansUnchangedUpdate(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("nobel_map.yaml", NOBEL_TEXT)]);
    const [entry] = await database.readEntries();
    const sources = await readSources(database);

    const unchanged = await planUpdate(
      pickFile("copy.yaml", NOBEL_TEXT),
      entry,
      sources,
    );
    const invalid = await planUpdate(
      pickFile("broken.yaml", BROKEN_TEXT),
      entry,
      sources,
    );

    expect(unchanged.rows[0].status).toBe("unchanged");
    expect(invalid.rows[0].status).toBe("invalid");
  });

  it("Update over local edits", async function plansUpdateOverEdits(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const editedText = writeMosaic("Nobel map, mine", "https://a.example/");
    const edited = await importAndEdit(database, editedText);

    const review = await planUpdate(
      pickFile("nobel_map.yaml", POETS_TEXT),
      edited,
      await readSources(database),
    );
    await database.apply(
      applyReview(review, new Set([review.rows[0].address]), UPDATE_TIME),
    );

    expect(review.rows[0].status).toBe("changed");
    expect(review.rows[0].replacesLocalChanges).toBe(true);
    const versions = await database.readVersions(edited.address);
    expect(versions.map(readKind)).toEqual(["updated", "saved", "imported"]);
    expect(versions[1].text).toBe(editedText);
  });

  it("says nothing about local changes for an entry not changed since export", async function plansPlainUpdate(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("nobel_map.yaml", NOBEL_TEXT)]);
    const [entry] = await database.readEntries();

    const review = await planUpdate(
      pickFile("nobel_map.yaml", POETS_TEXT),
      entry,
      await readSources(database),
    );

    expect(review.rows[0].replacesLocalChanges).toBe(false);
  });

  it("updates an entry edited here back to its file", async function plansRevert(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const edited = await importAndEdit(
      database,
      writeMosaic("Nobel map, mine", "https://a.example/"),
    );

    const review = await planUpdate(
      pickFile("nobel_map.yaml", NOBEL_TEXT),
      edited,
      await readSources(database),
    );

    expect(review.rows[0].status).toBe("changed");
    expect(review.rows[0].replacesLocalChanges).toBe(true);
  });
});

describe("applyReview", function describeApplyReview(): void {
  it("Imported from a folder", async function appliesNewFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const review = await planImport(
      [pickFile("maps/nobel_map.yaml", NOBEL_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    const changes = applyReview(
      review,
      new Set([review.rows[0].address]),
      IMPORT_TIME,
    );

    const address = "teselarium-browser:///root-1/maps/nobel_map.yaml";
    expect(changes).toEqual({
      putFiles: [{ address, text: NOBEL_TEXT }],
      putEntries: [
        {
          kind: "mosaic",
          address,
          place: "browser",
          root: "root-1",
          provenance: {
            folder: "my-mosaics",
            path: "maps/nobel_map.yaml",
            addedAt: "2026-11-20T10:00:00.000Z",
            updatedAt: null,
            changedSinceExport: false,
            copiedFrom: null,
          },
          syncedAt: "2026-11-20T10:00:00.000Z",
        },
      ],
      putVersions: [
        {
          address,
          savedAt: "2026-11-20T10:00:00.000Z",
          kind: "imported",
          text: NOBEL_TEXT,
        },
      ],
      deleteVersions: [],
      deleteAddresses: [],
    });
  });

  it("Updated", async function appliesUpdate(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [
      pickFile("maps/nobel_map.yaml", NOBEL_TEXT),
    ]);
    const [entry] = await database.readEntries();
    const review = await planUpdate(
      pickFile("nobel_map.yaml", POETS_TEXT),
      entry,
      await readSources(database),
    );

    await database.apply(
      applyReview(review, new Set([review.rows[0].address]), UPDATE_TIME),
    );

    const [updatedEntry] = await database.readEntries();
    expect(updatedEntry.address).toBe(entry.address);
    expect(updatedEntry.provenance).toEqual({
      folder: "my-mosaics",
      path: "maps/nobel_map.yaml",
      addedAt: "2026-11-20T10:00:00.000Z",
      updatedAt: "2026-11-21T09:30:00.000Z",
      changedSinceExport: false,
      copiedFrom: null,
    });
    expect(updatedEntry.syncedAt).toBe("2026-11-21T09:30:00.000Z");
    expect(await database.readText(entry.address)).toBe(POETS_TEXT);
    const versions = await database.readVersions(entry.address);
    expect(versions.map(readKind)).toEqual(["updated", "imported"]);
  });

  it("deletes a checked missing entry and its file", async function deletesMissing(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("old.yaml", POETS_TEXT)]);
    const [entry] = await database.readEntries();
    const review = await planImport(
      [],
      "my-mosaics",
      await readSources(database),
    );

    await database.apply(
      applyReview(review, new Set([review.rows[0].address]), UPDATE_TIME),
    );

    expect(await database.readEntries()).toEqual([]);
    expect(await database.readText(entry.address)).toBeNull();
  });

  it("keeps an unchecked missing entry", async function keepsUncheckedMissing(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importMyMosaics(database, [pickFile("old.yaml", POETS_TEXT)]);
    const review = await planImport(
      [],
      "my-mosaics",
      await readSources(database),
    );

    const changes = applyReview(review, new Set(), UPDATE_TIME);

    expect(changes).toEqual({
      putFiles: [],
      putEntries: [],
      putVersions: [],
      deleteVersions: [],
      deleteAddresses: [],
    });
  });

  it("ignores rows that cannot be checked", async function ignoresUncheckable(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const review = await planImport(
      [pickFile("broken.yaml", BROKEN_TEXT)],
      "my-mosaics",
      await readSources(database),
    );

    const changes = applyReview(
      review,
      new Set([review.rows[0].address]),
      IMPORT_TIME,
    );

    expect(changes).toEqual({
      putFiles: [],
      putEntries: [],
      putVersions: [],
      deleteVersions: [],
      deleteAddresses: [],
    });
  });
});

function writeCollection(title: string, tilePaths: readonly string[]): string {
  const tilesLine = tilePaths.length === 0 ? "  tiles: []" : "  tiles:";
  const lines = ["collection:", `  title: "${title}"`, tilesLine];
  for (const tilePath of tilePaths) {
    lines.push(`    - path: "${tilePath}"`);
  }
  lines.push("");
  const text = lines.join("\n");
  return text;
}

function writeTile(title: string): string {
  const text = `---\ntitle: "${title}"\n---\n\n${title}\n`;
  return text;
}

const LAUREATES_TEXT = writeCollection("Laureates", [
  "./tiles/a.md",
  "./tiles/b.md",
]);
const MOD_TEXT = 'mod:\n  title: "My mod"\n  type_path: "./item_type.md"\n';

async function importFolder(
  database: BrowserDatabase<UserCatalogEntry>,
  folder: string,
  picked: PickedFile[],
): Promise<ImportReview> {
  const review = await planImport(picked, folder, await readSources(database));
  await database.apply(
    applyReview(review, listDefaultChecked(review), IMPORT_TIME),
  );
  return review;
}

function readEntrySummary(entry: UserCatalogEntry): string {
  return `${entry.kind} ${entry.provenance.path ?? entry.address}`;
}

async function listEntrySummaries(
  database: BrowserDatabase<UserCatalogEntry>,
): Promise<string[]> {
  const entries = await database.readEntries();
  const summaries = entries.map(readEntrySummary);
  return summaries;
}

function readKindSummary(row: ImportReviewRow): string {
  return `${row.kind} ${row.path}: ${row.status}`;
}

describe("entry kinds in the review", function describeKinds(): void {
  it("Kinds in one folder", async function plansEachKind(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("nobel_map.yaml", NOBEL_TEXT),
        pickFile("laureates/collection.yaml", writeCollection("Laureates", [])),
        pickFile("notes.md", writeTile("Notes")),
      ],
      "my-folder",
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "mosaic nobel_map.yaml: new",
      "collection laureates/collection.yaml: new",
      "tile notes.md: new",
    ]);
  });

  it("Collection named as anything", async function plansAnyName(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [pickFile("laureates.yml", writeCollection("Laureates", []))],
      null,
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "collection laureates.yml: new",
    ]);
    expect(review.rows[0].title).toBe("Laureates");
  });

  it("lists a YAML file of no kind as not a mosaic", async function plansNoKind(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [pickFile("settings.yaml", "theme: dark\n")],
      null,
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "mosaic settings.yaml: invalid",
    ]);
    expect(review.rows[0].error).toContain('"mosaic"');
  });

  it("Entries of each kind", async function storesEachKind(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    await importFolder(database, "nobel", [
      pickFile("nobel_map.yaml", writeMosaic("Nobel map", "./laureates/")),
      pickFile("laureates/collection.yaml", LAUREATES_TEXT),
      pickFile("laureates/tiles/a.md", writeTile("A")),
      pickFile("laureates/tiles/b.md", writeTile("B")),
    ]);

    expect(await listEntrySummaries(database)).toEqual([
      "mosaic nobel_map.yaml",
      "collection laureates/collection.yaml",
      "tile laureates/tiles/a.md",
      "tile laureates/tiles/b.md",
    ]);
  });
});

describe("A collection brings its tiles", function describeCollectionTiles(): void {
  it("Collection with its tiles", async function plansCollectionTiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/b.md", writeTile("B")),
      pickFile("tiles/a.md", writeTile("A")),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "collection collection.yaml: new",
    ]);
    const [collection] = review.rows;
    expect(collection.tiles.map(readKindSummary)).toEqual([
      "tile tiles/a.md: new",
      "tile tiles/b.md: new",
    ]);
    expect(collection.tileSummary).toEqual({
      listed: 2,
      missing: 0,
      statuses: { new: 2 },
      media: 0,
    });
    expect(await listEntrySummaries(database)).toEqual([
      "collection collection.yaml",
      "tile tiles/a.md",
      "tile tiles/b.md",
    ]);
  });

  it("Tile not valid", async function plansInvalidTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("collection.yaml", LAUREATES_TEXT),
        pickFile("tiles/a.md", writeTile("A")),
        pickFile("tiles/b.md", "---\ntitle: [\n---\nB\n"),
      ],
      "laureates",
      await readSources(database),
    );

    const [collection] = review.rows;
    expect(collection.tileSummary?.statuses).toEqual({
      new: 1,
      "not-tile": 1,
    });
    const invalidTile = collection.tiles[1];
    expect(invalidTile.path).toBe("tiles/b.md");
    expect(invalidTile.error).toEqual(expect.any(String));
    expect(listDefaultChecked(review)).toEqual(new Set([collection.address]));
  });

  it("imports a changed tile of an unchanged collection", async function appliesChangedTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/a.md", writeTile("A")),
      pickFile("tiles/b.md", writeTile("B")),
    ]);

    const review = await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/a.md", writeTile("A, changed")),
      pickFile("tiles/b.md", writeTile("B")),
    ]);

    const [collection] = review.rows;
    expect(collection.status).toBe("unchanged");
    expect(isCheckableRow(collection)).toBe(true);
    expect(collection.tileSummary?.statuses).toEqual({
      changed: 1,
      unchanged: 1,
    });
    expect(await database.readText(collection.tiles[0].address)).toBe(
      writeTile("A, changed"),
    );
  });

  it("Collection with a missing tile", async function warnsMissingTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("collection.yaml", LAUREATES_TEXT),
        pickFile("tiles/a.md", writeTile("A")),
      ],
      "laureates",
      await readSources(database),
    );

    const [collection] = review.rows;
    expect(collection.warnings).toEqual([
      '"./tiles/b.md" is not in this browser, so the collection will report it missing until it is',
    ]);
    expect(collection.tileSummary).toMatchObject({ listed: 2, missing: 1 });
    expect(listDefaultChecked(review)).toEqual(new Set([collection.address]));
  });

  it("gives no warning for a tile stored before, nor an absolute url", async function keepsStoredTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("tiles/b.md", writeTile("B")),
    ]);
    const collectionText = [
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      '    - path: "./tiles/b.md"',
      '    - url: "https://tiles.example.net/c.md"',
      "",
    ].join("\n");

    const review = await planImport(
      [pickFile("collection.yaml", collectionText)],
      "laureates",
      await readSources(database),
    );

    const collection = findRow(review, "collection.yaml");
    expect(collection.warnings).toEqual([]);
    expect(collection.tileSummary).toEqual({
      listed: 2,
      missing: 0,
      statuses: {},
      media: 0,
    });
  });
});

describe("Tiles of several collections", function describeSharedTiles(): void {
  it("Shared tile", async function plansSharedTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "shared", [
      pickFile("poets.yaml", writeCollection("Poets", ["./tiles/shared.md"])),
      pickFile(
        "laureates.yaml",
        writeCollection("Laureates", ["./tiles/shared.md"]),
      ),
      pickFile("tiles/shared.md", writeTile("Shared")),
    ]);

    const [poets, laureates] = review.rows;
    expect(review.rows).toHaveLength(2);
    expect(poets.tiles[0]).toBe(laureates.tiles[0]);
    expect(poets.tileSummary?.statuses).toEqual({ new: 1 });
    expect(laureates.tileSummary?.statuses).toEqual({ new: 1 });
    expect(await listEntrySummaries(database)).toEqual([
      "collection poets.yaml",
      "tile tiles/shared.md",
      "collection laureates.yaml",
    ]);
  });

  it("updates a stored tile whichever collection lists it", async function updatesSharedTile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "shared", [
      pickFile("tiles/shared.md", writeTile("Shared")),
    ]);
    const [storedTile] = await database.readEntries();

    const review = await planImport(
      [
        pickFile("poets.yaml", writeCollection("Poets", ["./tiles/shared.md"])),
        pickFile("tiles/shared.md", writeTile("Shared, changed")),
      ],
      "shared",
      await readSources(database),
    );

    const [poets] = review.rows;
    expect(poets.tiles[0].entry).toEqual(storedTile);
    expect(poets.tiles[0].status).toBe("changed");
  });
});

describe("Loose tiles", function describeLooseTiles(): void {
  it("Folder of notes", async function plansLooseTiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "notes", [
      pickFile("a.md", writeTile("A")),
      pickFile("b.md", writeTile("B")),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "tile a.md: new",
      "tile b.md: new",
    ]);
    expect(listDefaultChecked(review).size).toBe(2);
    expect(await listEntrySummaries(database)).toEqual([
      "tile a.md",
      "tile b.md",
    ]);
  });
});

describe("Mods are recognized", function describeMods(): void {
  it("Folder with a mod", async function plansMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "mixed", [
      pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
      pickFile("nobel_map.yaml", NOBEL_TEXT),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: not-importable",
      "mosaic nobel_map.yaml: new",
    ]);
    expect(isCheckableRow(review.rows[0])).toBe(false);
    expect(await listEntrySummaries(database)).toEqual([
      "mosaic nobel_map.yaml",
    ]);
  });

  it("Tile type file of a mod", async function plansModFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
        pickFile("my_mod/item_type.md", "---\ntitle: Item\n---\n"),
        pickFile("my_mod/README.md", "# My mod\n"),
        pickFile("my_mod/main.js", "export {};\n"),
      ],
      "mods",
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: not-importable",
    ]);
    expect(review.rows[0].modFileCount).toBe(3);
    expect(review.ignoredCount).toBe(0);
  });
});

describe("applyReview of collections", function describeApplyCollections(): void {
  it("stores the collection, its tiles and one version each", async function storesVersions(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/a.md", writeTile("A")),
      pickFile("tiles/b.md", writeTile("B")),
    ]);

    const [collection] = review.rows;
    for (const row of [collection, ...collection.tiles]) {
      const versions = await database.readVersions(row.address);
      expect(versions.map(readKind)).toEqual(["imported"]);
      expect(await database.readText(row.address)).toBe(row.text);
    }
  });

  it("imports none of its tiles when unchecked", async function skipsUnchecked(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const review = await planImport(
      [
        pickFile("collection.yaml", LAUREATES_TEXT),
        pickFile("tiles/a.md", writeTile("A")),
      ],
      "laureates",
      await readSources(database),
    );

    const changes = applyReview(review, new Set(), IMPORT_TIME);

    expect(changes.putFiles).toEqual([]);
  });

  it("follows the choice of a tile in conflict", async function followsTileChoice(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/a.md", writeTile("A")),
    ]);
    const tileEntry = (await database.readEntries())[1];
    await saveInApp(database, tileEntry, writeTile("A, mine"));
    const review = await planImport(
      [
        pickFile("collection.yaml", LAUREATES_TEXT),
        pickFile("tiles/a.md", writeTile("A, theirs")),
        pickFile("tiles/b.md", writeTile("B")),
      ],
      "laureates",
      await readSources(database),
    );
    const [collection] = review.rows;
    const [conflictTile, newTile] = collection.tiles;
    expect(conflictTile.status).toBe("conflict");
    expect(canApplyReview(review, new Set(), new Map())).toBe(false);

    const unchosen = applyReview(
      review,
      new Set([collection.address]),
      UPDATE_TIME,
    );
    expect(unchosen.putFiles).toEqual([
      { address: newTile.address, text: writeTile("B") },
    ]);

    await database.apply(
      applyReview(
        review,
        new Set([collection.address]),
        UPDATE_TIME,
        new Map([[conflictTile.address, "keep-both"]]),
      ),
    );
    const entries = await database.readEntries();
    expect(entries.map(readEntrySummary)).toContain("tile a (from file).md");
    expect(await database.readText(conflictTile.address)).toBe(
      writeTile("A, mine"),
    );
  });
});

describe("planUpdate of each kind", function describeUpdateKinds(): void {
  it("Update a collection's file", async function updatesCollection(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
      pickFile("tiles/a.md", writeTile("A")),
      pickFile("tiles/b.md", writeTile("B")),
    ]);
    const [collection] = await database.readEntries();
    const changedText = writeCollection("Laureates", ["./tiles/a.md"]);

    const review = await planUpdate(
      pickFile("laureates (2).yaml", changedText),
      collection,
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "collection collection.yaml: changed",
    ]);
    const changes = applyReview(
      review,
      listDefaultChecked(review),
      UPDATE_TIME,
    );
    expect(changes.putFiles).toEqual([
      { address: collection.address, text: changedText },
    ]);
  });

  it("refuses a file that became another kind", async function refusesOtherKind(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("collection.yaml", LAUREATES_TEXT),
    ]);
    const [collection] = await database.readEntries();

    const review = await planUpdate(
      pickFile("nobel_map.yaml", NOBEL_TEXT),
      collection,
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "collection collection.yaml: not-collection",
    ]);
    expect(review.rows[0].error).toEqual(expect.any(String));
  });

  it("refuses a picked file that matches an entry of another kind", async function refusesMatchOfOtherKind(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importFolder(database, "laureates", [
      pickFile("index.yaml", LAUREATES_TEXT),
    ]);

    const review = await planImport(
      [pickFile("index.yaml", NOBEL_TEXT)],
      "laureates",
      await readSources(database),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "collection index.yaml: not-collection",
    ]);
  });
});

describe("roots of single files", function describeSingleFileRoots(): void {
  it("gives a collection and its tiles one root", async function sharesRoot(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [
        pickFile("laureates.yml", writeCollection("Laureates", ["./a.md"])),
        pickFile("a.md", writeTile("A")),
        pickFile("notes.md", writeTile("Notes")),
      ],
      null,
      await readSources(database),
    );

    const [collection, notes] = review.rows;
    expect(collection.tiles[0].root).toBe(collection.root);
    expect(notes.root).not.toBe(collection.root);
  });
});
