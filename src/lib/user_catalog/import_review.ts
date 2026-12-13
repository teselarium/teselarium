import {
  buildBrowserFileAddress,
  indexLocalFiles,
  isBrowserFileAddress,
  isYamlMapping,
  parseYaml,
  resolveLocation,
} from "../files/index.ts";
import type {
  BrowserFileReader,
  LocalFiles,
  PickedFile,
  YamlMapping,
} from "../files/index.ts";
import type {
  BrowserDatabaseChanges,
  StoredVersion,
  StoredVersionKey,
  StoredVersionKind,
} from "../core/storage/index.ts";
import { resolveModReference } from "../mod/index.ts";
import type { ModFile } from "../mod/index.ts";
import type { LoadedMosaic } from "../mosaic/index.ts";
import { resolveCollectionReference } from "../tile/index.ts";
import type { Tile, TileCollectionIndex } from "../tile/index.ts";
import { isImportableFileName, readFileKind } from "./file_kinds.ts";
import {
  buildEmptyPlan,
  listPickedMedia,
  planTileMedia,
} from "./media_plans.ts";
import type { PlannedMedia, TileMediaPlan } from "./media_plans.ts";
import {
  listUnreferencedMedia,
  readStoredMediaReferences,
} from "./media_references.ts";
import { assignModFolders, listModFiles } from "./mod_files.ts";
import type { ModFileList, ModFolders } from "./mod_files.ts";
import {
  buildEmptyModPlan,
  hasModFileChanges,
  listPlannedAddresses,
  planModFiles,
} from "./mod_plans.ts";
import type { ModFilesPlan, PlannedModFile } from "./mod_plans.ts";
import { buildLocalAddress, walkReferences } from "./reference_walk.ts";
import type { ReferenceWalk, WalkedFile } from "./reference_walk.ts";
import { findStoredEntry } from "./user_catalog_entries.ts";
import type {
  UserCatalogEntry,
  UserCatalogKind,
} from "./user_catalog_entries.ts";
import { buildVersion, pruneVersions, readSyncedText } from "./versions.ts";

/** The largest file the review reads, in bytes: 1 MB. */
export const MAX_MOSAIC_BYTES = 1024 * 1024;

const LOCAL_FILES_ROOT = "file:///";

/** What a row of the review is: the kind of the entry it imports, updates or removes. */
export type ImportRowKind = UserCatalogKind;

/**
 * The status of a row of the review: a picked file that is `new`, or
 * against its entry `changed` (only the file changed since the text it was
 * last synced with, or, for a mod, one of its files changed),
 * `unchanged`, `changed-here` (only the stored text changed) or a
 * `conflict` (both changed, differently); a picked file its kind's loader
 * refused, `invalid` (not a mosaic), `not-collection`, `not-tile` or
 * `not-mod`; or an entry of the picked folder that is `missing` from it.
 */
export type ImportStatus =
  | "new"
  | "changed"
  | "unchanged"
  | "changed-here"
  | "conflict"
  | "invalid"
  | "not-collection"
  | "not-tile"
  | "not-mod"
  | "missing";

/**
 * What to do with a conflict: keep the stored text, replace it with the
 * file's, or keep it and import the file as a new single-file entry.
 */
export type ConflictChoice = "keep-mine" | "take-file" | "keep-both";

/** What a collection row says of its tiles. */
export interface CollectionTileSummary {
  /** How many tiles the collection lists, picked or not. */
  listed: number;
  /** How many of its relative tiles are neither picked nor stored. */
  missing: number;
  /** How many of its picked tiles have each status. */
  statuses: Partial<Record<ImportStatus, number>>;
  /** How many picked media files its picked tiles refer to and would store. */
  media: number;
}

/** A row of the review. */
export interface ImportReviewRow {
  kind: ImportRowKind;
  /** The file's path inside the picked folder, its file name, or the entry's path. */
  path: string;
  status: ImportStatus;
  /** The mosaic's, collection's or tile's title, or `null` when it has none or failed to load. */
  title: string | null;
  /** Why its kind's loader refused the file, or `null`. */
  error: string | null;
  /** The relative references that will not open, one message each. */
  warnings: string[];
  /**
   * The media that will not show, one message each: a tile's own, or, for a
   * collection, those of its picked tiles.
   */
  mediaWarnings: string[];
  /** For a tile, the picked media files writing it stores, otherwise empty. */
  media: PlannedMedia[];
  /** For a tile, every stored media address its picked text refers to, otherwise empty. */
  mediaReferences: string[];
  /** The stored file's address: the entry's, or the one a new file gets. It keys the row's checkbox and choice. */
  address: string;
  root: string;
  /** The picked text, or `null` for a file that was not read and for a missing entry. */
  text: string | null;
  /** The entry the row updates or removes, or `null` for a new file. */
  entry: UserCatalogEntry | null;
  /** The entry's versions, newest first, which a write prunes. Empty without an entry. */
  versions: StoredVersionKey[];
  /** For a conflict, the root of the entry "Keep both" imports the file as, otherwise `null`. */
  keepBothRoot: string | null;
  /** Whether applying an update replaces changes made here since export, which stay in the history. */
  replacesLocalChanges: boolean;
  /**
   * For a collection, the rows of the picked tiles it lists, in its order.
   * A tile two collections list is the same row in both. Otherwise empty.
   */
  tiles: ImportReviewRow[];
  /** For a collection that loaded, what it says of its tiles, otherwise `null`. */
  tileSummary: CollectionTileSummary | null;
  /** For a mod, how many picked files it brings (see "A mod brings its files"), otherwise 0. */
  modFileCount: number;
  /** For a mod, the picked files writing it stores at its root, otherwise empty. */
  modFiles: PlannedModFile[];
  /** For a mod's update from its file alone, the stored files it keeps, otherwise empty. */
  keptModFiles: string[];
}

/** What an import or an update would change, before the user applies it. */
export interface ImportReview {
  /** The picked folder's name, or `null` for single files. */
  folder: string | null;
  rows: ImportReviewRow[];
  /**
   * How many picked files are not `.yaml`, `.yml` or `.md`, nor in a mod's
   * folder, nor brought by a mod, nor media a tile refers to, and were not
   * read.
   */
  ignoredCount: number;
  /**
   * The stored media each stored tile refers to now, by tile address, so
   * applying the review removes the media no tile refers to anymore.
   */
  storedMediaReferences: Map<string, string[]>;
}

/** Reads the versions of stored files, newest first. */
export interface StoredVersionReader {
  readVersions(address: string): Promise<StoredVersion[]>;
}

/** Loads a picked file through its `file:///` address with a real loader. */
type PickedFileLoader<Loaded> = (
  address: string,
  localFiles: LocalFiles,
) => Promise<Loaded>;

/** What a review reads besides the picked files. */
export interface ReviewSources {
  /** The current entries of the user catalog. */
  entries: readonly UserCatalogEntry[];
  /** The stored texts, to tell changed files from unchanged ones. */
  storedFiles: BrowserFileReader;
  /** The stored versions, to tell what changed since the text an entry was last synced with. */
  storedVersions: StoredVersionReader;
  /** The real mosaic loader. */
  readMosaic: PickedFileLoader<LoadedMosaic>;
  /** The real collection index reader, which loads no tile. */
  readCollection: PickedFileLoader<TileCollectionIndex>;
  /** The real tile loader. */
  readTile: PickedFileLoader<Tile>;
  /** The real mod file loader, which fetches none of the files it names. */
  readMod: PickedFileLoader<ModFile>;
  /** Makes a new root. Defaults to `crypto.randomUUID()`. */
  createRoot?: () => string;
}

/** Where a picked file goes: its root, and the entry it updates or `null`. */
interface RowTarget {
  root: string;
  entry: UserCatalogEntry | null;
}

/** A picked file of the review: its path, its kind and its content. */
interface PlannedFile {
  path: string;
  kind: ImportRowKind;
  content: Blob;
}

/** A picked file read and loaded by its kind's loader, before it is compared with its entry. */
interface ReadPickedFile {
  title: string | null;
  error: string | null;
  text: string | null;
  /** The resolved addresses it references: a mosaic's mod and collection, a collection's tiles, or a mod's default mosaic. */
  references: string[];
  mosaic: LoadedMosaic | null;
  /** The loaded tile, whose media the review plans, or `null`. */
  tile: Tile | null;
  /** The loaded mod file, whose files the review plans, or `null`. */
  mod: ModFile | null;
}

/** What a loader gives the review: a title and the references it resolved. */
interface LoadedFile {
  title: string | null;
  references: string[];
  mosaic: LoadedMosaic | null;
  tile: Tile | null;
  mod: ModFile | null;
}

const TOO_LARGE_ERROR = "larger than 1 MB";

function createRandomRoot(): string {
  return crypto.randomUUID();
}

function trimLeadingSlashes(path: string): string {
  let trimmedPath = path;
  while (trimmedPath.startsWith("/")) {
    trimmedPath = trimmedPath.slice(1);
  }
  return trimmedPath;
}

function describeReadError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

async function loadMosaicFile(
  address: string,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<LoadedFile> {
  const mosaic = await sources.readMosaic(address, localFiles);
  const references: string[] = [];
  if (mosaic.mod !== null) {
    references.push(mosaic.mod);
  }
  if (mosaic.collection !== null) {
    references.push(mosaic.collection);
  }
  const loaded: LoadedFile = {
    title: mosaic.title,
    references,
    mosaic,
    tile: null,
    mod: null,
  };
  return loaded;
}

async function loadCollectionFile(
  address: string,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<LoadedFile> {
  const collectionIndex = await sources.readCollection(address, localFiles);
  const loaded: LoadedFile = {
    title: collectionIndex.title,
    references: [...collectionIndex.tiles],
    mosaic: null,
    tile: null,
    mod: null,
  };
  return loaded;
}

async function loadTileFile(
  address: string,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<LoadedFile> {
  const tile = await sources.readTile(address, localFiles);
  const title = tile.metadata.title;
  const loaded: LoadedFile = {
    title: typeof title === "string" && title !== "" ? title : null,
    references: [],
    mosaic: null,
    tile,
    mod: null,
  };
  return loaded;
}

async function loadModFileOfKind(
  address: string,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<LoadedFile> {
  const modFile = await sources.readMod(address, localFiles);
  const references: string[] = [];
  if (modFile.defaultMosaic !== null) {
    references.push(modFile.defaultMosaic);
  }
  const loaded: LoadedFile = {
    title: modFile.title,
    references,
    mosaic: null,
    tile: null,
    mod: modFile,
  };
  return loaded;
}

/** Loads a picked file with its kind's loader. */
function loadFileOfKind(
  kind: ImportRowKind,
  address: string,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<LoadedFile> {
  if (kind === "collection") {
    return loadCollectionFile(address, localFiles, sources);
  }
  if (kind === "tile") {
    return loadTileFile(address, localFiles, sources);
  }
  if (kind === "mod") {
    return loadModFileOfKind(address, localFiles, sources);
  }
  return loadMosaicFile(address, localFiles, sources);
}

async function readPickedFile(
  file: PlannedFile,
  localFiles: LocalFiles,
  sources: ReviewSources,
): Promise<ReadPickedFile> {
  if (file.content.size > MAX_MOSAIC_BYTES) {
    const tooLarge: ReadPickedFile = {
      title: null,
      error: TOO_LARGE_ERROR,
      text: null,
      references: [],
      mosaic: null,
      tile: null,
      mod: null,
    };
    return tooLarge;
  }
  const text = await file.content.text();
  try {
    const loaded = await loadFileOfKind(
      file.kind,
      buildLocalAddress(file.path),
      localFiles,
      sources,
    );
    const read: ReadPickedFile = { ...loaded, error: null, text };
    return read;
  } catch (error) {
    const invalid: ReadPickedFile = {
      title: null,
      error: describeReadError(error),
      text,
      references: [],
      mosaic: null,
      tile: null,
      mod: null,
    };
    return invalid;
  }
}

/** The mapping under `key` of a text the loader already accepted. */
function readKindMapping(
  text: string,
  localAddress: string,
  key: "mosaic" | "collection",
): YamlMapping {
  const parsedYaml = parseYaml({ source: localAddress, content: text });
  const mapping = parsedYaml.content[key];
  if (!isYamlMapping(mapping)) {
    const emptyMapping: YamlMapping = {};
    return emptyMapping;
  }
  return mapping;
}

/** What a reference that will not open breaks, by the kind of the file that holds it. */
const MISSING_REFERENCE_CONSEQUENCES: Record<"mosaic" | "collection", string> =
  {
    mosaic: "so the mosaic will not open until it is",
    collection: "so the collection will report it missing until it is",
  };

function describeMissingReference(
  reference: string,
  kind: "mosaic" | "collection",
): string {
  const warning = `"${reference}" is not in this browser, ${MISSING_REFERENCE_CONSEQUENCES[kind]}`;
  return warning;
}

/** The field a relative reference is written in: a mosaic's `mod` or `collection`, or a collection's tile `path`. */
type ReferenceField = "mod" | "collection" | "path";

function resolveFieldReference(
  fieldName: ReferenceField,
  reference: string,
  address: string,
): string {
  if (fieldName === "mod") {
    return resolveModReference(reference, { baseUrl: address });
  }
  if (fieldName === "collection") {
    return resolveCollectionReference(reference, address);
  }
  return resolveLocation(reference, address).href;
}

/**
 * Whether a relative reference will not open once stored: it resolves to a
 * browser address that is not stored, and the picked files do not hold it.
 */
function isMissingReference(
  fieldName: ReferenceField,
  reference: string,
  resolvedLocal: string,
  address: string,
  localFiles: LocalFiles,
  entries: readonly UserCatalogEntry[],
): boolean {
  if (
    !resolvedLocal.startsWith(LOCAL_FILES_ROOT) ||
    localFiles.has(resolvedLocal)
  ) {
    return false;
  }
  const resolvedStored = resolveFieldReference(fieldName, reference, address);
  if (!isBrowserFileAddress(resolvedStored)) {
    return false;
  }
  const isMissing = findStoredEntry(entries, resolvedStored) === null;
  return isMissing;
}

/** A relative reference as written, with its field and its `file:///` resolution. */
interface WrittenReference {
  fieldName: ReferenceField;
  reference: string;
  resolvedLocal: string;
}

function listMosaicReferences(
  picked: ReadPickedFile,
  localAddress: string,
): WrittenReference[] {
  const references: WrittenReference[] = [];
  if (picked.mosaic === null || picked.text === null) {
    return references;
  }
  const mapping = readKindMapping(picked.text, localAddress, "mosaic");
  const resolved: ["mod" | "collection", string | null][] = [
    ["mod", picked.mosaic.mod],
    ["collection", picked.mosaic.collection],
  ];
  for (const [fieldName, resolvedLocal] of resolved) {
    const reference = mapping[fieldName];
    if (resolvedLocal !== null && typeof reference === "string") {
      references.push({ fieldName, reference, resolvedLocal });
    }
  }
  return references;
}

/** A collection's tile `path`s as written, resolved against its `file:///` address. */
function listCollectionReferences(
  picked: ReadPickedFile,
  localAddress: string,
): WrittenReference[] {
  const references: WrittenReference[] = [];
  if (picked.error !== null || picked.text === null) {
    return references;
  }
  const mapping = readKindMapping(picked.text, localAddress, "collection");
  const tiles = Array.isArray(mapping.tiles) ? mapping.tiles : [];
  for (const tile of tiles) {
    const reference = isYamlMapping(tile) ? tile.path : undefined;
    if (
      typeof reference === "string" &&
      URL.canParse(reference, localAddress)
    ) {
      references.push({
        fieldName: "path",
        reference,
        resolvedLocal: new URL(reference, localAddress).href,
      });
    }
  }
  return references;
}

function listWrittenReferences(
  kind: ImportRowKind,
  picked: ReadPickedFile,
  path: string,
): WrittenReference[] {
  const localAddress = buildLocalAddress(path);
  if (kind === "mosaic") {
    return listMosaicReferences(picked, localAddress);
  }
  if (kind === "collection") {
    return listCollectionReferences(picked, localAddress);
  }
  const none: WrittenReference[] = [];
  return none;
}

function listReferenceWarnings(
  kind: ImportRowKind,
  picked: ReadPickedFile,
  path: string,
  address: string,
  localFiles: LocalFiles,
  entries: readonly UserCatalogEntry[],
): string[] {
  const warnings: string[] = [];
  if (kind !== "mosaic" && kind !== "collection") {
    return warnings;
  }
  for (const written of listWrittenReferences(kind, picked, path)) {
    const isMissing = isMissingReference(
      written.fieldName,
      written.reference,
      written.resolvedLocal,
      address,
      localFiles,
      entries,
    );
    const warning = describeMissingReference(written.reference, kind);
    if (isMissing && !warnings.includes(warning)) {
      warnings.push(warning);
    }
  }
  return warnings;
}

/**
 * The status of a picked file that matches a stored entry, from the file's
 * text, the stored text, and the text the entry was last imported, updated
 * from a file or exported with, `null` when there is none.
 */
export function classifyMatchingFile(
  fileText: string,
  storedText: string | null,
  syncedText: string | null,
): ImportStatus {
  if (fileText === storedText) {
    return "unchanged";
  }
  if (storedText === syncedText) {
    return "changed";
  }
  if (fileText === syncedText) {
    return "changed-here";
  }
  return "conflict";
}

/** What the review knows of a picked file's entry: its stored text and its versions, newest first. */
interface EntryHistory {
  storedText: string | null;
  versions: StoredVersion[];
}

async function readEntryHistory(
  entry: UserCatalogEntry | null,
  sources: ReviewSources,
): Promise<EntryHistory> {
  if (entry === null) {
    const noHistory: EntryHistory = { storedText: null, versions: [] };
    return noHistory;
  }
  const history: EntryHistory = {
    storedText: await sources.storedFiles.readText(entry.address),
    versions: await sources.storedVersions.readVersions(entry.address),
  };
  return history;
}

/** The status of a file its kind's loader refused. */
const REFUSED_STATUSES: Record<ImportRowKind, ImportStatus> = {
  mosaic: "invalid",
  collection: "not-collection",
  tile: "not-tile",
  mod: "not-mod",
};

function readPickedStatus(
  kind: ImportRowKind,
  picked: ReadPickedFile,
  entry: UserCatalogEntry | null,
  history: EntryHistory,
): ImportStatus {
  if (picked.error !== null || picked.text === null) {
    return REFUSED_STATUSES[kind];
  }
  if (entry === null) {
    return "new";
  }
  return classifyMatchingFile(
    picked.text,
    history.storedText,
    readSyncedText(history.versions, entry.syncedAt),
  );
}

function listVersionKeys(
  versions: readonly StoredVersion[],
): StoredVersionKey[] {
  const keys: StoredVersionKey[] = [];
  for (const version of versions) {
    keys.push({ address: version.address, savedAt: version.savedAt });
  }
  return keys;
}

/** The picked files a row's tile may refer to, and the paths of those a tile does, which are not ignored. */
interface PickedMediaFiles {
  files: PickedFile[];
  used: Set<string>;
}

/** The media plan of a row whose file loaded as a tile, otherwise none. */
async function planRowMedia(
  picked: ReadPickedFile,
  address: string,
  root: string,
  pickedMedia: PickedMediaFiles,
  sources: ReviewSources,
): Promise<TileMediaPlan> {
  if (picked.tile === null) {
    return buildEmptyPlan();
  }
  const plan = await planTileMedia(
    picked.tile,
    address,
    root,
    pickedMedia.files,
    sources.storedFiles,
  );
  for (const path of plan.pickedPaths) {
    pickedMedia.used.add(path);
  }
  return plan;
}

/** What the review knows of the picked mods. */
interface PickedMods {
  /** The files each picked mod brings, by its path. A mod not listed brings none of the picked files. */
  lists: ReadonlyMap<string, ModFileList>;
  /** Every picked file's content, by its trimmed path. */
  contents: ReadonlyMap<string, Blob>;
  /** Whether a mod's stored files that are not picked stay, as in an update from the mod file alone. */
  keepsStoredFiles: boolean;
}

/** What building a row reads besides its own file. */
interface RowInputs {
  localFiles: LocalFiles;
  sources: ReviewSources;
  pickedMedia: PickedMediaFiles;
  mods: PickedMods;
  /** The picked files already read, by path, so each is loaded once. */
  reads: Map<string, ReadPickedFile>;
}

/** Reads a picked file with its kind's loader once per review. */
async function readPickedFileOnce(
  file: PlannedFile,
  inputs: RowInputs,
): Promise<ReadPickedFile> {
  const read = inputs.reads.get(file.path);
  if (read !== undefined) {
    return read;
  }
  const picked = await readPickedFile(file, inputs.localFiles, inputs.sources);
  inputs.reads.set(file.path, picked);
  return picked;
}

/** The plan of the files a row brings when its file loaded as a mod, otherwise none. */
async function planRowModFiles(
  picked: ReadPickedFile,
  path: string,
  address: string,
  entry: UserCatalogEntry | null,
  inputs: RowInputs,
): Promise<ModFilesPlan> {
  if (picked.mod === null) {
    return buildEmptyModPlan();
  }
  const list =
    inputs.mods.lists.get(path) ?? listModFiles(picked.mod, [], [path]);
  return planModFiles(
    list,
    { path, address, entry, keepsStoredFiles: inputs.mods.keepsStoredFiles },
    inputs.mods.contents,
    inputs.sources.storedFiles,
  );
}

/** A mod whose file is unchanged is changed when one of the files it brings is. */
async function readModStatus(
  status: ImportStatus,
  plan: ModFilesPlan,
  entry: UserCatalogEntry | null,
  sources: ReviewSources,
): Promise<ImportStatus> {
  if (status !== "unchanged" || entry === null || entry.kind !== "mod") {
    return status;
  }
  const isChanged = await hasModFileChanges(plan, entry, sources.storedFiles);
  return isChanged ? "changed" : status;
}

async function buildPickedRow(
  file: PlannedFile,
  target: RowTarget,
  inputs: RowInputs,
): Promise<ImportReviewRow> {
  const { localFiles, sources } = inputs;
  const picked = await readPickedFileOnce(file, inputs);
  const address =
    target.entry?.address ?? buildBrowserFileAddress(target.root, file.path);
  const mediaPlan = await planRowMedia(
    picked,
    address,
    target.root,
    inputs.pickedMedia,
    sources,
  );
  const modPlan = await planRowModFiles(
    picked,
    file.path,
    address,
    target.entry,
    inputs,
  );
  const history = await readEntryHistory(target.entry, sources);
  const status = await readModStatus(
    readPickedStatus(file.kind, picked, target.entry, history),
    modPlan,
    target.entry,
    sources,
  );
  const createRoot = sources.createRoot ?? createRandomRoot;
  const row: ImportReviewRow = {
    kind: file.kind,
    path: file.path,
    status,
    title: picked.title,
    error: picked.error,
    warnings: [
      ...listReferenceWarnings(
        file.kind,
        picked,
        file.path,
        address,
        localFiles,
        sources.entries,
      ),
      ...modPlan.warnings,
    ],
    mediaWarnings: [...mediaPlan.warnings, ...modPlan.mediaWarnings],
    media: mediaPlan.media,
    mediaReferences: mediaPlan.references,
    address,
    root: target.root,
    text: picked.text,
    entry: target.entry,
    versions: listVersionKeys(history.versions),
    keepBothRoot: status === "conflict" ? createRoot() : null,
    replacesLocalChanges: false,
    tiles: [],
    tileSummary: null,
    modFileCount: modPlan.count,
    modFiles: modPlan.files,
    keptModFiles: modPlan.kept,
  };
  return row;
}

/** The stored entry imported from `path` of `folder`, or `null`. */
function findMatchingEntry(
  entries: readonly UserCatalogEntry[],
  folder: string | null,
  path: string,
): UserCatalogEntry | null {
  for (const entry of entries) {
    if (
      entry.place === "browser" &&
      entry.provenance.folder === folder &&
      entry.provenance.path === path
    ) {
      return entry;
    }
  }
  return null;
}

/** The root a folder's entries share, or `null` for a folder never imported. */
function findFolderRoot(
  entries: readonly UserCatalogEntry[],
  folder: string,
): string | null {
  for (const entry of entries) {
    if (entry.place === "browser" && entry.provenance.folder === folder) {
      return entry.root;
    }
  }
  return null;
}

function buildMissingRow(entry: UserCatalogEntry): ImportReviewRow {
  const row: ImportReviewRow = {
    kind: entry.kind,
    path: entry.provenance.path ?? entry.address,
    status: "missing",
    title: null,
    error: null,
    warnings: [],
    mediaWarnings: [],
    media: [],
    mediaReferences: [],
    address: entry.address,
    root: entry.root ?? "",
    text: null,
    entry,
    versions: [],
    keepBothRoot: null,
    replacesLocalChanges: false,
    tiles: [],
    tileSummary: null,
    modFileCount: 0,
    modFiles: [],
    keptModFiles: [],
  };
  return row;
}

/** The entries of `folder` whose path the picked files do not have. */
function listMissingRows(
  entries: readonly UserCatalogEntry[],
  folder: string | null,
  pickedPaths: ReadonlySet<string>,
): ImportReviewRow[] {
  const rows: ImportReviewRow[] = [];
  if (folder === null) {
    return rows;
  }
  for (const entry of entries) {
    const isOfFolder =
      entry.place === "browser" && entry.provenance.folder === folder;
    if (isOfFolder && !pickedPaths.has(entry.provenance.path ?? "")) {
      rows.push(buildMissingRow(entry));
    }
  }
  return rows;
}

/** A picked file whose name the review reads, with its path trimmed. */
function listReadableFiles(picked: readonly PickedFile[]): PickedFile[] {
  const readable: PickedFile[] = [];
  for (const pickedFile of picked) {
    if (isImportableFileName(pickedFile.path)) {
      readable.push({
        path: trimLeadingSlashes(pickedFile.path),
        content: pickedFile.content,
      });
    }
  }
  return readable;
}

function listTrimmedPaths(picked: readonly PickedFile[]): string[] {
  const paths: string[] = [];
  for (const pickedFile of picked) {
    paths.push(trimLeadingSlashes(pickedFile.path));
  }
  return paths;
}

/** A file's kind from its content, a YAML file of no kind being read as a mosaic, so it is "Not a mosaic". */
async function readContentKind(file: PickedFile): Promise<ImportRowKind> {
  if (file.content.size > MAX_MOSAIC_BYTES) {
    return readFileKind(file.path, "") === "tile" ? "tile" : "mosaic";
  }
  const kind = readFileKind(file.path, await file.content.text());
  if (kind === "unknown") {
    return "mosaic";
  }
  return kind;
}

/**
 * Each readable file with its kind: a file that matches a stored entry is
 * that entry's update and has the entry's kind, so a file that became
 * another kind is refused by the entry kind's loader.
 */
async function classifyPickedFiles(
  readable: readonly PickedFile[],
  folder: string | null,
  entries: readonly UserCatalogEntry[],
): Promise<PlannedFile[]> {
  const files: PlannedFile[] = [];
  for (const file of readable) {
    const entry = findMatchingEntry(entries, folder, file.path);
    files.push({
      path: file.path,
      kind: entry?.kind ?? (await readContentKind(file)),
      content: file.content,
    });
  }
  return files;
}

function listModPaths(files: readonly PlannedFile[]): string[] {
  const modPaths: string[] = [];
  for (const file of files) {
    if (file.kind === "mod") {
      modPaths.push(file.path);
    }
  }
  return modPaths;
}

/** How many picked files are neither read, nor a mod's, nor media a tile refers to. */
function countIgnoredFiles(
  paths: readonly string[],
  modFolders: ModFolders,
  usedMedia: ReadonlySet<string>,
): number {
  let count = 0;
  for (const path of paths) {
    const isKept =
      isImportableFileName(path) ||
      modFolders.owned.has(path) ||
      usedMedia.has(path);
    if (!isKept) {
      count += 1;
    }
  }
  return count;
}

/** Chooses each file's root: a folder's one root, or, for single files, one root per group of files that reference each other. */
class RootChooser {
  private readonly groupRoots = new Map<string, string>();
  private readonly folderRoot: string | null;
  private readonly createRoot: () => string;

  constructor(folderRoot: string | null, createRoot: () => string) {
    this.folderRoot = folderRoot;
    this.createRoot = createRoot;
  }

  /** Gives a group the root of an entry one of its files updates, so new files join it. */
  claimEntryRoot(groupStart: string, entry: UserCatalogEntry | null): void {
    const hasRoot = entry !== null && entry.root !== null;
    if (hasRoot && !this.groupRoots.has(groupStart)) {
      this.groupRoots.set(groupStart, entry.root ?? "");
    }
  }

  chooseTarget(groupStart: string, entry: UserCatalogEntry | null): RowTarget {
    if (entry !== null && entry.root !== null) {
      const updateTarget: RowTarget = { root: entry.root, entry };
      return updateTarget;
    }
    const newTarget: RowTarget = {
      root: this.folderRoot ?? this.readGroupRoot(groupStart),
      entry: null,
    };
    return newTarget;
  }

  private readGroupRoot(groupStart: string): string {
    const groupRoot = this.groupRoots.get(groupStart) ?? this.createRoot();
    this.groupRoots.set(groupStart, groupRoot);
    return groupRoot;
  }
}

/** The picked files the walk follows: those with rows, the files a mod brings left out. */
function listWalkedFiles(
  files: readonly PlannedFile[],
  references: ReadonlyMap<string, string[]>,
): WalkedFile[] {
  const walked: WalkedFile[] = [];
  for (const file of files) {
    walked.push({
      path: file.path,
      kind: file.kind,
      references: references.get(file.path) ?? [],
    });
  }
  return walked;
}

/** The resolved references of each file the walk follows, read by its kind's loader. */
async function readFileReferences(
  files: readonly PlannedFile[],
  inputs: RowInputs,
): Promise<Map<string, string[]>> {
  const references = new Map<string, string[]>();
  for (const file of files) {
    if (file.kind !== "tile") {
      const picked = await readPickedFileOnce(file, inputs);
      references.set(file.path, picked.references);
    }
  }
  return references;
}

/** How many distinct picked media files the tiles would store. */
function countTilesMedia(tiles: readonly ImportReviewRow[]): number {
  const addresses = new Set<string>();
  for (const tile of tiles) {
    for (const media of tile.media) {
      addresses.add(media.address);
    }
  }
  return addresses.size;
}

/** The media warnings of the tiles, each once. */
function listTilesMediaWarnings(tiles: readonly ImportReviewRow[]): string[] {
  const warnings: string[] = [];
  for (const tile of tiles) {
    for (const warning of tile.mediaWarnings) {
      if (!warnings.includes(warning)) {
        warnings.push(warning);
      }
    }
  }
  return warnings;
}

function summarizeTiles(
  row: ImportReviewRow,
  tiles: readonly ImportReviewRow[],
  listed: number,
): CollectionTileSummary {
  const statuses: Partial<Record<ImportStatus, number>> = {};
  for (const tile of tiles) {
    statuses[tile.status] = (statuses[tile.status] ?? 0) + 1;
  }
  const summary: CollectionTileSummary = {
    listed,
    missing: row.warnings.length,
    statuses,
    media: countTilesMedia(tiles),
  };
  return summary;
}

/** Gives a collection row the rows of the picked tiles it lists, and their summary. */
function attachCollectionTiles(
  row: ImportReviewRow,
  tilePaths: readonly string[],
  rowsByPath: ReadonlyMap<string, ImportReviewRow>,
  listed: number,
): void {
  const tiles: ImportReviewRow[] = [];
  for (const path of tilePaths) {
    const tile = rowsByPath.get(path);
    if (tile !== undefined) {
      tiles.push(tile);
    }
  }
  row.tiles = tiles;
  row.mediaWarnings = listTilesMediaWarnings(tiles);
  row.tileSummary =
    row.error === null ? summarizeTiles(row, tiles, listed) : null;
}

/** The rows of the review, in the order picked: mods, mosaics, collections with their tiles, and loose tiles. */
function listTopLevelRows(
  files: readonly PlannedFile[],
  rowsByPath: ReadonlyMap<string, ImportReviewRow>,
  walk: ReferenceWalk,
  references: ReadonlyMap<string, string[]>,
): ImportReviewRow[] {
  const rows: ImportReviewRow[] = [];
  const looseTiles = new Set(walk.looseTiles);
  for (const file of files) {
    const row = rowsByPath.get(file.path);
    if (
      row === undefined ||
      (file.kind === "tile" && !looseTiles.has(file.path))
    ) {
      continue;
    }
    if (file.kind === "collection") {
      attachCollectionTiles(
        row,
        walk.collectionTiles.get(file.path) ?? [],
        rowsByPath,
        references.get(file.path)?.length ?? 0,
      );
    }
    rows.push(row);
  }
  return rows;
}

/** Every picked file's content, by its path trimmed of leading slashes. */
function indexPickedContents(picked: readonly PickedFile[]): Map<string, Blob> {
  const contents = new Map<string, Blob>();
  for (const pickedFile of picked) {
    contents.set(trimLeadingSlashes(pickedFile.path), pickedFile.content);
  }
  return contents;
}

/** The picked files that belong to mods, the files each mod brings, and what its default mosaic references. */
interface PickedModFiles {
  folders: ModFolders;
  lists: Map<string, ModFileList>;
  /**
   * By mod path, the addresses its picked default mosaic references. The
   * collection among them shares the mod's root, so the stored mosaic
   * still finds it.
   */
  defaultMosaicReferences: Map<string, string[]>;
}

/** The mod files of the classified files that the mod loader accepted, by path. */
async function readPickedModFiles(
  classified: readonly PlannedFile[],
  inputs: RowInputs,
): Promise<Map<string, ModFile>> {
  const modFiles = new Map<string, ModFile>();
  for (const file of classified) {
    if (file.kind !== "mod") {
      continue;
    }
    const picked = await readPickedFileOnce(file, inputs);
    if (picked.mod !== null) {
      modFiles.set(file.path, picked.mod);
    }
  }
  return modFiles;
}

/** The kinds of picked files a default mosaic brings as entries: its collection, and that collection's tiles. */
const DEFAULT_MOSAIC_ENTRY_KINDS: readonly ImportRowKind[] = [
  "collection",
  "tile",
];

/** The classified files by their `file:///` address. */
function indexPlannedFiles(
  classified: readonly PlannedFile[],
): Map<string, PlannedFile> {
  const byAddress = new Map<string, PlannedFile>();
  for (const file of classified) {
    byAddress.set(buildLocalAddress(file.path), file);
  }
  return byAddress;
}

/** The picked collections and tiles a mosaic or a collection references, in its order. */
async function listReferencedEntryFiles(
  file: PlannedFile,
  byAddress: ReadonlyMap<string, PlannedFile>,
  inputs: RowInputs,
): Promise<PlannedFile[]> {
  const picked = await readPickedFileOnce(file, inputs);
  const referenced: PlannedFile[] = [];
  for (const address of picked.references) {
    const target = byAddress.get(address);
    if (
      target !== undefined &&
      DEFAULT_MOSAIC_ENTRY_KINDS.includes(target.kind)
    ) {
      referenced.push(target);
    }
  }
  return referenced;
}

/**
 * The paths of the picked files the default mosaics bring: each one's
 * collection and that collection's tiles. They are entries of their own,
 * even in their mod's folder (see "A mod brings its files").
 */
async function listDefaultMosaicEntries(
  defaultMosaics: readonly PlannedFile[],
  classified: readonly PlannedFile[],
  inputs: RowInputs,
): Promise<Set<string>> {
  const byAddress = indexPlannedFiles(classified);
  const entryPaths = new Set<string>();
  const pending: PlannedFile[] = [...defaultMosaics];
  let file = pending.shift();
  while (file !== undefined) {
    for (const target of await listReferencedEntryFiles(
      file,
      byAddress,
      inputs,
    )) {
      if (!entryPaths.has(target.path)) {
        entryPaths.add(target.path);
        pending.push(target);
      }
    }
    file = pending.shift();
  }
  return entryPaths;
}

function findPlannedFile(
  classified: readonly PlannedFile[],
  path: string | null,
): PlannedFile | null {
  for (const file of classified) {
    if (file.path === path) {
      return file;
    }
  }
  return null;
}

/**
 * Gives each picked mod file the picked files of its folder, except the
 * collection and tiles its default mosaic brings, which have rows of their
 * own, and lists the files each one brings (`listModFiles`), its default
 * mosaic among them, which then belong to it too, wherever they are.
 */
async function assignPickedModFiles(
  paths: readonly string[],
  classified: readonly PlannedFile[],
  inputs: RowInputs,
): Promise<PickedModFiles> {
  const modFiles = await readPickedModFiles(classified, inputs);
  const defaultMosaics: PlannedFile[] = [];
  const defaultMosaicReferences = new Map<string, string[]>();
  for (const [modPath, modFile] of modFiles) {
    const defaultMosaic = findPlannedFile(
      classified,
      listModFiles(modFile, [], paths).defaultMosaic,
    );
    if (defaultMosaic !== null) {
      defaultMosaics.push(defaultMosaic);
      const read = await readPickedFileOnce(defaultMosaic, inputs);
      defaultMosaicReferences.set(modPath, read.references);
    }
  }
  const folders = assignModFolders(
    paths,
    listModPaths(classified),
    await listDefaultMosaicEntries(defaultMosaics, classified, inputs),
  );
  const lists = new Map<string, ModFileList>();
  for (const [modPath, folderPaths] of folders.mods) {
    const modFile = modFiles.get(modPath);
    if (modFile === undefined) {
      continue;
    }
    const list = listModFiles(modFile, folderPaths, paths);
    lists.set(modPath, list);
    for (const path of list.brought) {
      folders.owned.add(path);
    }
  }
  const pickedModFiles: PickedModFiles = {
    folders,
    lists,
    defaultMosaicReferences,
  };
  return pickedModFiles;
}

/** The files with rows: those no mod owns, and the mod files that own the others. */
function listRowFiles(
  classified: readonly PlannedFile[],
  folders: ModFolders,
): PlannedFile[] {
  const files: PlannedFile[] = [];
  for (const file of classified) {
    const isOwned = folders.owned.has(file.path);
    if (!isOwned || folders.mods.has(file.path)) {
      files.push(file);
    }
  }
  return files;
}

/**
 * The review of picked files. `picked` holds each file's path inside the
 * picked folder, or its file name when `folderName` is `null`. Files that
 * are not `.yaml`, `.yml` or `.md` are counted and never read, except the
 * media files a tile refers to, which the tile's row plans to store
 * (`planTileMedia`), and the files a mod brings, which the mod's row plans
 * to store (`planModFiles`). The other files of a mod's folder belong to it
 * and are neither read nor counted, except the collection and tiles its
 * default mosaic brings, which are entries of their own. Each file's
 * kind is read from its content, and it is loaded with its kind's loader.
 * A file matches the stored entry of the same folder name and path, and is
 * its update. A collection brings the picked tiles it lists, which have no
 * row of their own, and the picked tiles no collection lists are loose
 * tiles. A folder keeps the root of its earlier import, and single files
 * get one root per group of files that reference each other. The entries
 * of the folder that the picked files lack are `missing` rows.
 */
export async function planImport(
  picked: readonly PickedFile[],
  folderName: string | null,
  sources: ReviewSources,
): Promise<ImportReview> {
  const createRoot = sources.createRoot ?? createRandomRoot;
  let folderRoot: string | null = null;
  if (folderName !== null) {
    folderRoot = findFolderRoot(sources.entries, folderName) ?? createRoot();
  }
  const paths = listTrimmedPaths(picked);
  const inputs: RowInputs = {
    localFiles: indexLocalFiles(picked),
    sources,
    pickedMedia: { files: listPickedMedia(picked), used: new Set() },
    mods: {
      lists: new Map(),
      contents: indexPickedContents(picked),
      keepsStoredFiles: false,
    },
    reads: new Map(),
  };
  const classified = await classifyPickedFiles(
    listReadableFiles(picked),
    folderName,
    sources.entries,
  );
  const modFiles = await assignPickedModFiles(paths, classified, inputs);
  inputs.mods.lists = modFiles.lists;
  const files = listRowFiles(classified, modFiles.folders);
  const references = await readFileReferences(files, inputs);
  for (const [modPath, mosaicReferences] of modFiles.defaultMosaicReferences) {
    references.set(modPath, [
      ...(references.get(modPath) ?? []),
      ...mosaicReferences,
    ]);
  }
  const walk = walkReferences(listWalkedFiles(files, references));
  const roots = new RootChooser(folderRoot, createRoot);
  const entries = new Map<string, UserCatalogEntry | null>();
  for (const file of files) {
    const entry = findMatchingEntry(sources.entries, folderName, file.path);
    entries.set(file.path, entry);
    roots.claimEntryRoot(walk.rootGroups.get(file.path) ?? file.path, entry);
  }
  const rowsByPath = new Map<string, ImportReviewRow>();
  for (const file of files) {
    const target = roots.chooseTarget(
      walk.rootGroups.get(file.path) ?? file.path,
      entries.get(file.path) ?? null,
    );
    rowsByPath.set(file.path, await buildPickedRow(file, target, inputs));
  }
  const rows = listTopLevelRows(files, rowsByPath, walk, references);
  rows.push(
    ...listMissingRows(sources.entries, folderName, new Set(rowsByPath.keys())),
  );
  const review: ImportReview = {
    folder: folderName,
    rows,
    ignoredCount: countIgnoredFiles(
      paths,
      modFiles.folders,
      inputs.pickedMedia.used,
    ),
    storedMediaReferences: await readStoredMediaReferences(
      sources.entries,
      sources.storedFiles,
    ),
  };
  return review;
}

/**
 * The review of one picked file as the update of a stored entry, whatever
 * the file's name: `changed`, `unchanged` or refused by the loader of the
 * entry's kind, so a file that became another kind is "Not a <kind>". The
 * file is read at the entry's path, so its relative references resolve as
 * they will once stored. A collection's update replaces only its file, not
 * its tiles. The user picked it to replace the entry, so a file that differs
 * is `changed` even when the entry changed here too, and the row then says
 * it replaces the changes made here.
 */
export async function planUpdate(
  picked: PickedFile,
  entry: UserCatalogEntry,
  sources: ReviewSources,
): Promise<ImportReview> {
  const path = entry.provenance.path ?? picked.path;
  const placed: PickedFile[] = [{ path, content: picked.content }];
  return planEntryUpdate(placed, path, entry, sources, true);
}

/** The folder of a path, with its trailing slash, or `""` at the top. */
function readPathFolder(path: string): string {
  const folder = path.slice(0, path.lastIndexOf("/") + 1);
  return folder;
}

function compareDepth(first: PickedFile, second: PickedFile): number {
  return first.path.split("/").length - second.path.split("/").length;
}

/** The picked mod file closest to the picked folder's top, or `null` when it holds none. */
async function findPickedModFile(
  picked: readonly PickedFile[],
): Promise<PickedFile | null> {
  const outerFirst = [...listReadableFiles(picked)].sort(compareDepth);
  for (const file of outerFirst) {
    const isSmall = file.content.size <= MAX_MOSAIC_BYTES;
    if (isSmall && (await readContentKind(file)) === "mod") {
      return file;
    }
  }
  return null;
}

/**
 * The review of a picked folder as the update of a stored mod (see "Update
 * a mod from its folder"): its mod file closest to the top is read at the
 * entry's path, and the other picked files at the same paths relative to
 * it, so they resolve as they will once stored. The files the mod brings
 * replace its stored ones, which a file that is no longer brought leaves.
 * Raises an `Error` when the folder holds no mod file.
 */
export async function planModUpdate(
  picked: readonly PickedFile[],
  entry: UserCatalogEntry,
  sources: ReviewSources,
): Promise<ImportReview> {
  const modFile = await findPickedModFile(picked);
  if (modFile === null) {
    throw new Error(
      `The picked folder holds no mod file to update "${entry.address}" with`,
    );
  }
  const path = entry.provenance.path ?? modFile.path;
  const pickedFolder = readPathFolder(modFile.path);
  const placed: PickedFile[] = [];
  for (const file of listTrimmedFiles(picked)) {
    if (file.path.startsWith(pickedFolder)) {
      placed.push({
        path: readPathFolder(path) + file.path.slice(pickedFolder.length),
        content: file.content,
      });
    }
  }
  return planEntryUpdate(placed, path, entry, sources, false);
}

function listTrimmedFiles(picked: readonly PickedFile[]): PickedFile[] {
  const trimmed: PickedFile[] = [];
  for (const file of picked) {
    trimmed.push({
      path: trimLeadingSlashes(file.path),
      content: file.content,
    });
  }
  return trimmed;
}

/** The files a mod at `path` brings of the placed files, or none for any other entry. */
async function listUpdateModFiles(
  placed: readonly PickedFile[],
  path: string,
  inputs: RowInputs,
): Promise<Map<string, ModFileList>> {
  const file: PlannedFile = {
    path,
    kind: "mod",
    content: inputs.mods.contents.get(path) ?? new Blob(),
  };
  const modFiles = await assignPickedModFiles(
    listTrimmedPaths(placed),
    [file],
    inputs,
  );
  return modFiles.lists;
}

/**
 * The review of the placed files as the update of a stored entry: the file
 * at `path` is the entry's, and, for a mod, the others are those it may
 * bring. `keepsStoredFiles` keeps a mod's stored files that are not picked.
 */
async function planEntryUpdate(
  placed: readonly PickedFile[],
  path: string,
  entry: UserCatalogEntry,
  sources: ReviewSources,
  keepsStoredFiles: boolean,
): Promise<ImportReview> {
  const inputs: RowInputs = {
    localFiles: indexLocalFiles(placed),
    sources,
    pickedMedia: { files: [], used: new Set() },
    mods: {
      lists: new Map(),
      contents: indexPickedContents(placed),
      keepsStoredFiles,
    },
    reads: new Map(),
  };
  const target: RowTarget = { root: entry.root ?? "", entry };
  const file: PlannedFile = {
    path,
    kind: entry.kind,
    content: inputs.mods.contents.get(path) ?? new Blob(),
  };
  if (entry.kind === "mod") {
    inputs.mods.lists = await listUpdateModFiles(placed, path, inputs);
  }
  const row = await buildPickedRow(file, target, inputs);
  const isReplacing =
    row.status === "new" ||
    row.status === "changed-here" ||
    row.status === "conflict";
  if (isReplacing) {
    row.status = "changed";
  }
  row.keepBothRoot = null;
  row.replacesLocalChanges =
    row.status === "changed" && entry.provenance.changedSinceExport;
  const review: ImportReview = {
    folder: entry.provenance.folder,
    rows: [row],
    ignoredCount: 0,
    storedMediaReferences: await readStoredMediaReferences(
      sources.entries,
      sources.storedFiles,
    ),
  };
  return review;
}

function isWritableStatus(status: ImportStatus): boolean {
  return status === "new" || status === "changed";
}

/** Whether a collection row lists a picked tile that checking it would import: a new or changed one. */
function hasWritableTiles(row: ImportReviewRow): boolean {
  for (const tile of row.tiles) {
    if (isWritableStatus(tile.status)) {
      return true;
    }
  }
  return false;
}

/** Whether checking the row would write something: its own new or changed file, or its new or changed tiles. */
function hasChangesToApply(row: ImportReviewRow): boolean {
  return isWritableStatus(row.status) || hasWritableTiles(row);
}

/**
 * Whether the user can check the row: a new, changed or missing one, or a
 * collection with new or changed tiles, whatever its own file's status.
 */
export function isCheckableRow(row: ImportReviewRow): boolean {
  return hasChangesToApply(row) || row.status === "missing";
}

/** The rows checked when the review opens, by address: those with something to write. */
export function listDefaultChecked(review: ImportReview): Set<string> {
  const checked = new Set<string>();
  for (const row of review.rows) {
    if (hasChangesToApply(row)) {
      checked.add(row.address);
    }
  }
  return checked;
}

/** The files a mod row's entry holds once written: the planned ones, then those it keeps. */
function listRowModFiles(row: ImportReviewRow): string[] {
  const files = [...listPlannedAddresses(row.modFiles), ...row.keptModFiles];
  return files;
}

/** A mod's entry with the files its row writes; any other entry as it is. */
function withRowModFiles(
  entry: UserCatalogEntry,
  row: ImportReviewRow,
): UserCatalogEntry {
  if (row.kind !== "mod") {
    return entry;
  }
  const modEntry: UserCatalogEntry = { ...entry, files: listRowModFiles(row) };
  return modEntry;
}

function buildStoredEntry(
  row: ImportReviewRow,
  folder: string | null,
  now: string,
): UserCatalogEntry {
  if (row.entry !== null) {
    const updatedEntry: UserCatalogEntry = {
      ...row.entry,
      provenance: {
        ...row.entry.provenance,
        updatedAt: now,
        changedSinceExport: false,
      },
      syncedAt: now,
    };
    return withRowModFiles(updatedEntry, row);
  }
  const newEntry: UserCatalogEntry = {
    kind: row.kind,
    address: row.address,
    place: "browser",
    root: row.root,
    provenance: {
      folder,
      path: row.path,
      addedAt: now,
      updatedAt: null,
      changedSinceExport: false,
      copiedFrom: null,
    },
    syncedAt: now,
  };
  return withRowModFiles(newEntry, row);
}

/** The extension of the single file "Keep both" makes, by the row's kind. */
const KEEP_BOTH_EXTENSIONS: Record<ImportRowKind, string> = {
  mosaic: ".yaml",
  collection: ".yaml",
  tile: ".md",
  mod: ".yaml",
};

const KNOWN_EXTENSIONS = [".yaml", ".yml", ".md"];

/**
 * The name of the single file "Keep both" imports a conflicting file as:
 * `<name> (from file).yaml`, or `.md` for a tile.
 */
function buildKeepBothPath(path: string, kind: ImportRowKind): string {
  const segments = path.split("/");
  const fileName = segments[segments.length - 1];
  let name = fileName;
  for (const extension of KNOWN_EXTENSIONS) {
    if (fileName.toLowerCase().endsWith(extension)) {
      name = fileName.slice(0, -extension.length);
    }
  }
  const keepBothPath = `${name} (from file)${KEEP_BOTH_EXTENSIONS[kind]}`;
  return keepBothPath;
}

/** The changes a review builds, every list present. */
type ReviewChanges = Required<BrowserDatabaseChanges<UserCatalogEntry>>;

/**
 * What a review's writes change: the database changes, and the stored media
 * each stored tile refers to once they are applied.
 */
interface ReviewWrites {
  changes: ReviewChanges;
  mediaReferences: Map<string, string[]>;
}

/**
 * A row's media at the address its tile is written to: where the review
 * planned them, or, for a tile written elsewhere ("Keep both"), at the same
 * relative paths from it.
 */
function placeRowMedia(
  row: ImportReviewRow,
  tileAddress: string,
): PlannedMedia[] {
  if (tileAddress === row.address) {
    return row.media;
  }
  const placed: PlannedMedia[] = [];
  for (const media of row.media) {
    placed.push({
      ...media,
      address: new URL(media.relative, tileAddress).href,
    });
  }
  return placed;
}

/**
 * Puts a written tile's media, which replace any stored at their addresses,
 * and records what the tile refers to. A tile written elsewhere ("Keep
 * both") refers to its placed media.
 */
function writeRowMedia(
  writes: ReviewWrites,
  row: ImportReviewRow,
  tileAddress: string,
): void {
  if (row.kind !== "tile") {
    return;
  }
  const media = placeRowMedia(row, tileAddress);
  for (const file of media) {
    writes.changes.putFiles.push({
      address: file.address,
      bytes: file.bytes,
      type: file.type,
    });
  }
  const references: string[] = [];
  if (tileAddress === row.address) {
    references.push(...row.mediaReferences);
  } else {
    for (const file of media) {
      references.push(file.address);
    }
  }
  writes.mediaReferences.set(tileAddress, references);
}

/**
 * Puts a mod's files, which replace any stored at their addresses, and
 * deletes the files its entry held that it no longer brings. They keep no
 * versions.
 */
function writeRowModFiles(writes: ReviewWrites, row: ImportReviewRow): void {
  if (row.kind !== "mod") {
    return;
  }
  for (const planned of row.modFiles) {
    writes.changes.putFiles.push(planned.file);
  }
  const written = new Set(listRowModFiles(row));
  for (const address of row.entry?.files ?? []) {
    if (!written.has(address)) {
      writes.changes.deleteAddresses.push(address);
    }
  }
}

/**
 * Puts a row's file, its entry and its new version, and prunes the entry's
 * versions, with a tile's media or a mod's files. The entry is synced with
 * the new version, so it is not changed since export.
 */
function writePickedFile(
  writes: ReviewWrites,
  row: ImportReviewRow,
  entry: UserCatalogEntry,
  kind: StoredVersionKind,
  time: string,
): void {
  if (row.text === null) {
    return;
  }
  const changes = writes.changes;
  const version = buildVersion(entry.address, time, kind, row.text);
  changes.putFiles.push({ address: entry.address, text: row.text });
  changes.putEntries.push(entry);
  changes.putVersions.push(version);
  changes.deleteVersions.push(
    ...pruneVersions([version, ...row.versions], time),
  );
  writeRowMedia(writes, row, entry.address);
  if (entry.address === row.address) {
    writeRowModFiles(writes, row);
  }
}

/** "Keep both": the conflicting file as a new single-file entry of its own root. */
function writeKeepBoth(
  writes: ReviewWrites,
  row: ImportReviewRow,
  time: string,
): void {
  if (row.keepBothRoot === null) {
    return;
  }
  const path = buildKeepBothPath(row.path, row.kind);
  const keptRow: ImportReviewRow = {
    ...row,
    path,
    address: buildBrowserFileAddress(row.keepBothRoot, path),
    root: row.keepBothRoot,
    entry: null,
    versions: [],
  };
  const entry = buildStoredEntry(keptRow, null, time);
  writePickedFile(writes, keptRow, entry, "imported", time);
}

function applyConflictChoice(
  writes: ReviewWrites,
  row: ImportReviewRow,
  folder: string | null,
  choice: ConflictChoice | undefined,
  time: string,
): void {
  if (choice === "take-file") {
    const entry = buildStoredEntry(row, folder, time);
    writePickedFile(writes, row, entry, "updated", time);
  } else if (choice === "keep-both") {
    writeKeepBoth(writes, row, time);
  }
}

/** Writes a new or changed file, or deletes a missing entry, with a mod's files, which then refers to no media. */
function applyRowFile(
  writes: ReviewWrites,
  row: ImportReviewRow,
  folder: string | null,
  time: string,
): void {
  if (row.status === "missing") {
    writes.changes.deleteAddresses.push(
      row.address,
      ...(row.entry?.files ?? []),
    );
    writes.mediaReferences.delete(row.address);
    return;
  }
  if (!isWritableStatus(row.status)) {
    return;
  }
  const kind: StoredVersionKind = row.entry === null ? "imported" : "updated";
  writePickedFile(writes, row, buildStoredEntry(row, folder, time), kind, time);
}

/** What applying a review knows as it goes. */
interface ReviewApplication {
  writes: ReviewWrites;
  folder: string | null;
  choices: ReadonlyMap<string, ConflictChoice>;
  time: string;
  /** The addresses already applied, so a tile two collections list is applied once. */
  applied: Set<string>;
}

/** A row's own file: a conflict follows its choice, a checked row writes its file. */
function applyOwnFile(
  application: ReviewApplication,
  row: ImportReviewRow,
  isChecked: boolean,
): void {
  if (application.applied.has(row.address)) {
    return;
  }
  if (row.status === "conflict") {
    application.applied.add(row.address);
    applyConflictChoice(
      application.writes,
      row,
      application.folder,
      application.choices.get(row.address),
      application.time,
    );
  } else if (isChecked) {
    application.applied.add(row.address);
    applyRowFile(application.writes, row, application.folder, application.time);
  }
}

/**
 * Deletes the stored media that the written and deleted tiles referred to
 * and no stored tile refers to anymore, except those the writes put.
 */
function deleteUnreferencedMedia(
  writes: ReviewWrites,
  before: ReadonlyMap<string, string[]>,
): void {
  const putAddresses = new Set<string>();
  for (const file of writes.changes.putFiles) {
    putAddresses.add(file.address);
  }
  for (const address of listUnreferencedMedia(before, writes.mediaReferences)) {
    if (!putAddresses.has(address)) {
      writes.changes.deleteAddresses.push(address);
    }
  }
}

/**
 * The database changes of the checked rows and of the conflict choices, by
 * row address: new and changed files are put with their entries and a
 * version, checked missing entries are deleted with their files and
 * versions, and each conflict follows its choice, none changing nothing. A
 * checked collection also writes its new and changed tiles, and its tiles in
 * conflict follow their choices, checked or not. A tile two collections
 * list is written once. An update keeps the entry's address and `addedAt`,
 * sets `updatedAt` to `now`, and keeps the replaced text in the history,
 * which is pruned. Rows that cannot be checked change nothing. A written
 * tile's picked media are put with it, replacing stored ones; the stored
 * media that no stored tile refers to once the changes are applied are
 * deleted, without versions.
 */
export function applyReview(
  review: ImportReview,
  checked: ReadonlySet<string>,
  now: Date,
  choices: ReadonlyMap<string, ConflictChoice> = new Map(),
): BrowserDatabaseChanges<UserCatalogEntry> {
  const application: ReviewApplication = {
    writes: {
      changes: {
        putFiles: [],
        putEntries: [],
        putVersions: [],
        deleteVersions: [],
        deleteAddresses: [],
      },
      mediaReferences: new Map(review.storedMediaReferences),
    },
    folder: review.folder,
    choices,
    time: now.toISOString(),
    applied: new Set(),
  };
  for (const row of review.rows) {
    const isChecked = checked.has(row.address) && isCheckableRow(row);
    applyOwnFile(application, row, isChecked);
    for (const tile of row.tiles) {
      applyOwnFile(application, tile, isChecked);
    }
  }
  deleteUnreferencedMedia(application.writes, review.storedMediaReferences);
  return application.writes.changes;
}

/** The rows in conflict, nested tiles included, each once. */
function listConflictAddresses(review: ImportReview): Set<string> {
  const conflicts = new Set<string>();
  for (const row of review.rows) {
    for (const candidate of [row, ...row.tiles]) {
      if (candidate.status === "conflict") {
        conflicts.add(candidate.address);
      }
    }
  }
  return conflicts;
}

/**
 * Whether "Import" can apply the review: a checkable row is checked, or
 * every conflict, nested tiles included, has a choice.
 */
export function canApplyReview(
  review: ImportReview,
  checked: ReadonlySet<string>,
  choices: ReadonlyMap<string, ConflictChoice>,
): boolean {
  for (const row of review.rows) {
    if (checked.has(row.address) && isCheckableRow(row)) {
      return true;
    }
  }
  const conflicts = listConflictAddresses(review);
  for (const address of conflicts) {
    if (!choices.has(address)) {
      return false;
    }
  }
  return conflicts.size > 0;
}
