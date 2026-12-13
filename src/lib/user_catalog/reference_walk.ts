/** Root of the virtual URLs of picked files, as the files module gives them. */
const LOCAL_FILES_ROOT = "file:///";

/** A picked file's kind, as the walk follows it. */
export type WalkedKind = "mod" | "mosaic" | "collection" | "tile";

/**
 * A picked file the walk follows: its path in the picked folder, its kind,
 * and the resolved addresses it references: a mosaic's mod and collection,
 * a collection's tiles, or a mod's default mosaic and what that mosaic
 * references. Addresses that are not
 * picked files are not followed.
 */
export interface WalkedFile {
  path: string;
  kind: WalkedKind;
  references: string[];
}

/**
 * The kinds of picked files each kind shares a root with when it references
 * them: a mosaic its mod and its collection, a collection its tiles, and a
 * mod its default mosaic's collection, since the mosaic is stored with the
 * mod (see `listModFiles` for the files a mod brings, which are stored at
 * its root).
 */
const JOINED_KINDS: Record<WalkedKind, readonly WalkedKind[]> = {
  mod: ["mosaic", "collection"],
  mosaic: ["mod", "collection"],
  collection: ["tile"],
  tile: [],
};

/** Which picked files a mosaic, a collection or a mod brings. */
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

/** The `file:///` address the files module gives a picked path. */
export function buildLocalAddress(path: string): string {
  const localAddress = new URL(path, LOCAL_FILES_ROOT).href;
  return localAddress;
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

/** The picked files of `kinds` that a file references, in its order, each once. */
function listReferencedPaths(
  file: WalkedFile,
  kinds: readonly WalkedKind[],
  byAddress: ReadonlyMap<string, WalkedFile>,
): string[] {
  const paths: string[] = [];
  for (const reference of file.references) {
    const referenced = byAddress.get(reference);
    const isOfKind =
      referenced !== undefined && kinds.includes(referenced.kind);
    if (isOfKind && !paths.includes(referenced.path)) {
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
 * tiles it lists, a mosaic its picked collection and mod, and a mod its
 * picked default mosaic. A tile listed by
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
      JOINED_KINDS[file.kind],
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
