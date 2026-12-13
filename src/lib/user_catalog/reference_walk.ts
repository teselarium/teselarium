/** Root of the virtual URLs of picked files, as the files module gives them. */
const LOCAL_FILES_ROOT = "file:///";

/** A picked file's kind, as the walk follows it. */
export type WalkedKind = "mosaic" | "collection" | "tile";

/**
 * A picked file the walk follows: its path in the picked folder, its kind,
 * and the resolved addresses it references: a mosaic's collection, or a
 * collection's tiles. Addresses that are not picked files are not followed.
 */
export interface WalkedFile {
  path: string;
  kind: WalkedKind;
  references: string[];
}

/** Which picked files a mosaic or a collection brings. */
export interface ReferenceWalk {
  /** The picked tiles each picked collection lists, by the collection's path, in its order. */
  collectionTiles: Map<string, string[]>;
  /** The picked tiles that no picked collection lists, in the order picked. */
  looseTiles: string[];
  /**
   * For each walked path, the first path of the files it must share a root
   * with: a file, what it references, and what references it.
   */
  rootGroups: Map<string, string>;
}

/** The picked files that belong to mods, and which ones are mod files. */
export interface ModFiles {
  /** Each mod file's path, with the other picked paths in its folder and below. */
  mods: Map<string, string[]>;
  /** Every picked path that belongs to a mod, its mod file included. */
  owned: Set<string>;
}

/** The `file:///` address the files module gives a picked path. */
export function buildLocalAddress(path: string): string {
  const localAddress = new URL(path, LOCAL_FILES_ROOT).href;
  return localAddress;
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

/** The picked paths in a mod's folder and below that no outer mod claimed, its own path left out. */
function claimModFiles(
  modPath: string,
  paths: readonly string[],
  owned: Set<string>,
): string[] {
  const folder = readModFolder(modPath);
  const modFiles: string[] = [];
  for (const path of paths) {
    if (path !== modPath && !owned.has(path) && isInFolder(path, folder)) {
      modFiles.push(path);
    }
  }
  return modFiles;
}

/**
 * Gives each mod file the picked files in its folder and below. A mod file
 * inside another mod's folder belongs to the outer mod, as any other file.
 */
export function assignModFiles(
  paths: readonly string[],
  modPaths: readonly string[],
): ModFiles {
  const modFiles: ModFiles = { mods: new Map(), owned: new Set() };
  const outerFirst = [...modPaths].sort(compareFolderDepth);
  for (const modPath of outerFirst) {
    if (modFiles.owned.has(modPath)) {
      continue;
    }
    const claimed = claimModFiles(modPath, paths, modFiles.owned);
    modFiles.mods.set(modPath, claimed);
    modFiles.owned.add(modPath);
    for (const path of claimed) {
      modFiles.owned.add(path);
    }
  }
  return modFiles;
}

/** The walked paths by their `file:///` address. */
function indexWalkedFiles(
  files: readonly WalkedFile[],
): Map<string, WalkedFile> {
  const byAddress = new Map<string, WalkedFile>();
  for (const file of files) {
    byAddress.set(buildLocalAddress(file.path), file);
  }
  return byAddress;
}

/** The picked files of `kind` that a file references, in its order, each once. */
function listReferencedPaths(
  file: WalkedFile,
  kind: WalkedKind,
  byAddress: ReadonlyMap<string, WalkedFile>,
): string[] {
  const paths: string[] = [];
  for (const reference of file.references) {
    const referenced = byAddress.get(reference);
    if (referenced?.kind === kind && !paths.includes(referenced.path)) {
      paths.push(referenced.path);
    }
  }
  return paths;
}

/** The first path of `path`'s group, following each link to the group's first path. */
function findGroupStart(groups: Map<string, string>, path: string): string {
  let start = path;
  let next = groups.get(start) ?? start;
  while (next !== start) {
    start = next;
    next = groups.get(start) ?? start;
  }
  return start;
}

/** Puts two paths in one group, whose start is the earlier picked one. */
function joinGroups(
  groups: Map<string, string>,
  order: ReadonlyMap<string, number>,
  first: string,
  second: string,
): void {
  const firstStart = findGroupStart(groups, first);
  const secondStart = findGroupStart(groups, second);
  if (firstStart === secondStart) {
    return;
  }
  const isFirstEarlier =
    (order.get(firstStart) ?? 0) < (order.get(secondStart) ?? 0);
  if (isFirstEarlier) {
    groups.set(secondStart, firstStart);
  } else {
    groups.set(firstStart, secondStart);
  }
}

function listGroupStarts(
  files: readonly WalkedFile[],
  groups: Map<string, string>,
): Map<string, string> {
  const rootGroups = new Map<string, string>();
  for (const file of files) {
    rootGroups.set(file.path, findGroupStart(groups, file.path));
  }
  return rootGroups;
}

/**
 * Walks the references between picked files: a collection brings the picked
 * tiles it lists, and a mosaic its picked collection. A tile listed by
 * several collections is brought by each, and a picked tile that no
 * collection lists is loose. A file shares its root with what it references,
 * so relative references keep resolving once stored. References to files
 * that were not picked, such as a tile's absolute `url`, are not followed.
 */
export function walkReferences(files: readonly WalkedFile[]): ReferenceWalk {
  const byAddress = indexWalkedFiles(files);
  const order = new Map<string, number>();
  for (const [index, file] of files.entries()) {
    order.set(file.path, index);
  }
  const groups = new Map<string, string>();
  const collectionTiles = new Map<string, string[]>();
  const listedTiles = new Set<string>();
  for (const file of files) {
    if (file.kind === "tile") {
      continue;
    }
    const brought = listReferencedPaths(
      file,
      file.kind === "collection" ? "tile" : "collection",
      byAddress,
    );
    for (const path of brought) {
      joinGroups(groups, order, file.path, path);
    }
    if (file.kind === "collection") {
      collectionTiles.set(file.path, brought);
      for (const path of brought) {
        listedTiles.add(path);
      }
    }
  }
  const looseTiles: string[] = [];
  for (const file of files) {
    if (file.kind === "tile" && !listedTiles.has(file.path)) {
      looseTiles.push(file.path);
    }
  }
  const walk: ReferenceWalk = {
    collectionTiles,
    looseTiles,
    rootGroups: listGroupStarts(files, groups),
  };
  return walk;
}
