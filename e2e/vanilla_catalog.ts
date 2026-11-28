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

/** A mod of the vanilla catalog, as the mod explorer shows it. */
export interface VanillaCatalogMod {
  title: string;
  description: string;
  /** The path of its mod file below the app's address, e.g. `/samples/mods/a/mod_conf.yaml`. */
  path: string;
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

/** A mod folder or mod file of the vanilla catalog, as the mod explorer lists it. */
async function readCatalogMod(reference: string): Promise<VanillaCatalogMod> {
  const file = resolveFolderFile(resolvePublicFile(reference), "mod_conf.yaml");
  const entry = await readYamlEntry(file, "mod");
  const relativePath = path.relative(PUBLIC_DIRECTORY, file);
  const mod: VanillaCatalogMod = {
    title: readText(entry, "title", file),
    description: readText(entry, "description", file),
    path: `/${relativePath.split(path.sep).join("/")}`,
  };
  return mod;
}

/**
 * The mods the vanilla instance catalog lists, in catalog order. Each must
 * be a mod of `public/`: a default mod name cannot be read here.
 */
export async function readVanillaMods(): Promise<VanillaCatalogMod[]> {
  const mods: VanillaCatalogMod[] = [];
  for (const reference of await readCatalogReferences("mods")) {
    if (!reference.startsWith("./")) {
      throw new Error(
        `Cannot read the vanilla catalog's mod "${reference}": only mods of public/ are read, not default mod names.`,
      );
    }
    mods.push(await readCatalogMod(reference));
  }
  return mods;
}

/** The titles of the mods the vanilla instance catalog lists, in catalog order. */
export async function readVanillaModTitles(): Promise<string[]> {
  const titles: string[] = [];
  for (const mod of await readVanillaMods()) {
    titles.push(mod.title);
  }
  return titles;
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
