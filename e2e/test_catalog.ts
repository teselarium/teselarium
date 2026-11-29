import path from "node:path";
import { parse } from "yaml";
import { APP_ORIGIN_MOD_PATH } from "./mod_routes.ts";
import { readCatalogReferences } from "./catalog_source.ts";
import type { CatalogList } from "./catalog_source.ts";
import { buildTestCatalogFiles } from "./test_mods.ts";

/*
 * Reads the test catalog of the e2e builds and the files `serveTestCatalog`
 * serves for it, so the explorers' tests check what the catalog lists, in
 * its order, without repeating its titles.
 */

const TEST_CATALOG_FILE = path.resolve(
  import.meta.dirname,
  "../src/test/registries/test_instance_catalog.ts",
);

/** `./test-mods/`: how the test catalog's references start. */
const TEST_MODS_REFERENCE = `.${APP_ORIGIN_MOD_PATH}`;

/** A mod or mosaic of the test catalog, as an explorer shows it. */
export interface TestCatalogEntry {
  title: string;
  /** Its description, or `""` when its file has none. */
  description: string;
}

/** A collection of the test catalog, as the collection explorer shows it. */
export interface TestCatalogCollection extends TestCatalogEntry {
  tileCount: number;
}

/** An entry of the test catalog's list: the served file and the YAML map read from it. */
interface ServedEntry {
  file: string;
  entry: Record<string, unknown>;
}

/** The served file of a reference of the test catalog, e.g. `tiles/mod_conf.yaml` for `./test-mods/tiles/`. */
function findServedFile(reference: string, folderFileName: string): string {
  if (!reference.startsWith(TEST_MODS_REFERENCE)) {
    throw new Error(
      `Cannot read the test catalog's "${reference}": it is not under ${TEST_MODS_REFERENCE}.`,
    );
  }
  const relativePath = reference.slice(TEST_MODS_REFERENCE.length);
  const file = relativePath.endsWith("/")
    ? `${relativePath}${folderFileName}`
    : relativePath;
  return file;
}

/** The entry under `key` of the served YAML file `file`, e.g. the `mosaic` of a mosaic file. */
function readServedEntry(file: string, key: string): Record<string, unknown> {
  const text = buildTestCatalogFiles()[file];
  if (text === undefined) {
    throw new Error(
      `The test catalog lists ${file}, but serveTestCatalog serves no such file.`,
    );
  }
  const entry = (parse(text) as Record<string, unknown> | null)?.[key];
  if (typeof entry !== "object" || entry === null) {
    throw new Error(`The test catalog's file ${file} has no "${key}" map.`);
  }
  return entry as Record<string, unknown>;
}

/** The title and description of an entry read from `file`. */
function readCatalogEntry(
  entry: Record<string, unknown>,
  file: string,
): TestCatalogEntry {
  if (typeof entry.title !== "string") {
    throw new Error(`The test catalog's file ${file} has no "title" text.`);
  }
  const description =
    typeof entry.description === "string" ? entry.description : "";
  const catalogEntry: TestCatalogEntry = { title: entry.title, description };
  return catalogEntry;
}

/** The entries under `key` of the files of the list `list` of the test catalog, in catalog order. */
async function readTestCatalogList(
  list: CatalogList,
  key: string,
  folderFileName: string,
): Promise<ServedEntry[]> {
  const entries: ServedEntry[] = [];
  for (const reference of await readCatalogReferences(
    TEST_CATALOG_FILE,
    list,
  )) {
    const file = findServedFile(reference, folderFileName);
    const servedEntry: ServedEntry = {
      file,
      entry: readServedEntry(file, key),
    };
    entries.push(servedEntry);
  }
  return entries;
}

/** The mods the test catalog lists, in catalog order. */
export async function readTestCatalogMods(): Promise<TestCatalogEntry[]> {
  const mods: TestCatalogEntry[] = [];
  for (const { file, entry } of await readTestCatalogList(
    "mods",
    "mod",
    "mod_conf.yaml",
  )) {
    mods.push(readCatalogEntry(entry, file));
  }
  return mods;
}

/** The collections the test catalog lists, in catalog order. */
export async function readTestCatalogCollections(): Promise<
  TestCatalogCollection[]
> {
  const collections: TestCatalogCollection[] = [];
  for (const { file, entry } of await readTestCatalogList(
    "collections",
    "collection",
    "collection.yaml",
  )) {
    if (!Array.isArray(entry.tiles)) {
      throw new Error(`The test catalog's file ${file} has no "tiles" list.`);
    }
    const collection: TestCatalogCollection = {
      ...readCatalogEntry(entry, file),
      tileCount: entry.tiles.length,
    };
    collections.push(collection);
  }
  return collections;
}

/** The mosaics the test catalog lists, in catalog order. */
export async function readTestCatalogMosaics(): Promise<TestCatalogEntry[]> {
  const mosaics: TestCatalogEntry[] = [];
  for (const { file, entry } of await readTestCatalogList(
    "mosaics",
    "mosaic",
    "mosaic.yaml",
  )) {
    mosaics.push(readCatalogEntry(entry, file));
  }
  return mosaics;
}
