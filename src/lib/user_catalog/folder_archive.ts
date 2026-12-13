import { strToU8, zipSync } from "fflate";
import type { Zippable } from "fflate";
import { buildBrowserFileAddress } from "../files/index.ts";
import type { BrowserDatabaseChanges } from "../core/storage/index.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/** A stored media file a stored tile refers to, or a file a stored mod brought, to export with it. */
export interface ArchivedMedia {
  address: string;
  bytes: ArrayBuffer;
}

/**
 * A stored entry to export: its stored text, the `savedAt` of its current
 * version, or `null` when it has none, and, for a tile, the stored media it
 * refers to, or, for a mod, the files it brought, which keep no versions.
 */
export interface ArchivedEntry {
  entry: UserCatalogEntry;
  text: string;
  currentVersion: string | null;
  media: ArchivedMedia[];
}

/** The `.zip` of a folder, and the changes that make its entries unchanged since export. */
export interface FolderArchive {
  bytes: Uint8Array;
  changes: Required<BrowserDatabaseChanges<UserCatalogEntry>>;
}

/** Changes with every list present and empty, for the export plans to fill. */
export function buildNoChanges(): Required<
  BrowserDatabaseChanges<UserCatalogEntry>
> {
  const changes: Required<BrowserDatabaseChanges<UserCatalogEntry>> = {
    putFiles: [],
    putEntries: [],
    putVersions: [],
    deleteVersions: [],
    deleteAddresses: [],
  };
  return changes;
}

/**
 * The entry synced with its current version, since its text was just
 * exported. An entry without a version, which only a write outside the
 * planners could leave, is kept as it is.
 */
export function syncExportedEntry(
  entry: UserCatalogEntry,
  currentVersion: string | null,
): UserCatalogEntry {
  if (currentVersion === null) {
    return entry;
  }
  const syncedEntry: UserCatalogEntry = {
    ...entry,
    provenance: { ...entry.provenance, changedSinceExport: false },
    syncedAt: currentVersion,
  };
  return syncedEntry;
}

/**
 * The changes after one stored entry was exported: it is synced with its
 * current version, so it is unchanged since export. No version is added,
 * since its text did not change.
 */
export function planExportSync(
  entry: UserCatalogEntry,
  currentVersion: string | null,
): Required<BrowserDatabaseChanges<UserCatalogEntry>> {
  const changes = buildNoChanges();
  changes.putEntries.push(syncExportedEntry(entry, currentVersion));
  return changes;
}

/** The `.zip` bytes of files, texts or bytes, by their path in the archive. */
export function zipFiles(
  files: ReadonlyMap<string, string | ArrayBuffer>,
): Uint8Array {
  const zippable: Zippable = {};
  for (const [path, content] of files) {
    zippable[path] =
      typeof content === "string" ? strToU8(content) : new Uint8Array(content);
  }
  return zipSync(zippable);
}

/** The path of a stored address inside its root, decoded: `tiles/covers/a.jpg`. */
function readRootPath(address: string): string {
  const segments = new URL(address).pathname.split("/").slice(2);
  const rootPath = decodeURIComponent(segments.join("/"));
  return rootPath;
}

/** Whether a stored address is under `root`. */
export function isUnderRoot(address: string, root: string | null): boolean {
  if (root === null) {
    return false;
  }
  const isUnder = address.startsWith(`${buildBrowserFileAddress(root, "")}/`);
  return isUnder;
}

/** Adds a tile's stored media under its root to the files, at their paths in the root. */
function addRootMedia(
  files: Map<string, string | ArrayBuffer>,
  archived: ArchivedEntry,
): void {
  for (const media of archived.media) {
    if (isUnderRoot(media.address, archived.entry.root)) {
      files.set(readRootPath(media.address), media.bytes);
    }
  }
}

/**
 * The `.zip` of the stored entries of `folder`, each at its path with its
 * stored text, and the stored media their tiles refer to at their paths in
 * the folder, so unzipping it over the folder replaces the files in place,
 * and the changes that sync each entry with its current version.
 */
export function buildFolderArchive(
  archived: readonly ArchivedEntry[],
  folder: string,
): FolderArchive {
  const files = new Map<string, string | ArrayBuffer>();
  const changes = buildNoChanges();
  for (const archivedEntry of archived) {
    const { entry, text, currentVersion } = archivedEntry;
    const isOfFolder =
      entry.place === "browser" && entry.provenance.folder === folder;
    if (!isOfFolder || entry.provenance.path === null) {
      continue;
    }
    files.set(entry.provenance.path, text);
    addRootMedia(files, archivedEntry);
    changes.putEntries.push(syncExportedEntry(entry, currentVersion));
  }
  const folderArchive: FolderArchive = { bytes: zipFiles(files), changes };
  return folderArchive;
}
