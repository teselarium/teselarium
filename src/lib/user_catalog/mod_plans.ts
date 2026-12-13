import { MAX_STORED_MEDIA_BYTES, readModAssetType } from "../files/index.ts";
import type { BrowserFileReader } from "../files/index.ts";
import type { StoredFile } from "../core/storage/index.ts";
import {
  buildRelativeAddress,
  describeRelativeAddress,
} from "./media_references.ts";
import type { ModFileList, ModReferenceField } from "./mod_files.ts";
import { buildLocalAddress } from "./reference_walk.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/** A picked file that importing its mod stores at the mod's root, as text or as bytes. */
export interface PlannedModFile {
  /** Its picked path. */
  path: string;
  file: StoredFile;
}

/** What the review plans for the files a picked mod file brings. */
export interface ModFilesPlan {
  /** The picked files importing the mod stores, in the order `listModFiles` brings them. */
  files: PlannedModFile[];
  /**
   * The files the mod's entry already holds that stay as they are: those of
   * an update from the mod file alone. Empty when the picked folder replaces
   * them.
   */
  kept: string[];
  /** One warning per referenced file that is neither picked nor stored. */
  warnings: string[];
  /** One warning per picked file that is too large to store. */
  mediaWarnings: string[];
  /** How many picked files the mod brings, stored or too large. */
  count: number;
}

/** Where a mod's picked files go: its picked path, the address it is stored at, and its entry. */
export interface ModTarget {
  path: string;
  address: string;
  entry: UserCatalogEntry | null;
  /**
   * Whether the stored files of its entry that are not picked stay, as in an
   * update from the mod file alone, rather than being replaced by the
   * picked folder's.
   */
  keepsStoredFiles: boolean;
}

/** What a reference that is not in this browser breaks, by its field. */
const MISSING_FILE_CONSEQUENCES: Record<ModReferenceField, string> = {
  entrypoint: "so the mod will not run until it is",
  libraries: "so the mod will not run until it is",
  test_path: "so its tests will not run until it is",
  type_path: "so its tile type will not load until it is",
  default_mosaic: "so its default mosaic will not open until it is",
};

function describeMissingFile(
  written: string,
  field: ModReferenceField,
): string {
  const warning = `"${written}" is not in this browser, ${MISSING_FILE_CONSEQUENCES[field]}`;
  return warning;
}

function describeLargeFile(written: string): string {
  const warning = `"${written}" is larger than 25 MB, so it will not be stored`;
  return warning;
}

/** Where a mod's file goes once stored, and how the mod file writes its path. */
interface PlacedModFile {
  address: string;
  written: string;
}

/**
 * The address a file the mod refers to by `localAddress` gets once the mod
 * file is stored at `target.address`: the same path relative to it.
 */
function placeModFile(localAddress: string, target: ModTarget): PlacedModFile {
  const modLocalAddress = buildLocalAddress(target.path);
  const placed: PlacedModFile = {
    address: new URL(
      buildRelativeAddress(localAddress, modLocalAddress),
      target.address,
    ).href,
    written: describeRelativeAddress(localAddress, modLocalAddress),
  };
  return placed;
}

/** Whether the store holds a file, text or media, at `address`. */
async function isStoredFile(
  storedFiles: BrowserFileReader,
  address: string,
): Promise<boolean> {
  try {
    return (await storedFiles.readText(address)) !== null;
  } catch {
    // Only a media file has no text.
    return true;
  }
}

/**
 * Whether a mod's file is stored as bytes: an image, media file or font.
 * Its code, its data and its stylesheets are texts, which the files module
 * reads as the mod's code and libraries.
 */
function isStoredAsBytes(path: string): boolean {
  const type = readModAssetType(path);
  return type !== null && !type.startsWith("text/");
}

async function readStoredFile(
  address: string,
  path: string,
  content: Blob,
): Promise<StoredFile> {
  if (isStoredAsBytes(path)) {
    const mediaFile: StoredFile = {
      address,
      bytes: await content.arrayBuffer(),
      type: readModAssetType(path) ?? "application/octet-stream",
    };
    return mediaFile;
  }
  const textFile: StoredFile = { address, text: await content.text() };
  return textFile;
}

/** The stored files of the target's entry that are not planned, when they stay. */
function listKeptFiles(
  target: ModTarget,
  files: readonly PlannedModFile[],
): string[] {
  const kept: string[] = [];
  if (!target.keepsStoredFiles || target.entry === null) {
    return kept;
  }
  const planned = new Set(listPlannedAddresses(files));
  for (const address of target.entry.files ?? []) {
    if (!planned.has(address)) {
      kept.push(address);
    }
  }
  return kept;
}

/**
 * The plan of the files a picked mod file brings (`listModFiles`), stored
 * at the same paths relative to the mod file once it is at
 * `target.address`: each brought file's text or bytes, unless it is larger
 * than 25 MB, and one warning per relative reference that is neither
 * picked nor stored.
 */
export async function planModFiles(
  list: ModFileList,
  target: ModTarget,
  picked: ReadonlyMap<string, Blob>,
  storedFiles: BrowserFileReader,
): Promise<ModFilesPlan> {
  const plan: ModFilesPlan = {
    files: [],
    kept: [],
    warnings: [],
    mediaWarnings: [],
    count: list.brought.length,
  };
  for (const path of list.brought) {
    const content = picked.get(path);
    const placed = placeModFile(buildLocalAddress(path), target);
    if (content === undefined) {
      continue;
    }
    if (content.size > MAX_STORED_MEDIA_BYTES) {
      plan.mediaWarnings.push(describeLargeFile(placed.written));
      continue;
    }
    plan.files.push({
      path,
      file: await readStoredFile(placed.address, path, content),
    });
  }
  for (const reference of list.unpicked) {
    const placed = placeModFile(reference.address, target);
    if (!(await isStoredFile(storedFiles, placed.address))) {
      plan.warnings.push(describeMissingFile(placed.written, reference.field));
    }
  }
  plan.kept = listKeptFiles(target, plan.files);
  return plan;
}

/** The stored addresses of planned files, in their order. */
export function listPlannedAddresses(
  files: readonly PlannedModFile[],
): string[] {
  const addresses: string[] = [];
  for (const planned of files) {
    addresses.push(planned.file.address);
  }
  return addresses;
}

function haveSameBytes(first: ArrayBuffer, second: ArrayBuffer): boolean {
  if (first.byteLength !== second.byteLength) {
    return false;
  }
  const firstBytes = new Uint8Array(first);
  const secondBytes = new Uint8Array(second);
  for (let index = 0; index < firstBytes.length; index += 1) {
    if (firstBytes[index] !== secondBytes[index]) {
      return false;
    }
  }
  return true;
}

/** Whether the store holds exactly a planned file's content at its address. */
async function isStoredAsPlanned(
  file: StoredFile,
  storedFiles: BrowserFileReader,
): Promise<boolean> {
  if ("bytes" in file) {
    const stored = await storedFiles.readBlob(file.address);
    return (
      stored !== null &&
      stored.type === file.type &&
      haveSameBytes(stored.bytes, file.bytes)
    );
  }
  try {
    return (await storedFiles.readText(file.address)) === file.text;
  } catch {
    // A media file stored where a text now goes.
    return false;
  }
}

/**
 * Whether storing the plan would change the files of the mod's entry: a
 * file added, removed, or with other content. A mod's file keeps no
 * versions, so only its stored content tells.
 */
export async function hasModFileChanges(
  plan: ModFilesPlan,
  entry: UserCatalogEntry,
  storedFiles: BrowserFileReader,
): Promise<boolean> {
  const planned = new Set([...listPlannedAddresses(plan.files), ...plan.kept]);
  const stored = new Set(entry.files ?? []);
  if (planned.size !== stored.size) {
    return true;
  }
  for (const address of planned) {
    if (!stored.has(address)) {
      return true;
    }
  }
  for (const planned of plan.files) {
    if (!(await isStoredAsPlanned(planned.file, storedFiles))) {
      return true;
    }
  }
  return false;
}

/** No files: the plan of a row that is not a mod, or of a mod that did not load. */
export function buildEmptyModPlan(): ModFilesPlan {
  const plan: ModFilesPlan = {
    files: [],
    kept: [],
    warnings: [],
    mediaWarnings: [],
    count: 0,
  };
  return plan;
}
