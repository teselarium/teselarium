import { isMap, isScalar, isSeq, parseDocument } from "yaml";
import type { Document, Node as YamlNode, YAMLMap } from "yaml";
import { YamlParseError } from "./file_errors.ts";
import type { FetchedFile } from "./file_fetcher.ts";
import { parseYaml } from "./yaml_parser.ts";

/**
 * The YAML document core: edits of a `yaml` package `Document` that keep its
 * comments, key order and quoting. It knows no kind of file. Each kind
 * decides which text its document is, and which keys and order it edits (see
 * the files module's README).
 */

/** Output options that keep a parsed document as it was written. */
const TEXT_OPTIONS = { lineWidth: 0, flowCollectionPadding: false };

/**
 * Reads a YAML document that keeps comments, order and quoting, after
 * checking it with the loaders' YAML rules (see `parseYaml`), so a text a
 * loader refuses is refused here too. Raises `YamlParseError`, whose line is
 * the line inside `file.content`.
 */
export function readYamlDocument(file: FetchedFile): Document {
  parseYaml(file);
  const document = parseDocument(file.content);
  if (document.errors.length > 0) {
    throw new YamlParseError(file.source, document.errors[0].message);
  }
  return document;
}

/** The document's text, written back with its comments, order and quoting. */
export function writeYamlDocument(document: Document): string {
  const text = document.toString(TEXT_OPTIONS);
  return text;
}

/** Writes every string scalar of a new node in double quotes, as Teselarium files are written. */
function quoteStrings(node: unknown): void {
  if (isScalar(node)) {
    if (typeof node.value === "string") {
      node.type = "QUOTE_DOUBLE";
    }
    return;
  }
  if (isMap(node)) {
    for (const pair of node.items) {
      quoteStrings(pair.value);
    }
    return;
  }
  if (isSeq(node)) {
    for (const item of node.items) {
      quoteStrings(item);
    }
  }
}

/** A new node of the document for `value`, with its strings in double quotes. */
export function createQuotedNode(
  document: Document,
  value: unknown,
  flow: boolean,
): YamlNode {
  const node = document.createNode(value, { flow });
  quoteStrings(node);
  return node;
}

function readKeyRank(key: unknown, keyOrder: string[]): number {
  const name = isScalar(key) ? key.value : key;
  const rank = keyOrder.indexOf(String(name));
  if (rank === -1) {
    return keyOrder.length;
  }
  return rank;
}

/**
 * Adds a key to a mapping before the first key that comes after it in
 * `keyOrder`. Keys that `keyOrder` does not list come after every listed key.
 */
export function insertKeyInOrder(
  document: Document,
  mapping: YAMLMap,
  key: string,
  node: YamlNode,
  keyOrder: string[],
): void {
  const rank = readKeyRank(key, keyOrder);
  const pair = document.createPair(key, node);
  for (const [index, item] of mapping.items.entries()) {
    if (readKeyRank(item.key, keyOrder) > rank) {
      mapping.items.splice(index, 0, pair);
      return;
    }
  }
  mapping.items.push(pair);
}

function readParentNode(document: Document, path: string[]): unknown {
  const parentPath = path.slice(0, -1);
  if (parentPath.length === 0) {
    return document.contents;
  }
  const parent = document.getIn(parentPath, true);
  return parent;
}

function readParentMapping(document: Document, path: string[]): YAMLMap {
  const parent = readParentNode(document, path);
  if (!isMap(parent)) {
    throw new Error(
      `Cannot set the YAML text at "${path.join(".")}": its parent is not a mapping`,
    );
  }
  return parent;
}

/**
 * Sets a text at a path of the document. A value it replaces keeps its
 * quoting; a new key is double-quoted and placed in `keyOrder`, the order of
 * its parent mapping's keys. `null` removes the key. The parent mapping must
 * exist.
 */
export function setQuotedText(
  document: Document,
  path: string[],
  value: string | null,
  keyOrder: string[],
): void {
  if (value === null) {
    removePath(document, path);
    return;
  }
  const parent = readParentMapping(document, path);
  const key = path[path.length - 1];
  const current = parent.get(key, true);
  if (isScalar(current)) {
    current.value = value;
    return;
  }
  const node = createQuotedNode(document, value, false);
  if (parent.has(key)) {
    parent.set(key, node);
    return;
  }
  insertKeyInOrder(document, parent, key, node, keyOrder);
}

/** Removes the key at a path of the document. A path that is not there changes nothing. */
export function removePath(document: Document, path: string[]): void {
  const parent = readParentNode(document, path);
  if (isMap(parent)) {
    parent.delete(path[path.length - 1]);
  }
}
