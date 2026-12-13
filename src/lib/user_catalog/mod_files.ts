import { readModAssetType } from "../files/index.ts";
import type { ModFile } from "../mod/index.ts";
import { buildLocalAddress } from "./reference_walk.ts";

/** Root of the virtual URLs of picked files, as the files module gives them. */
const LOCAL_FILES_ROOT = "file:///";

/** The picked files that belong to mods, and which ones are mod files. */
export interface ModFolders {
  /** Each mod file's path, with the other picked paths in its folder and below. */
  mods: Map<string, string[]>;
  /** Every picked path that belongs to a mod, its mod file included. */
  owned: Set<string>;
}

/** The field of a mod file that refers to another file. */
export type ModReferenceField =
  "entrypoint" | "test_path" | "type_path" | "libraries" | "default_mosaic";

/** A file a mod file refers to: its field, and its address resolved against the mod file. */
export interface ModReference {
  field: ModReferenceField;
  address: string;
}

/** Which picked files a loaded mod file brings. */
export interface ModFileList {
  /**
   * The picked paths importing the mod stores with it, each once: the files
   * its mod file refers to, in the file's order, then its assets, in the
   * order picked. Its mod file is not among them; its default mosaic is.
   */
  brought: string[];
  /**
   * The picked path of its default mosaic, also in `brought`, or `null`. The
   * mosaic is the mod's, as an instance mod's is, but the collection and
   * tiles it names are entries of their own.
   */
  defaultMosaic: string | null;
  /** The relative references that name no picked file, in the file's order. */
  unpicked: ModReference[];
}

/** The folder a mod file's path is in, with its trailing slash, or `""` at the top. */
function readModFolder(modPath: string): string {
  const slashIndex = modPath.lastIndexOf("/");
  const folder = modPath.slice(0, slashIndex + 1);
  return folder;
}

function compareFolderDepth(first: string, second: string): number {
  return readModFolder(first).length - readModFolder(second).length;
}

function isInFolder(path: string, folder: string): boolean {
  return path.startsWith(folder);
}

/** The picked paths in a mod's folder and below that no outer mod claimed, its own path and the exempt ones left out. */
function claimModFiles(
  modPath: string,
  paths: readonly string[],
  owned: ReadonlySet<string>,
  exempt: ReadonlySet<string>,
): string[] {
  const folder = readModFolder(modPath);
  const claimed: string[] = [];
  for (const path of paths) {
    const isClaimable =
      path !== modPath &&
      !owned.has(path) &&
      !exempt.has(path) &&
      isInFolder(path, folder);
    if (isClaimable) {
      claimed.push(path);
    }
  }
  return claimed;
}

/**
 * Gives each mod file the picked files in its folder and below, except the
 * `exempt` ones: the default mosaics, which are entries of their own. A mod
 * file inside another mod's folder belongs to the outer mod, as any other
 * file.
 */
export function assignModFolders(
  paths: readonly string[],
  modPaths: readonly string[],
  exempt: ReadonlySet<string> = new Set(),
): ModFolders {
  const modFolders: ModFolders = { mods: new Map(), owned: new Set() };
  const outerFirst = [...modPaths].sort(compareFolderDepth);
  for (const modPath of outerFirst) {
    if (modFolders.owned.has(modPath)) {
      continue;
    }
    const claimed = claimModFiles(modPath, paths, modFolders.owned, exempt);
    modFolders.mods.set(modPath, claimed);
    modFolders.owned.add(modPath);
    for (const path of claimed) {
      modFolders.owned.add(path);
    }
  }
  return modFolders;
}

/**
 * The files a loaded mod file refers to, in its order: its entrypoint, its
 * test file, its tile type file, the files of its libraries without `npm`,
 * and its default mosaic.
 */
export function listModReferences(modFile: ModFile): ModReference[] {
  const references: ModReference[] = [
    { field: "entrypoint", address: modFile.entrypoint },
  ];
  if (modFile.testSource !== null) {
    references.push({ field: "test_path", address: modFile.testSource });
  }
  if (modFile.typeSource !== null) {
    references.push({ field: "type_path", address: modFile.typeSource });
  }
  for (const library of modFile.libraries) {
    if (library.package !== null) {
      continue;
    }
    for (const file of library.files) {
      references.push({ field: "libraries", address: file.source });
    }
  }
  if (modFile.defaultMosaic !== null) {
    references.push({
      field: "default_mosaic",
      address: modFile.defaultMosaic,
    });
  }
  return references;
}

/** The picked paths by their `file:///` address. */
function indexPickedPaths(paths: readonly string[]): Map<string, string> {
  const byAddress = new Map<string, string>();
  for (const path of paths) {
    byAddress.set(buildLocalAddress(path), path);
  }
  return byAddress;
}

/** Whether a resolved reference is relative to the mod file: a `file:///` address of a picked folder. */
function isRelativeReference(address: string): boolean {
  return address.startsWith(LOCAL_FILES_ROOT);
}

/** Adds a reference's picked path to the list, or the reference to `unpicked`. */
function addReferencedFile(
  list: ModFileList,
  reference: ModReference,
  byAddress: ReadonlyMap<string, string>,
): void {
  const path = byAddress.get(reference.address);
  if (path === undefined) {
    list.unpicked.push(reference);
    return;
  }
  if (reference.field === "default_mosaic") {
    list.defaultMosaic = path;
  }
  if (!list.brought.includes(path)) {
    list.brought.push(path);
  }
}

/**
 * Which picked files a mod file loaded at the `file:///` address of its
 * picked path brings (see "A mod brings its files"): each relative file it
 * refers to that was picked, wherever it is, and the assets among the
 * picked files of its folder (`folderPaths`): images, media, fonts and
 * stylesheets (`readModAssetType`). Its default mosaic is brought too, and
 * also named apart, since the collection it names is an entry of its own.
 * A reference to an absolute address is not followed.
 */
export function listModFiles(
  modFile: ModFile,
  folderPaths: readonly string[],
  pickedPaths: readonly string[],
): ModFileList {
  const list: ModFileList = { brought: [], defaultMosaic: null, unpicked: [] };
  const byAddress = indexPickedPaths(pickedPaths);
  for (const reference of listModReferences(modFile)) {
    if (isRelativeReference(reference.address)) {
      addReferencedFile(list, reference, byAddress);
    }
  }
  for (const path of folderPaths) {
    const isAsset = readModAssetType(path) !== null;
    if (isAsset && !list.brought.includes(path)) {
      list.brought.push(path);
    }
  }
  return list;
}
