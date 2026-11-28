import { readFile } from "node:fs/promises";
import path from "node:path";
import { parse } from "yaml";

/*
 * Reads the vanilla instance catalog and the files it lists under `public/`,
 * so the `@instance-content` tests check what the catalog lists, in its
 * order, without naming the samples' titles or wording.
 */

const PUBLIC_DIRECTORY = path.resolve(import.meta.dirname, "../public");
const INSTANCE_CATALOG_FILE = path.resolve(
  import.meta.dirname,
  "../src/main/instance_catalog.ts",
);
const QUOTED_REFERENCE_PATTERN = /"([^"]+)"/g;

/** A list of the vanilla catalog. */
type CatalogList = "mods" | "collections" | "mosaics";

/** A collection of the vanilla catalog, as the collection explorer shows it. */
export interface VanillaCollection {
  title: string;
  description: string;
  tileCount: number;
}

/** A mosaic of the vanilla catalog, as the mosaic explorer shows it. */
export interface VanillaMosaic {
  title: string;
  description: string;
}

/** A `show` line of a mosaic's permissions. */
export interface VanillaShowLine {
  host: string;
  reason: string;
}

/** A mod as the mosaic viewer's "Mod" section shows it. */
export interface VanillaMod {
  title: string;
  version: string;
  api: string;
}

/** A mosaic of the vanilla catalog, with what the mosaic viewer shows of it. */
export interface VanillaMosaicDetails extends VanillaMosaic {
  /** Its reference in the catalog, relative to the app's address. */
  reference: string;
  /** Its aliases, each field with the names that rename to it. */
  aliases: Record<string, string[]>;
  /** The keys of its own config. */
  configKeys: string[];
  show: VanillaShowLine[];
  mod: VanillaMod;
  collection: VanillaCollection;
}

/** The default mosaic of a mod of the vanilla catalog, with that mod's title. */
export interface VanillaDefaultMosaic {
  title: string;
  modTitle: string;
}

/**
 * The references of one list of the vanilla instance catalog, in order. The
 * catalog is read as text: importing it would pull the app's modules into
 * the e2e type check.
 */
async function readCatalogReferences(list: CatalogList): Promise<string[]> {
  const source = await readFile(INSTANCE_CATALOG_FILE, "utf8");
  const listMatch = new RegExp(`${list}:\\s*\\[([^\\]]*)\\]`).exec(source);
  if (listMatch === null) {
    throw new Error(
      `Cannot find the "${list}: [...]" list of the vanilla catalog in ${INSTANCE_CATALOG_FILE}.`,
    );
  }
  const references: string[] = [];
  for (const match of listMatch[1].matchAll(QUOTED_REFERENCE_PATTERN)) {
    references.push(match[1]);
  }
  return references;
}

/** The file of a reference of the vanilla catalog, e.g. `./samples/mosaics/a.yaml`, under `public/`. */
function resolvePublicFile(reference: string): string {
  const file = path.resolve(PUBLIC_DIRECTORY, reference);
  const isInsidePublic = file.startsWith(PUBLIC_DIRECTORY + path.sep);
  if (!isInsidePublic) {
    throw new Error(
      `Cannot read the vanilla catalog's "${reference}": it is not a file of public/ (${PUBLIC_DIRECTORY}).`,
    );
  }
  return file;
}

/** The entry under `key` of a YAML file, e.g. the `mosaic` of a mosaic file. */
async function readYamlEntry(
  file: string,
  key: string,
): Promise<Record<string, unknown>> {
  const text = await readFile(file, "utf8");
  const entry = (parse(text) as Record<string, unknown> | null)?.[key];
  if (typeof entry !== "object" || entry === null) {
    throw new Error(`The vanilla catalog's file ${file} has no "${key}" map.`);
  }
  return entry as Record<string, unknown>;
}

/** The text of `field` in an entry read from `file`. */
function readText(
  entry: Record<string, unknown>,
  field: string,
  file: string,
): string {
  const text = entry[field];
  if (typeof text !== "string") {
    throw new Error(
      `The vanilla catalog's file ${file} has no "${field}" text.`,
    );
  }
  return text;
}

async function readMosaic(reference: string): Promise<VanillaMosaic> {
  const file = resolvePublicFile(reference);
  const entry = await readYamlEntry(file, "mosaic");
  const mosaic: VanillaMosaic = {
    title: readText(entry, "title", file),
    description: readText(entry, "description", file),
  };
  return mosaic;
}

async function readCollection(reference: string): Promise<VanillaCollection> {
  const collection = await readCollectionFile(resolvePublicFile(reference));
  return collection;
}

/** The file at `location`, or the `fileName` of the folder at `location`. */
function resolveFolderFile(location: string, fileName: string): string {
  const file = location.endsWith(".yaml")
    ? location
    : path.join(location, fileName);
  return file;
}

/** A collection file, or the `collection.yaml` of a collection folder, at `location`. */
async function readCollectionFile(
  location: string,
): Promise<VanillaCollection> {
  const file = resolveFolderFile(location, "collection.yaml");
  const entry = await readYamlEntry(file, "collection");
  const tiles = entry.tiles;
  if (!Array.isArray(tiles)) {
    throw new Error(`The vanilla catalog's file ${file} has no "tiles" list.`);
  }
  const collection: VanillaCollection = {
    title: readText(entry, "title", file),
    description: readText(entry, "description", file),
    tileCount: tiles.length,
  };
  return collection;
}

/** A mod file, or the `mod_conf.yaml` of a mod folder, at `location`. */
async function readModFile(location: string): Promise<VanillaMod> {
  const file = resolveFolderFile(location, "mod_conf.yaml");
  const entry = await readYamlEntry(file, "mod");
  const mod: VanillaMod = {
    title: readText(entry, "title", file),
    version: readText(entry, "version", file),
    api: readText(entry, "api", file),
  };
  return mod;
}

/** The map under `field` of an entry, or an empty map when it has none. */
function readMap(
  entry: Record<string, unknown>,
  field: string,
): Record<string, unknown> {
  const value = entry[field];
  if (typeof value !== "object" || value === null) {
    const empty: Record<string, unknown> = {};
    return empty;
  }
  return value as Record<string, unknown>;
}

/** The `show` lines of a mosaic's permissions. */
function readShowLines(
  entry: Record<string, unknown>,
  file: string,
): VanillaShowLine[] {
  const show = readMap(entry, "permissions").show;
  const lines: VanillaShowLine[] = [];
  if (!Array.isArray(show)) {
    return lines;
  }
  for (const line of show as Record<string, unknown>[]) {
    lines.push({
      host: readText(line, "host", file),
      reason: readText(line, "reason", file),
    });
  }
  return lines;
}

async function readMosaicDetails(
  reference: string,
): Promise<VanillaMosaicDetails> {
  const file = resolvePublicFile(reference);
  const entry = await readYamlEntry(file, "mosaic");
  const folder = path.dirname(file);
  const details: VanillaMosaicDetails = {
    ...(await readMosaic(reference)),
    reference,
    aliases: readMap(entry, "aliases") as Record<string, string[]>,
    configKeys: Object.keys(readMap(entry, "config")),
    show: readShowLines(entry, file),
    mod: await readModFile(path.resolve(folder, readText(entry, "mod", file))),
    collection: await readCollectionFile(
      path.resolve(folder, readText(entry, "collection", file)),
    ),
  };
  return details;
}

/**
 * The mosaics the vanilla instance catalog lists, in catalog order, with
 * their aliases, config keys, `show` lines, mod and collection.
 */
export async function readVanillaMosaicDetails(): Promise<
  VanillaMosaicDetails[]
> {
  const mosaics: VanillaMosaicDetails[] = [];
  for (const reference of await readCatalogReferences("mosaics")) {
    mosaics.push(await readMosaicDetails(reference));
  }
  return mosaics;
}

/** The default mosaic of a mod folder of the vanilla catalog, or `null` when it has none. */
async function readDefaultMosaic(
  reference: string,
): Promise<VanillaDefaultMosaic | null> {
  const modFile = path.join(resolvePublicFile(reference), "mod_conf.yaml");
  const entry = await readYamlEntry(modFile, "mod");
  if (typeof entry.default_mosaic !== "string") {
    return null;
  }
  const mosaicFile = path.resolve(path.dirname(modFile), entry.default_mosaic);
  const mosaicEntry = await readYamlEntry(mosaicFile, "mosaic");
  const defaultMosaic: VanillaDefaultMosaic = {
    title: readText(mosaicEntry, "title", mosaicFile),
    modTitle: readText(entry, "title", modFile),
  };
  return defaultMosaic;
}

/** The mosaics the vanilla instance catalog lists, in catalog order. */
export async function readVanillaMosaics(): Promise<VanillaMosaic[]> {
  const mosaics: VanillaMosaic[] = [];
  for (const reference of await readCatalogReferences("mosaics")) {
    mosaics.push(await readMosaic(reference));
  }
  return mosaics;
}

/** The titles of the mosaics the vanilla instance catalog lists, in catalog order. */
export async function readVanillaMosaicTitles(): Promise<string[]> {
  const titles: string[] = [];
  for (const mosaic of await readVanillaMosaics()) {
    titles.push(mosaic.title);
  }
  return titles;
}

/** The collections the vanilla instance catalog lists, in catalog order. */
export async function readVanillaCollections(): Promise<VanillaCollection[]> {
  const collections: VanillaCollection[] = [];
  for (const reference of await readCatalogReferences("collections")) {
    collections.push(await readCollection(reference));
  }
  return collections;
}

/**
 * The default mosaics of the mods the vanilla instance catalog lists, in
 * the order of its mods. Default mod names, which are not folders of
 * `public/`, are skipped.
 */
export async function readVanillaDefaultMosaics(): Promise<
  VanillaDefaultMosaic[]
> {
  const defaultMosaics: VanillaDefaultMosaic[] = [];
  for (const reference of await readCatalogReferences("mods")) {
    if (!reference.startsWith("./")) {
      continue;
    }
    const defaultMosaic = await readDefaultMosaic(reference);
    if (defaultMosaic !== null) {
      defaultMosaics.push(defaultMosaic);
    }
  }
  return defaultMosaics;
}

/** The titles of the default mosaics of the vanilla catalog's mods, in the order of its mods. */
export async function readVanillaDefaultMosaicTitles(): Promise<string[]> {
  const titles: string[] = [];
  for (const defaultMosaic of await readVanillaDefaultMosaics()) {
    titles.push(defaultMosaic.title);
  }
  return titles;
}
