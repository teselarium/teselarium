import { fetchFile, parseYaml } from "../../lib/files/index.ts";
import type { BrowserFileReader, LocalFiles } from "../../lib/files/index.ts";
import type { StoredMedia } from "../../lib/core/storage/index.ts";
import { loadModFile } from "../../lib/mod/index.ts";
import type { ModFile, ModLoadOptions } from "../../lib/mod/index.ts";
import {
  readTileLabel,
  validateMosaicDraft,
} from "../../lib/core/engine/index.ts";
import type {
  DraftLoadCache,
  DraftValidation,
} from "../../lib/core/engine/index.ts";
import { readStageCatalog } from "../../lib/core/stage/index.ts";
import {
  buildLoadedMosaic,
  DRAFT_ADDRESS,
  loadMosaicFile,
  resolveMosaicReference,
} from "../../lib/mosaic/index.ts";
import type { LoadedMosaic } from "../../lib/mosaic/index.ts";
import {
  loadTile,
  loadTileBatch,
  readTileCollectionIndex,
} from "../../lib/tile/index.ts";
import type { Tile, TileCollectionIndex } from "../../lib/tile/index.ts";
import {
  isTileFileName,
  listTileCollections,
  listTextMediaAddresses,
  readFileKind,
  readStoredMediaReferences,
} from "../../lib/user_catalog/index.ts";
import type {
  ArchivedEntry,
  ArchivedMedia,
  CollectionMembers,
  FileKind,
  ReviewSources,
  UserCatalogEntry,
  UserCatalogKind,
} from "../../lib/user_catalog/index.ts";
import {
  readUserCatalogBlob,
  readUserCatalogText,
  readUserCatalogVersions,
} from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";

function readStoredText(
  store: UserCatalogStore,
  address: string,
): Promise<string | null> {
  return readUserCatalogText(store, address);
}

function readStoredBlob(
  store: UserCatalogStore,
  address: string,
): Promise<StoredMedia | null> {
  return readUserCatalogBlob(store, address);
}

/** The store's files, texts and media, at their `teselarium-browser:` addresses. */
function buildStoredFileReader(store: UserCatalogStore): BrowserFileReader {
  const reader: BrowserFileReader = {
    readText: readStoredText.bind(undefined, store),
    readBlob: readStoredBlob.bind(undefined, store),
  };
  return reader;
}

/**
 * The stage's fetch options, with the default mods folder, as a mosaic is
 * loaded when it opens, and the store's own files at `teselarium-browser:`
 * addresses.
 */
function readMosaicOptions(store: UserCatalogStore): ModLoadOptions {
  const options: ModLoadOptions = {
    ...store.stage.fetchOptions,
    defaultModsFolder: store.stage.defaults.folder,
    browserFiles: buildStoredFileReader(store),
  };
  return options;
}

function readPickedMosaic(
  store: UserCatalogStore,
  address: string,
  localFiles: LocalFiles,
): Promise<LoadedMosaic> {
  return loadMosaicFile(address, { ...readMosaicOptions(store), localFiles });
}

function readPickedCollection(
  store: UserCatalogStore,
  address: string,
  localFiles: LocalFiles,
): Promise<TileCollectionIndex> {
  return readTileCollectionIndex(address, {
    ...readMosaicOptions(store),
    localFiles,
  });
}

function readPickedTile(
  store: UserCatalogStore,
  address: string,
  localFiles: LocalFiles,
): Promise<Tile> {
  return loadTile(address, { ...readMosaicOptions(store), localFiles });
}

function readPickedMod(
  store: UserCatalogStore,
  address: string,
  localFiles: LocalFiles,
): Promise<ModFile> {
  return loadModFile(address, { ...readMosaicOptions(store), localFiles });
}

/** What the import and update reviews read: the current entries, the stored texts, and the real mod file, mosaic, collection and tile loaders. */
export function buildReviewSources(store: UserCatalogStore): ReviewSources {
  const sources: ReviewSources = {
    entries: store.snapshot.entries,
    storedFiles: buildStoredFileReader(store),
    storedVersions: {
      readVersions: readUserCatalogVersions.bind(undefined, store),
    },
    readMosaic: readPickedMosaic.bind(undefined, store),
    readCollection: readPickedCollection.bind(undefined, store),
    readTile: readPickedTile.bind(undefined, store),
    readMod: readPickedMod.bind(undefined, store),
  };
  return sources;
}

/** The stored media each stored tile refers to, read from their stored texts, for a removal. */
export function readUserMediaReferences(
  store: UserCatalogStore,
): Promise<Map<string, string[]>> {
  return readStoredMediaReferences(
    store.snapshot.entries,
    buildStoredFileReader(store),
  );
}

/** Loads a mosaic file, stored or remote, without its mod or collection, as the stage would. */
export function loadUserMosaic(
  store: UserCatalogStore,
  address: string,
): Promise<LoadedMosaic> {
  return loadMosaicFile(address, readMosaicOptions(store));
}

/** The catalog list of each entry kind. */
const CATALOG_LISTS = {
  mod: "mods",
  mosaic: "mosaics",
  collection: "collections",
  tile: "tiles",
} as const;

/** Whether the catalog already lists an entry of `kind` at `address`, at any place. */
export async function isListedEntry(
  store: UserCatalogStore,
  address: string,
  kind: UserCatalogKind,
): Promise<boolean> {
  const catalog = await readStageCatalog(store.stage);
  for (const entry of catalog[CATALOG_LISTS[kind]]) {
    if (entry.source === address) {
      return true;
    }
  }
  return false;
}

/**
 * A remote file's address as the add dialog reads it: a `.yaml`, `.yml` or
 * `.md` file itself, and any other address a mosaic folder's `mosaic.yaml`,
 * as a mosaic reference.
 */
export function resolveRemoteEntryAddress(typed: string): string {
  if (isTileFileName(new URL(typed).pathname)) {
    return typed;
  }
  return resolveMosaicReference(typed, undefined);
}

/** Reads the remote file at `address` alone, and its kind from its content. */
export async function readRemoteFileKind(
  store: UserCatalogStore,
  address: string,
): Promise<FileKind> {
  const file = await fetchFile(address, readMosaicOptions(store));
  return readFileKind(new URL(file.source).pathname, file.content);
}

/**
 * Loads a remote file with its kind's loader, so a file the loader refuses
 * is not added: a mod file without any file it names, a mosaic without its
 * mod or collection, and a collection's index without any of its tiles.
 * Raises the loader's error.
 */
export async function checkRemoteEntry(
  store: UserCatalogStore,
  address: string,
  kind: UserCatalogKind,
): Promise<void> {
  const options = readMosaicOptions(store);
  if (kind === "mod") {
    await loadModFile(address, options);
  } else if (kind === "collection") {
    await readTileCollectionIndex(address, options);
  } else if (kind === "tile") {
    await loadTile(address, options);
  } else {
    await loadMosaicFile(address, options);
  }
}

/**
 * Validates a draft as `mosaics.validate` does, through the stage's fetch
 * options and the stored files, without any permission check: the app, not
 * a mod, asks.
 */
export function validateUserDraft(
  store: UserCatalogStore,
  content: string,
  address: string | null,
  loads: DraftLoadCache,
): Promise<DraftValidation> {
  return validateMosaicDraft(content, address, {
    fetchOptions: readMosaicOptions(store),
    loads,
  });
}

/**
 * A mosaic file's text read as the loader reads it, at `address` or the
 * draft address, or `null` when the loader refuses it.
 */
export function readDraftMosaic(
  store: UserCatalogStore,
  content: string,
  address: string | null,
): LoadedMosaic | null {
  try {
    const parsedYaml = parseYaml({ source: address ?? DRAFT_ADDRESS, content });
    return buildLoadedMosaic(parsedYaml, readMosaicOptions(store));
  } catch {
    return null;
  }
}

/** The stored media a stored tile's text refers to, those the store holds. */
async function readTileMedia(
  store: UserCatalogStore,
  text: string,
  entry: UserCatalogEntry,
): Promise<ArchivedMedia[]> {
  const media: ArchivedMedia[] = [];
  for (const address of listTextMediaAddresses(text, entry.address)) {
    const stored = await readUserCatalogBlob(store, address);
    if (stored !== null) {
      media.push({ address, bytes: stored.bytes });
    }
  }
  return media;
}

/** A stored file a mod brought, as bytes: a media file's own, or a text's in UTF-8. */
async function readModFile(
  store: UserCatalogStore,
  address: string,
): Promise<ArchivedMedia | null> {
  const media = await readUserCatalogBlob(store, address);
  if (media !== null) {
    const archived: ArchivedMedia = { address, bytes: media.bytes };
    return archived;
  }
  const text = await readUserCatalogText(store, address);
  if (text === null) {
    return null;
  }
  const encoded = new TextEncoder().encode(text);
  const archived: ArchivedMedia = {
    address,
    bytes: encoded.buffer.slice(0, encoded.byteLength),
  };
  return archived;
}

/** The files a stored mod brought that the store holds, as bytes. */
async function readModFiles(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
): Promise<ArchivedMedia[]> {
  const files: ArchivedMedia[] = [];
  for (const address of entry.files ?? []) {
    const file = await readModFile(store, address);
    if (file !== null) {
      files.push(file);
    }
  }
  return files;
}

/** What an export takes with an entry's file: a tile's stored media, a mod's files, or none. */
async function readEntryFiles(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
  text: string,
): Promise<ArchivedMedia[]> {
  if (entry.kind === "tile") {
    return readTileMedia(store, text, entry);
  }
  if (entry.kind === "mod") {
    return readModFiles(store, entry);
  }
  const none: ArchivedMedia[] = [];
  return none;
}

/**
 * A stored entry's text and current version, and a tile's stored media or
 * a mod's files, for an export, or `null` when its file is gone.
 */
export async function readArchivedEntry(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
): Promise<ArchivedEntry | null> {
  const text = await readUserCatalogText(store, entry.address);
  if (text === null) {
    return null;
  }
  const versions = await readUserCatalogVersions(store, entry.address);
  const archived: ArchivedEntry = {
    entry,
    text,
    currentVersion: versions[0]?.savedAt ?? null,
    media: await readEntryFiles(store, entry, text),
  };
  return archived;
}

/** The tile addresses a collection lists, read from its index, which loads no tile. */
export async function readCollectionTileAddresses(
  store: UserCatalogStore,
  address: string,
): Promise<string[]> {
  const collectionIndex = await readTileCollectionIndex(
    address,
    readMosaicOptions(store),
  );
  return collectionIndex.tiles;
}

/** A collection's index, or `null` when it cannot be read, so it lists no tile. */
async function readCollectionMembers(
  store: UserCatalogStore,
  source: string,
): Promise<CollectionMembers | null> {
  try {
    const collectionIndex = await readTileCollectionIndex(
      source,
      readMosaicOptions(store),
    );
    return collectionIndex;
  } catch {
    return null;
  }
}

/**
 * The collections of the catalog that list the tile at `tileAddress`, read
 * from their indexes in parallel, which load no tile. A collection that
 * cannot be read lists none.
 */
export async function readTileCollections(
  store: UserCatalogStore,
  tileAddress: string,
): Promise<CollectionMembers[]> {
  const catalog = await readStageCatalog(store.stage);
  const pending: Promise<CollectionMembers | null>[] = [];
  for (const collection of catalog.collections) {
    pending.push(readCollectionMembers(store, collection.source));
  }
  const collections: CollectionMembers[] = [];
  for (const collection of await Promise.all(pending)) {
    if (collection !== null) {
      collections.push(collection);
    }
  }
  return listTileCollections(tileAddress, collections);
}

/** The title of a user entry's file as its kind's loader reads it, or `null` for a tile without one. */
export async function loadEntryTitle(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
): Promise<string | null> {
  const options = readMosaicOptions(store);
  if (entry.kind === "mod") {
    const modFile = await loadModFile(entry.address, options);
    return modFile.title;
  }
  if (entry.kind === "mosaic") {
    const mosaic = await loadMosaicFile(entry.address, options);
    return mosaic.title;
  }
  if (entry.kind === "collection") {
    const collectionIndex = await readTileCollectionIndex(
      entry.address,
      options,
    );
    return collectionIndex.title;
  }
  const tile = await loadTile(entry.address, options);
  const title = tile.metadata.title;
  return typeof title === "string" && title !== "" ? title : null;
}

/**
 * The label of each tile at `addresses`, by address, as the mods see it
 * (see `readTileLabel`), read through the stage's fetch options and the
 * stored files, 6 at a time. A tile that cannot be read goes by its file
 * name.
 */
export async function readUserTileLabels(
  store: UserCatalogStore,
  addresses: readonly string[],
): Promise<Map<string, string>> {
  const results = await loadTileBatch(addresses, readMosaicOptions(store));
  const labels = new Map<string, string>();
  for (const [index, result] of results.entries()) {
    const tile =
      result.kind === "tile"
        ? result.tile
        : { source: addresses[index], metadata: {} };
    labels.set(addresses[index], readTileLabel(tile));
  }
  return labels;
}
