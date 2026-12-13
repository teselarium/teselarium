import { describe, expect, it } from "vitest";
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
  isCheckableRow,
  listDefaultChecked,
  planImport,
  planModUpdate,
  planUpdate,
} from "./index.ts";
import type {
  ImportReview,
  ImportReviewRow,
  ReviewSources,
  UserCatalogEntry,
} from "./index.ts";

type Database = BrowserDatabase<UserCatalogEntry>;

const IMPORT_TIME = new Date("2026-11-20T10:00:00.000Z");
const UPDATE_TIME = new Date("2026-11-21T09:30:00.000Z");

/** A mod file whose other lines follow its required ones. */
function writeMod(...lines: string[]): string {
  const text = [
    "mod:",
    '  title: "My mod"',
    '  version: "1.0.0"',
    '  entrypoint: "./main.js"',
    ...lines,
    "",
  ].join("\n");
  return text;
}

const MOD_TEXT = writeMod();
const MAIN_CODE = "export function mount() {}\n";
const ICON_SVG = '<svg xmlns="http://www.w3.org/2000/svg"></svg>';

function writeMosaic(title: string, mod: string): string {
  const text = `mosaic:\n  title: "${title}"\n  mod: "${mod}"\n`;
  return text;
}

const BOOKS_COLLECTION_TEXT =
  'collection:\n  title: "Books"\n  tiles:\n    - path: "./books/a.md"\n';
const BOOK_TILE_TEXT = '---\ntitle: "A"\n---\n\nA\n';

/** A mod at the top, its default mosaic, the mosaic's collection and its tile, as in the sample mods. */
function pickDefaultMosaicBundle(): PickedFile[] {
  const files: PickedFile[] = [
    pickFile("mod_conf.yaml", writeMod('  default_mosaic: "./mosaic.yaml"')),
    pickFile("main.js", MAIN_CODE),
    pickFile(
      "mosaic.yaml",
      `${writeMosaic("Default", "./")}  collection: "./books.yaml"\n`,
    ),
    pickFile("books.yaml", BOOKS_COLLECTION_TEXT),
    pickFile("books/a.md", BOOK_TILE_TEXT),
  ];
  return files;
}

function pickFile(
  path: string,
  content: string | Uint8Array<ArrayBuffer>,
): PickedFile {
  const pickedFile: PickedFile = { path, content: new Blob([content]) };
  return pickedFile;
}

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

/** Gives roots `root-1`, `root-2`… in order. */
class CountingRoots {
  private count = 0;

  createRoot(): string {
    this.count += 1;
    return `root-${this.count}`;
  }
}

async function readSources(database: Database): Promise<ReviewSources> {
  const roots = new CountingRoots();
  const sources: ReviewSources = {
    entries: await database.readEntries(),
    storedFiles: database,
    storedVersions: database,
    readMosaic: readPickedMosaic,
    readCollection: readPickedCollection,
    readTile: readPickedTile,
    readMod: readPickedMod,
    createRoot: roots.createRoot.bind(roots),
  };
  return sources;
}

function readKindSummary(row: ImportReviewRow): string {
  return `${row.kind} ${row.path}: ${row.status}`;
}

function findRow(review: ImportReview, path: string): ImportReviewRow {
  for (const row of review.rows) {
    if (row.path === path) {
      return row;
    }
  }
  throw new Error(`The review has no row for "${path}"`);
}

async function importPicked(
  database: Database,
  folder: string | null,
  picked: PickedFile[],
  now: Date = IMPORT_TIME,
): Promise<ImportReview> {
  const review = await planImport(picked, folder, await readSources(database));
  await database.apply(applyReview(review, listDefaultChecked(review), now));
  return review;
}

async function findEntry(
  database: Database,
  path: string,
): Promise<UserCatalogEntry> {
  for (const entry of await database.readEntries()) {
    if (entry.provenance.path === path) {
      return entry;
    }
  }
  throw new Error(`No entry was imported from "${path}"`);
}

describe("A mod brings its files", function describeModFiles(): void {
  it("Folder with a mod", async function importsModWithFiles(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "mixed", [
      pickFile("my_mod/mod_conf.yaml", writeMod('  test_path: "./test.js"')),
      pickFile("my_mod/main.js", MAIN_CODE),
      pickFile("my_mod/test.js", "export const cases = [];\n"),
      pickFile("my_mod/icon.svg", ICON_SVG),
      pickFile("nobel_map.yaml", writeMosaic("Nobel map", "mod_viewer")),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: new",
      "mosaic nobel_map.yaml: new",
    ]);
    const modRow = findRow(review, "my_mod/mod_conf.yaml");
    expect(modRow.title).toBe("My mod");
    expect(modRow.modFileCount).toBe(3);
    expect(modRow.warnings).toEqual([]);
    const entry = await findEntry(database, "my_mod/mod_conf.yaml");
    expect(entry.kind).toBe("mod");
    expect(entry.files).toEqual([
      "teselarium-browser:///root-1/my_mod/main.js",
      "teselarium-browser:///root-1/my_mod/test.js",
      "teselarium-browser:///root-1/my_mod/icon.svg",
    ]);
    expect(
      await database.readText("teselarium-browser:///root-1/my_mod/main.js"),
    ).toBe(MAIN_CODE);
    const icon = await database.readBlob(
      "teselarium-browser:///root-1/my_mod/icon.svg",
    );
    expect(icon?.type).toBe("image/svg+xml");
  });

  it("Tile type file of a mod", async function bringsTypeFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "mods", [
      pickFile(
        "my_mod/mod_conf.yaml",
        writeMod('  type_path: "./item_type.md"'),
      ),
      pickFile("my_mod/main.js", MAIN_CODE),
      pickFile("my_mod/item_type.md", "---\ntitle: Item\n---\n"),
      pickFile("my_mod/README.md", "# My mod\n"),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: new",
    ]);
    expect(review.rows[0].modFileCount).toBe(2);
    expect(review.ignoredCount).toBe(0);
    expect(
      await database.readText(
        "teselarium-browser:///root-1/my_mod/item_type.md",
      ),
    ).toBe("---\ntitle: Item\n---\n");
    expect(
      await database.readText("teselarium-browser:///root-1/my_mod/README.md"),
    ).toBeNull();
  });

  it("Missing entrypoint", async function warnsMissingEntrypoint(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await planImport(
      [pickFile("my_mod/mod_conf.yaml", MOD_TEXT)],
      "mods",
      await readSources(database),
    );

    const row = review.rows[0];
    expect(row.status).toBe("new");
    expect(isCheckableRow(row)).toBe(true);
    expect(row.warnings).toEqual([
      '"./main.js" is not in this browser, so the mod will not run until it is',
    ]);
  });

  it("does not warn about a file its stored mod holds", async function keepsStoredFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    await importPicked(database, "mods", [
      pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
      pickFile("my_mod/main.js", MAIN_CODE),
    ]);

    const review = await planImport(
      [pickFile("my_mod/mod_conf.yaml", MOD_TEXT)],
      "mods",
      await readSources(database),
    );

    expect(review.rows[0].warnings).toEqual([]);
  });

  it("Mosaic of a picked mod", async function joinsMosaicAndMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, null, [
      pickFile("nobel_map.yaml", writeMosaic("Nobel map", "./my_mod")),
      pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
      pickFile("my_mod/main.js", MAIN_CODE),
    ]);

    const mosaicRow = findRow(review, "nobel_map.yaml");
    const modRow = findRow(review, "my_mod/mod_conf.yaml");
    expect(mosaicRow.warnings).toEqual([]);
    expect(modRow.root).toBe(mosaicRow.root);
    expect((await findEntry(database, "my_mod/mod_conf.yaml")).root).toBe(
      (await findEntry(database, "nobel_map.yaml")).root,
    );
  });

  it("brings its default mosaic as one of its files", async function bringsDefaultMosaic(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "mods", [
      pickFile(
        "my_mod/mod_conf.yaml",
        writeMod('  default_mosaic: "./mosaic.yaml"'),
      ),
      pickFile("my_mod/main.js", MAIN_CODE),
      pickFile("my_mod/mosaic.yaml", writeMosaic("Default", "./")),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: new",
    ]);
    expect(findRow(review, "my_mod/mod_conf.yaml").modFileCount).toBe(2);
    expect(
      await database.readText(
        "teselarium-browser:///root-1/my_mod/mosaic.yaml",
      ),
    ).toBe(writeMosaic("Default", "./"));
  });

  it("Default mosaic with its collection", async function importsDefaultMosaicCollection(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "book_copy", [
      ...pickDefaultMosaicBundle(),
      pickFile("README.md", "# My mod\n"),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod mod_conf.yaml: new",
      "collection books.yaml: new",
    ]);
    expect(findRow(review, "mod_conf.yaml").modFileCount).toBe(2);
    expect(findRow(review, "books.yaml").tiles.map(readKindSummary)).toEqual([
      "tile books/a.md: new",
    ]);
    const kinds: string[] = [];
    for (const entry of await database.readEntries()) {
      kinds.push(`${entry.kind} ${entry.provenance.path}`);
    }
    expect(kinds).toEqual([
      "mod mod_conf.yaml",
      "collection books.yaml",
      "tile books/a.md",
    ]);
  });

  it("stores the default mosaic's collection at the mod's root when files are picked", async function sharesModRoot(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, null, [
      pickFile("books.yaml", BOOKS_COLLECTION_TEXT),
      pickFile("books/a.md", BOOK_TILE_TEXT),
      ...pickDefaultMosaicBundle().slice(0, 3),
    ]);

    expect(findRow(review, "books.yaml").root).toBe(
      findRow(review, "mod_conf.yaml").root,
    );
  });

  it("warns about a file larger than 25 MB", async function warnsLargeAsset(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const large = new Uint8Array(25 * 1024 * 1024 + 1);

    const review = await planImport(
      [
        pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
        pickFile("my_mod/main.js", MAIN_CODE),
        pickFile("my_mod/intro.mp4", large),
      ],
      "mods",
      await readSources(database),
    );

    const row = review.rows[0];
    expect(row.modFileCount).toBe(2);
    expect(row.mediaWarnings).toEqual([
      '"./intro.mp4" is larger than 25 MB, so it will not be stored',
    ]);
    expect(row.modFiles.length).toBe(1);
  });
});

describe("Import dialog with mods", function describeImportDialog(): void {
  it("Code kept for its mod", async function keepsModCode(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "my_mod", [
      pickFile("mod_conf.yaml", MOD_TEXT),
      pickFile("main.js", MAIN_CODE),
      pickFile("fonts/title.woff2", new Uint8Array([119, 79, 70, 50])),
    ]);

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod mod_conf.yaml: new",
    ]);
    expect(review.rows[0].modFileCount).toBe(2);
    expect(review.ignoredCount).toBe(0);
    const font = await database.readBlob(
      "teselarium-browser:///root-1/fonts/title.woff2",
    );
    expect(font?.type).toBe("font/woff2");
  });
});

describe("Kinds of mod assets", function describeModAssets(): void {
  it("Font next to a tile", async function ignoresTileFont(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "notes", [
      pickFile("a.md", '---\ntitle: A\nfont: "./title.woff2"\n---\n'),
      pickFile("title.woff2", new Uint8Array([119, 79, 70, 50])),
    ]);

    expect(review.rows[0].media).toEqual([]);
    expect(review.ignoredCount).toBe(1);
    expect(
      await database.readBlob("teselarium-browser:///root-1/title.woff2"),
    ).toBeNull();
  });
});

describe("Invalid mod", function describeInvalidMod(): void {
  it("Invalid mod", async function refusesInvalidMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();

    const review = await importPicked(database, "mods", [
      pickFile(
        "my_mod/mod_conf.yaml",
        'mod:\n  title: "My mod"\n  version: "1.0.0"\n',
      ),
      pickFile("my_mod/main.js", MAIN_CODE),
    ]);

    const row = review.rows[0];
    expect(readKindSummary(row)).toBe("mod my_mod/mod_conf.yaml: not-mod");
    expect(row.error).toContain('"entrypoint" must be a non-empty string');
    expect(isCheckableRow(row)).toBe(false);
    expect(await database.readEntries()).toEqual([]);
  });
});

describe("Update a mod", function describeUpdateMod(): void {
  async function importMyMod(database: Database): Promise<UserCatalogEntry> {
    await importPicked(database, "mods", [
      pickFile("my_mod/mod_conf.yaml", MOD_TEXT),
      pickFile("my_mod/main.js", MAIN_CODE),
      pickFile("my_mod/icon.svg", ICON_SVG),
    ]);
    return findEntry(database, "my_mod/mod_conf.yaml");
  }

  it("Update a mod from its folder", async function updatesFromFolder(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);
    const changedCode = "export function mount() { /* v2 */ }\n";

    const review = await planModUpdate(
      [
        pickFile("mod_conf.yaml", MOD_TEXT),
        pickFile("main.js", changedCode),
        pickFile("icon.svg", ICON_SVG),
      ],
      entry,
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    expect(review.rows.map(readKindSummary)).toEqual([
      "mod my_mod/mod_conf.yaml: changed",
    ]);
    expect(await database.readText(entry.files?.[0] ?? "")).toBe(changedCode);
    const updated = await findEntry(database, "my_mod/mod_conf.yaml");
    expect(updated.address).toBe(entry.address);
    expect(updated.files).toEqual(entry.files);
    expect(updated.provenance.updatedAt).toBe(UPDATE_TIME.toISOString());
  });

  it("removes a file the folder no longer has", async function removesDroppedFile(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);

    const review = await planModUpdate(
      [pickFile("mod_conf.yaml", MOD_TEXT), pickFile("main.js", MAIN_CODE)],
      entry,
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    expect(review.rows[0].status).toBe("changed");
    expect(
      await database.readBlob("teselarium-browser:///root-1/my_mod/icon.svg"),
    ).toBeNull();
  });

  it("finds the folder unchanged", async function findsUnchanged(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);

    const review = await planModUpdate(
      [
        pickFile("mod_conf.yaml", MOD_TEXT),
        pickFile("main.js", MAIN_CODE),
        pickFile("icon.svg", ICON_SVG),
      ],
      entry,
      await readSources(database),
    );

    expect(review.rows[0].status).toBe("unchanged");
  });

  it("keeps the stored files of an update from the mod file alone", async function keepsFilesOfFileUpdate(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);
    const changedText = writeMod('  description: "Shows clocks"');

    const review = await planUpdate(
      pickFile("mod_conf (2).yaml", changedText),
      entry,
      await readSources(database),
    );
    await database.apply(
      applyReview(review, listDefaultChecked(review), UPDATE_TIME),
    );

    const row = review.rows[0];
    expect(row.status).toBe("changed");
    expect(row.warnings).toEqual([]);
    expect(await database.readText(entry.address)).toBe(changedText);
    expect((await findEntry(database, "my_mod/mod_conf.yaml")).files).toEqual(
      entry.files,
    );
  });

  it("refuses a folder without a mod file", async function refusesFolderWithoutMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);

    await expect(
      planModUpdate(
        [pickFile("main.js", MAIN_CODE)],
        entry,
        await readSources(database),
      ),
    ).rejects.toThrow(`to update "${entry.address}"`);
  });

  it("removes a mod's files with its missing entry", async function removesMissingMod(): Promise<void> {
    const database = createMemoryBrowserDatabase<UserCatalogEntry>();
    const entry = await importMyMod(database);

    await importPicked(
      database,
      "mods",
      [pickFile("nobel_map.yaml", writeMosaic("Nobel map", "mod_viewer"))],
      UPDATE_TIME,
    );

    expect(await database.readText(entry.address)).toBe(MOD_TEXT);
    const review = await planImport(
      [pickFile("nobel_map.yaml", writeMosaic("Nobel map", "mod_viewer"))],
      "mods",
      await readSources(database),
    );
    const missing = findRow(review, "my_mod/mod_conf.yaml");
    await database.apply(
      applyReview(review, new Set([missing.address]), UPDATE_TIME),
    );
    expect(await database.readText(entry.address)).toBeNull();
    expect(await database.readText(entry.files?.[0] ?? "")).toBeNull();
  });
});
