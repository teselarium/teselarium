import type { BrowserDatabaseChanges } from "../core/storage/index.ts";
import {
  buildNoChanges,
  syncExportedEntry,
  zipTexts,
} from "./folder_archive.ts";
import type { ArchivedEntry } from "./folder_archive.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/** The `.zip` of a stored collection, its name, and the changes that make its files unchanged since export. */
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
 * How many segments of the collection's folder the archive's paths start
 * after: the collection's folder, or the folder it shares with a tile that
 * lies outside it, so every path stays inside the archive.
 */
function readBaseLength(
  collection: UserCatalogEntry,
  tiles: readonly ArchivedEntry[],
): number {
  const collectionFolder = readFolderSegments(collection.address);
  let baseLength = collectionFolder.length;
  for (const tile of tiles) {
    baseLength = Math.min(
      baseLength,
      countSharedSegments(
        collectionFolder,
        readFolderSegments(tile.entry.address),
      ),
    );
  }
  return baseLength;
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
 * The `.zip`'s name of a stored collection: the folder its file is in, by
 * its provenance path, or the picked folder for a file at the folder's top,
 * or the file's name without its extension for a collection imported alone.
 */
export function readCollectionArchiveName(
  collection: UserCatalogEntry,
): string {
  const path = collection.provenance.path ?? "collection.yaml";
  const segments = path.split("/");
  let name = removeYamlExtension(segments[segments.length - 1]);
  if (segments.length > 1) {
    name = segments[segments.length - 2];
  } else if (collection.provenance.folder !== null) {
    name = collection.provenance.folder;
  }
  const archiveName = `${name}.zip`;
  return archiveName;
}

/**
 * The `.zip` of a stored collection: its file, and each tile it lists that
 * is stored at its root, at their paths from the collection's folder, with
 * their stored texts. `tileAddresses` are the tiles the collection lists,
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
  const baseLength = readBaseLength(collection.entry, tiles);
  const texts = new Map<string, string>();
  const changes = buildNoChanges();
  for (const archived of [collection, ...tiles]) {
    texts.set(
      buildArchivePath(archived.entry.address, baseLength),
      archived.text,
    );
    changes.putEntries.push(
      syncExportedEntry(archived.entry, archived.currentVersion),
    );
  }
  const archive: CollectionArchive = {
    name: readCollectionArchiveName(collection.entry),
    bytes: zipTexts(texts),
    changes,
  };
  return archive;
}
