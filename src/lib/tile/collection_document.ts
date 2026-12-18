import { isMap, isNode, isScalar, isSeq, YAMLSeq } from "yaml";
import type { Document, YAMLMap } from "yaml";
import {
  BROWSER_FILE_PROTOCOL,
  createQuotedNode,
  insertKeyInOrder,
  isYamlMapping,
  parseYaml,
  readYamlDocument,
  setQuotedText,
  writeYamlDocument,
  YamlParseError,
} from "../files/index.ts";
import {
  COLLECTION_DRAFT_ADDRESS,
  validateCollectionDraft,
} from "./collection_draft.ts";
import type {
  CollectionDraftEntry,
  CollectionDraftTile,
} from "./collection_draft.ts";
import { readCollectionFormat } from "./collection_format.ts";
import { CollectionEditError, CollectionFormatError } from "./tile_errors.ts";

/** An item of the `tiles` edit: a tile's address, or the 1-based position of an entry that does not resolve, kept as written. */
export type CollectionTileItem = string | { entry: number };

/**
 * The form's edits of a collection draft. Each key is optional.
 * `description: null` removes the key. `tiles` is the full list of the
 * collection's tiles, in the new order.
 */
export interface CollectionEdits {
  title?: string;
  description?: string | null;
  tiles?: CollectionTileItem[];
}

/** The keys of the `collection` mapping, in the order a new key is placed in. */
const COLLECTION_KEY_ORDER = ["title", "description", "tiles"];

/** The keys a draft's edits may set. */
const EDIT_KEYS = ["title", "description", "tiles"];

/** The first text of a new collection draft. */
export const NEW_COLLECTION_DRAFT =
  'collection:\n  title: "Untitled collection"\n  tiles: []\n';

function readTextEdit(
  edits: { [key: string]: unknown },
  key: string,
  nullable: boolean,
): string | null {
  const value = edits[key];
  if (typeof value === "string" || (nullable && value === null)) {
    return value;
  }
  const expected = nullable ? "a string or null" : "a string";
  throw new CollectionEditError(`"edits.${key}" must be ${expected}`);
}

function isEntryPosition(value: unknown): value is { entry: number } {
  if (!isYamlMapping(value) || Object.keys(value).length !== 1) {
    return false;
  }
  const position = value.entry;
  return typeof position === "number" && Number.isInteger(position);
}

function readTileItem(value: unknown, index: number): CollectionTileItem {
  if (typeof value === "string" && URL.canParse(value)) {
    return value;
  }
  if (isEntryPosition(value) && value.entry >= 1) {
    const item: CollectionTileItem = { entry: value.entry };
    return item;
  }
  throw new CollectionEditError(
    `"edits.tiles[${index}]" must be an absolute tile address, or { "entry": <position from 1> }`,
  );
}

function readTilesEdit(value: unknown): CollectionTileItem[] {
  if (!Array.isArray(value)) {
    throw new CollectionEditError('"edits.tiles" must be a list');
  }
  const items: CollectionTileItem[] = [];
  for (const [index, item] of value.entries()) {
    items.push(readTileItem(item, index));
  }
  return items;
}

function checkEditKeys(edits: { [key: string]: unknown }): void {
  for (const key of Object.keys(edits)) {
    if (!EDIT_KEYS.includes(key)) {
      throw new CollectionEditError(`"edits.${key}" is not a draft edit`);
    }
  }
}

/**
 * Reads the edits of a collection draft, as `collections.edit` receives
 * them. Raises `CollectionEditError` naming the key that is unknown or has
 * the wrong type.
 */
export function readCollectionEdits(value: unknown): CollectionEdits {
  if (!isYamlMapping(value)) {
    throw new CollectionEditError('"edits" must be a mapping');
  }
  checkEditKeys(value);
  const edits: CollectionEdits = {};
  if (Object.hasOwn(value, "title")) {
    edits.title = readTextEdit(value, "title", false) as string;
  }
  if (Object.hasOwn(value, "description")) {
    edits.description = readTextEdit(value, "description", true);
  }
  if (Object.hasOwn(value, "tiles")) {
    edits.tiles = readTilesEdit(value.tiles);
  }
  return edits;
}

/**
 * How the editor writes a tile it adds to the collection saved at
 * `address`, or `null` for a new collection: a `path` relative to the
 * collection when the tile is stored at the same root, in the collection's
 * folder or below it, so the folder still opens once exported; a `url` with
 * its absolute address otherwise.
 */
export function writeTileReference(
  tile: string,
  address: string | null,
): CollectionDraftEntry {
  if (
    address !== null &&
    address.startsWith(BROWSER_FILE_PROTOCOL) &&
    tile.startsWith(BROWSER_FILE_PROTOCOL)
  ) {
    const folder = new URL(".", address).href;
    if (tile.startsWith(folder)) {
      const pathEntry: CollectionDraftEntry = {
        path: `./${tile.slice(folder.length)}`,
      };
      return pathEntry;
    }
  }
  const urlEntry: CollectionDraftEntry = { url: tile };
  return urlEntry;
}

/** The draft's entries as `collections.validate` reads them. Raises `CollectionEditError` for a text that cannot be read. */
function readDraftTiles(
  content: string,
  address: string | null,
): CollectionDraftTile[] {
  const validation = validateCollectionDraft(content, address);
  if (validation.draft === null) {
    const reason = validation.errors[0]?.message ?? "no collection mapping";
    throw new CollectionEditError(`the draft cannot be read: ${reason}`);
  }
  return validation.draft.tiles;
}

/** Parses a draft with the loader's YAML rules and the `yaml` document API. Raises `CollectionEditError`. */
function readDraftDocument(content: string, address: string | null): Document {
  try {
    const document = readYamlDocument({
      source: address ?? COLLECTION_DRAFT_ADDRESS,
      content,
    });
    return document;
  } catch (error) {
    if (!(error instanceof YamlParseError)) {
      throw error;
    }
    throw new CollectionEditError(
      `the draft cannot be read: ${error.message}`,
      { cause: error },
    );
  }
}

function readCollectionNode(document: Document): YAMLMap {
  const collection = document.get("collection", true);
  if (!isMap(collection)) {
    throw new CollectionEditError(
      'the draft cannot be read: a "collection" mapping is required',
    );
  }
  return collection;
}

/**
 * The `yaml` package keeps the comment above a list's first item on the
 * list itself. It belongs to that entry, as every other comment above an
 * entry does, so it moves to the entry and travels with it.
 */
function moveFirstEntryComment(tiles: YAMLSeq): void {
  const first = tiles.items[0];
  if (tiles.commentBefore == null || !isNode(first)) {
    return;
  }
  first.commentBefore =
    first.commentBefore == null
      ? tiles.commentBefore
      : `${tiles.commentBefore}\n${first.commentBefore}`;
  tiles.commentBefore = undefined;
}

function readEntryNodes(collection: YAMLMap): unknown[] {
  const tiles = collection.get("tiles", true);
  if (!isSeq(tiles)) {
    const noNodes: unknown[] = [];
    return noNodes;
  }
  moveFirstEntryComment(tiles);
  return tiles.items;
}

/** The first entry not yet kept that resolves to `source`, or -1. */
function findKeptEntry(
  draftTiles: readonly CollectionDraftTile[],
  source: string,
  kept: Set<number>,
): number {
  for (const [index, tile] of draftTiles.entries()) {
    if (tile.source === source && !kept.has(index)) {
      return index;
    }
  }
  return -1;
}

/** The index of the entry named by its position, which must not resolve and must be named once. */
function readNamedEntry(
  draftTiles: readonly CollectionDraftTile[],
  position: number,
  itemIndex: number,
  kept: Set<number>,
): number {
  const index = position - 1;
  const tile = draftTiles[index];
  if (tile === undefined || tile.source !== null || kept.has(index)) {
    throw new CollectionEditError(
      `"edits.tiles[${itemIndex}]" names entry ${position}, which is not an entry that does not resolve, or is named twice`,
    );
  }
  return index;
}

/** The nodes of the new `tiles` list: each kept entry's node, as written, and a new entry for each new tile. */
function buildEntryNodes(
  document: Document,
  draftTiles: readonly CollectionDraftTile[],
  entryNodes: readonly unknown[],
  items: readonly CollectionTileItem[],
  address: string | null,
): unknown[] {
  const nodes: unknown[] = [];
  const kept = new Set<number>();
  const added = new Set<string>();
  for (const [itemIndex, item] of items.entries()) {
    if (typeof item !== "string") {
      const named = readNamedEntry(draftTiles, item.entry, itemIndex, kept);
      kept.add(named);
      nodes.push(entryNodes[named]);
      continue;
    }
    if (added.has(item)) {
      continue;
    }
    added.add(item);
    const index = findKeptEntry(draftTiles, item, kept);
    if (index === -1) {
      const reference = writeTileReference(item, address);
      nodes.push(createQuotedNode(document, reference, false));
    } else {
      kept.add(index);
      nodes.push(entryNodes[index]);
    }
  }
  return nodes;
}

/** Replaces the `tiles` list's items, keeping the list node, so its comments stay, and writing it as a block list. */
function setCollectionTiles(
  document: Document,
  collection: YAMLMap,
  nodes: unknown[],
): void {
  const tiles = collection.get("tiles", true);
  if (isSeq(tiles)) {
    tiles.items = nodes;
    tiles.flow = false;
    return;
  }
  const newTiles: YAMLSeq = new YAMLSeq();
  newTiles.items = nodes;
  collection.delete("tiles");
  insertKeyInOrder(
    document,
    collection,
    "tiles",
    newTiles,
    COLLECTION_KEY_ORDER,
  );
}

function applyEditsToDocument(
  document: Document,
  content: string,
  address: string | null,
  edits: CollectionEdits,
): void {
  const collection = readCollectionNode(document);
  const textKeys = ["title", "description"] as const;
  for (const key of textKeys) {
    const value = edits[key];
    if (value !== undefined) {
      setQuotedText(document, ["collection", key], value, COLLECTION_KEY_ORDER);
    }
  }
  if (edits.tiles !== undefined) {
    const nodes = buildEntryNodes(
      document,
      readDraftTiles(content, address),
      readEntryNodes(collection),
      edits.tiles,
      address,
    );
    setCollectionTiles(document, collection, nodes);
  }
}

/** Why the collection loader refuses a text's format, or `null` when it reads it. */
function readFormatProblem(content: string): string | null {
  try {
    readCollectionFormat(
      parseYaml({ source: COLLECTION_DRAFT_ADDRESS, content }),
    );
    return null;
  } catch (error) {
    if (
      error instanceof YamlParseError ||
      error instanceof CollectionFormatError
    ) {
      return error.message;
    }
    throw error;
  }
}

/**
 * Applies the form's edits to a collection draft's text, for the
 * collection saved at `address`, or `null` for a new one. It changes only
 * the keys they set, and keeps the other keys, their order, the comments,
 * the quoting of untouched values, and each kept tile entry as written. A
 * tile entry is kept when `tiles` names its address, or its position for
 * an entry that does not resolve; a new tile is written as
 * `writeTileReference` says, and a tile listed twice is added once. An
 * edit never makes a text the collection loader refuses for a reason the
 * edit introduced. Raises `CollectionEditError` for an unknown edit, a
 * draft that does not parse, or edits that make the collection invalid.
 */
export function applyCollectionEdits(
  content: string,
  address: string | null,
  edits: CollectionEdits,
): string {
  const checkedEdits = readCollectionEdits(edits);
  const document = readDraftDocument(content, address);
  applyEditsToDocument(document, content, address, checkedEdits);
  const editedContent = writeYamlDocument(document);
  const problem = readFormatProblem(editedContent);
  if (problem !== null && problem !== readFormatProblem(content)) {
    throw new CollectionEditError(
      `the edits make the collection invalid: ${problem}`,
    );
  }
  return editedContent;
}

/** Rewrites an entry's `path` key and value as a `url` with `source`, keeping the entry's node and comments. */
function rewriteAsUrl(entryNode: unknown, source: string): void {
  if (!isMap(entryNode)) {
    return;
  }
  for (const pair of entryNode.items) {
    if (
      isScalar(pair.key) &&
      pair.key.value === "path" &&
      isScalar(pair.value)
    ) {
      pair.key.value = "url";
      pair.value.value = source;
    }
  }
}

/**
 * The draft of a copy of the collection at `original`: its text, with each
 * relative tile `path` rewritten as a `url` with the absolute address it
 * resolves to from `original`, keeping the entry's comments and everything
 * else, so the copy opens from anywhere. Raises `CollectionEditError` for a
 * text that cannot be read.
 */
export function makeCollectionCopyDraft(
  content: string,
  original: string,
): string {
  const draftTiles = readDraftTiles(content, original);
  const document = readDraftDocument(content, original);
  const entryNodes = readEntryNodes(readCollectionNode(document));
  for (const [index, tile] of draftTiles.entries()) {
    if (tile.entry !== null && "path" in tile.entry && tile.source !== null) {
      rewriteAsUrl(entryNodes[index], tile.source);
    }
  }
  const copy = writeYamlDocument(document);
  return copy;
}
