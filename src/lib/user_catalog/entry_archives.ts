import type { BrowserDatabaseChanges } from "../core/storage/index.ts";
import {
  buildNoChanges,
  isUnderRoot,
  syncExportedEntry,
  zipFiles,
} from "./folder_archive.ts";
import type { ArchivedEntry, ArchivedMedia } from "./folder_archive.ts";
import { readExportFileName } from "./user_catalog_entries.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/** The `.zip` of a stored collection, tile or mod, its name, and the changes that make its files unchanged since export. */
export interface CollectionArchive {
  /** `<name>.zip`, after the collection's folder, or its file's name. */
  name: string;
  bytes: Uint8Array;
  changes: Required<BrowserDatabaseChanges<UserCatalogEntry>>;
}

const KNOWN_EXTENSIONS = [".yaml", ".yml"];

/** The folder segments of an address's path, its file name left out. */
function readFolderSegments(address: string): string[] {
  const segments = new URL(address).pathname.split("/");
  const folderSegments = segments.slice(1, -1);
  return folderSegments;
}

function readFileSegment(address: string): string {
  const segments = new URL(address).pathname.split("/");
  const fileSegment = segments[segments.length - 1];
  return fileSegment;
}

/** How many leading segments two folders share. */
function countSharedSegments(
  first: readonly string[],
  second: readonly string[],
): number {
  let count = 0;
  while (
    count < first.length &&
    count < second.length &&
    first[count] === second[count]
  ) {
    count += 1;
  }
  return count;
}

/** A stored address's path inside the archive, from the archive's base folder. */
function buildArchivePath(address: string, baseLength: number): string {
  const segments = [
    ...readFolderSegments(address).slice(baseLength),
    readFileSegment(address),
  ];
  const archivePath = decodeURIComponent(segments.join("/"));
  return archivePath;
}

/** The stored tiles a collection lists at its root, in its order, each once. */
function listArchivedTiles(
  collection: UserCatalogEntry,
  tileAddresses: readonly string[],
  storedTiles: readonly ArchivedEntry[],
): ArchivedEntry[] {
  const archived: ArchivedEntry[] = [];
  for (const address of tileAddresses) {
    for (const stored of storedTiles) {
      const isListed =
        stored.entry.address === address &&
        stored.entry.place === "browser" &&
        stored.entry.root === collection.root &&
        !archived.includes(stored);
      if (isListed) {
        archived.push(stored);
      }
    }
  }
  return archived;
}

/**
 * How many segments of the main file's folder the archive's paths start
 * after: its folder, or the folder it shares with another file that lies
 * outside it, so every path stays inside the archive.
 */
function readBaseLength(
  mainAddress: string,
  otherAddresses: readonly string[],
): number {
  const mainFolder = readFolderSegments(mainAddress);
  let baseLength = mainFolder.length;
  for (const address of otherAddresses) {
    baseLength = Math.min(
      baseLength,
      countSharedSegments(mainFolder, readFolderSegments(address)),
    );
  }
  return baseLength;
}

/** The stored media of the tiles under `root`, each once. */
function listRootMedia(
  tiles: readonly ArchivedEntry[],
  root: string | null,
): ArchivedMedia[] {
  const media: ArchivedMedia[] = [];
  const addresses = new Set<string>();
  for (const tile of tiles) {
    for (const file of tile.media) {
      if (isUnderRoot(file.address, root) && !addresses.has(file.address)) {
        addresses.add(file.address);
        media.push(file);
      }
    }
  }
  return media;
}

function listArchivedAddresses(
  entries: readonly ArchivedEntry[],
  media: readonly ArchivedMedia[],
): string[] {
  const addresses: string[] = [];
  for (const archived of entries) {
    addresses.push(archived.entry.address);
  }
  for (const file of media) {
    addresses.push(file.address);
  }
  return addresses;
}

/**
 * The files of an archive at their paths from the main file's folder: the
 * entries' stored texts and the media's bytes. The changes sync each entry
 * with its current version.
 */
function buildArchiveFiles(
  entries: readonly ArchivedEntry[],
  media: readonly ArchivedMedia[],
  changes: Required<BrowserDatabaseChanges<UserCatalogEntry>>,
): Map<string, string | ArrayBuffer> {
  const baseLength = readBaseLength(
    entries[0].entry.address,
    listArchivedAddresses(entries, media),
  );
  const files = new Map<string, string | ArrayBuffer>();
  for (const archived of entries) {
    files.set(
      buildArchivePath(archived.entry.address, baseLength),
      archived.text,
    );
    changes.putEntries.push(
      syncExportedEntry(archived.entry, archived.currentVersion),
    );
  }
  for (const file of media) {
    files.set(buildArchivePath(file.address, baseLength), file.bytes);
  }
  return files;
}

function removeYamlExtension(fileName: string): string {
  for (const extension of KNOWN_EXTENSIONS) {
    if (fileName.toLowerCase().endsWith(extension)) {
      return fileName.slice(0, -extension.length);
    }
  }
  return fileName;
}

/**
 * The `.zip`'s name of a stored collection or mod: the folder its file is
 * in, by its provenance path, or the picked folder for a file at the
 * folder's top, or the file's name without its extension for a file
 * imported alone.
 */
export function readFolderArchiveName(entry: UserCatalogEntry): string {
  const path = entry.provenance.path ?? readExportFileName(entry);
  const segments = path.split("/");
  let name = removeYamlExtension(segments[segments.length - 1]);
  if (segments.length > 1) {
    name = segments[segments.length - 2];
  } else if (entry.provenance.folder !== null) {
    name = entry.provenance.folder;
  }
  const archiveName = `${name}.zip`;
  return archiveName;
}

/**
 * The `.zip` of a stored collection: its file, and each tile it lists that
 * is stored at its root, at their paths from the collection's folder, with
 * their stored texts, and the stored media those tiles refer to at their
 * root, with their bytes. `tileAddresses` are the tiles the collection lists,
 * resolved against its address. Tiles it lists by `url`, or stored at
 * another root, are not in the `.zip`, and the collection file still lists
 * them as written. The changes sync each archived file with its current
 * version.
 */
export function buildCollectionArchive(
  collection: ArchivedEntry,
  tileAddresses: readonly string[],
  storedTiles: readonly ArchivedEntry[],
): CollectionArchive {
  const tiles = listArchivedTiles(collection.entry, tileAddresses, storedTiles);
  const changes = buildNoChanges();
  const files = buildArchiveFiles(
    [collection, ...tiles],
    listRootMedia(tiles, collection.entry.root),
    changes,
  );
  const archive: CollectionArchive = {
    name: readFolderArchiveName(collection.entry),
    bytes: zipFiles(files),
    changes,
  };
  return archive;
}

/** `han_kang.zip` for a tile exported from `tiles/han_kang.md`. */
function readTileArchiveName(tile: UserCatalogEntry): string {
  const fileName = readExportFileName(tile);
  const name = fileName.toLowerCase().endsWith(".md")
    ? fileName.slice(0, -".md".length)
    : fileName;
  const archiveName = `${name}.zip`;
  return archiveName;
}

/**
 * The `.zip` of a stored tile that refers to stored media: the tile and its
 * media at their root, at their paths relative to the tile's folder, or to
 * the folder it shares with media outside it. The changes sync the tile with
 * its current version.
 */
export function buildTileArchive(tile: ArchivedEntry): CollectionArchive {
  const changes = buildNoChanges();
  const files = buildArchiveFiles(
    [tile],
    listRootMedia([tile], tile.entry.root),
    changes,
  );
  const archive: CollectionArchive = {
    name: readTileArchiveName(tile.entry),
    bytes: zipFiles(files),
    changes,
  };
  return archive;
}

/**
 * The `.zip` of a stored mod (see "Export an entry"): its mod file and the
 * files it brought, given as its `media`, at their paths from the mod
 * file's folder, or from the folder it shares with a file outside it. The
 * changes sync the mod file with its current version.
 */
export function buildModArchive(mod: ArchivedEntry): CollectionArchive {
  const changes = buildNoChanges();
  const files = buildArchiveFiles(
    [mod],
    listRootMedia([mod], mod.entry.root),
    changes,
  );
  const archive: CollectionArchive = {
    name: readFolderArchiveName(mod.entry),
    bytes: zipFiles(files),
    changes,
  };
  return archive;
}
