import {
  isBrowserFileAddress,
  listYamlStrings,
  parseMarkdown,
  readMediaType,
} from "../files/index.ts";
import type { BrowserFileReader } from "../files/index.ts";
import { mayHoldBodyMedia, scanTileBody } from "../core/tile_bodies/index.ts";
import { isRelativeTilePath } from "../tile/index.ts";
import type { Tile } from "../tile/index.ts";
import type { UserCatalogEntry } from "./user_catalog_entries.ts";

/** A stored media file a tile refers to. */
export interface MediaReference {
  /**
   * The reference as the tile writes it: the metadata string, or, for a
   * body's media address, the address relative to the tile (`./map.png`).
   */
  written: string;
  /** The `teselarium-browser:` address it names. */
  address: string;
  /** The media type of the address's extension (see "Media kinds" of the files module). */
  type: string;
}

/**
 * The stored media address a metadata string names: a string starting with
 * `./` or `../` resolved against the tile, as the engine resolves it, or a
 * `teselarium-browser:` address as written. `null` for any other string.
 */
function resolveMetadataAddress(
  value: string,
  tileSource: string,
): string | null {
  if (isBrowserFileAddress(value)) {
    return value;
  }
  if (!isRelativeTilePath(value) || !URL.canParse(value, tileSource)) {
    return null;
  }
  const address = new URL(value, tileSource).href;
  return address;
}

function splitFolderSegments(pathname: string): string[] {
  const segments = pathname.split("/");
  segments.pop();
  return segments;
}

function decodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

/**
 * A stored address as a path relative to a tile, encoded as in the address,
 * which resolves back to it against the tile's address: `./map.png`,
 * `../covers/a.jpg`.
 */
export function buildRelativeAddress(
  address: string,
  tileSource: string,
): string {
  const fromSegments = splitFolderSegments(new URL(tileSource).pathname);
  const toSegments = new URL(address).pathname.split("/");
  let shared = 0;
  while (
    shared < fromSegments.length &&
    shared < toSegments.length - 1 &&
    fromSegments[shared] === toSegments[shared]
  ) {
    shared += 1;
  }
  const ups = fromSegments.length - shared;
  const prefix = ups === 0 ? "./" : "../".repeat(ups);
  const relative = prefix + toSegments.slice(shared).join("/");
  return relative;
}

/**
 * An address as a path relative to a file, decoded, as the file would write
 * it: `./map.png`, `../covers/a.jpg`.
 */
export function describeRelativeAddress(
  address: string,
  tileSource: string,
): string {
  const decoded: string[] = [];
  for (const segment of buildRelativeAddress(address, tileSource).split("/")) {
    decoded.push(decodeSegment(segment));
  }
  const relative = decoded.join("/");
  return relative;
}

/** Collects one reference, unless its address is not stored media or was already found. */
function addReference(
  references: MediaReference[],
  written: string,
  address: string | null,
): void {
  if (address === null || !isBrowserFileAddress(address)) {
    return;
  }
  const type = readMediaType(new URL(address).pathname);
  if (type === null) {
    return;
  }
  for (const reference of references) {
    if (reference.address === address) {
      return;
    }
  }
  references.push({ written, address, type });
}

/** The media addresses of a tile's body, scanned only when it may hold some. */
function readBodyMediaUrls(tile: Tile): string[] {
  if (!mayHoldBodyMedia(tile.body)) {
    const none: string[] = [];
    return none;
  }
  return scanTileBody(tile).mediaUrls;
}

/**
 * The stored media a tile refers to, each once, in the order they first
 * appear: its metadata strings, inside lists and nested mappings too, that
 * start with `./` or `../` or are `teselarium-browser:` addresses, then the
 * media addresses of its body (images, video, audio, sources, posters and
 * `srcset` candidates), all resolved against the tile's `source`. Only
 * `teselarium-browser:` addresses of a media kind are kept. A tile whose
 * metadata was already resolved, as the engine gives it, gives the same
 * references. `bodyMediaUrls` are the body's scanned media addresses, when
 * the caller has them; otherwise the body is scanned. The import review and
 * the engine's delivery both use it, so they never disagree.
 */
export function listMediaReferences(
  tile: Tile,
  bodyMediaUrls?: readonly string[],
): MediaReference[] {
  const references: MediaReference[] = [];
  for (const value of listYamlStrings(tile.metadata)) {
    addReference(references, value, resolveMetadataAddress(value, tile.source));
  }
  const bodyUrls = bodyMediaUrls ?? readBodyMediaUrls(tile);
  for (const url of bodyUrls) {
    if (isBrowserFileAddress(url)) {
      addReference(references, describeRelativeAddress(url, tile.source), url);
    }
  }
  return references;
}

/** The stored media addresses each stored tile refers to, by the tile's address. */
export type StoredMediaReferences = ReadonlyMap<string, readonly string[]>;

function listReferenceAddresses(
  references: readonly MediaReference[],
): string[] {
  const addresses: string[] = [];
  for (const reference of references) {
    addresses.push(reference.address);
  }
  return addresses;
}

/** The stored media addresses a tile's text refers to, none when the text is not a tile. */
export function listTextMediaAddresses(
  text: string,
  address: string,
): string[] {
  try {
    const parsedMarkdown = parseMarkdown({ source: address, content: text });
    const tile: Tile = { ...parsedMarkdown, types: [] };
    return listReferenceAddresses(listMediaReferences(tile));
  } catch {
    const none: string[] = [];
    return none;
  }
}

/**
 * The stored media each stored tile entry refers to, read from its stored
 * text. A tile whose text is gone or does not parse refers to none.
 */
export async function readStoredMediaReferences(
  entries: readonly UserCatalogEntry[],
  storedFiles: Pick<BrowserFileReader, "readText">,
): Promise<Map<string, string[]>> {
  const references = new Map<string, string[]>();
  for (const entry of entries) {
    if (entry.place !== "browser" || entry.kind !== "tile") {
      continue;
    }
    const text = await storedFiles.readText(entry.address);
    references.set(
      entry.address,
      text === null ? [] : listTextMediaAddresses(text, entry.address),
    );
  }
  return references;
}

function collectAddresses(
  references: StoredMediaReferences,
  addresses: Set<string>,
): void {
  for (const tileAddresses of references.values()) {
    for (const address of tileAddresses) {
      addresses.add(address);
    }
  }
}

/**
 * The stored media that `before` refers to and `after` no longer does: the
 * media a write leaves unreferenced, which it removes. Media are kept as long
 * as any stored tile refers to them.
 */
export function listUnreferencedMedia(
  before: StoredMediaReferences,
  after: StoredMediaReferences,
): string[] {
  const referencedBefore = new Set<string>();
  collectAddresses(before, referencedBefore);
  const referencedAfter = new Set<string>();
  collectAddresses(after, referencedAfter);
  const unreferenced: string[] = [];
  for (const address of referencedBefore) {
    if (!referencedAfter.has(address)) {
      unreferenced.push(address);
    }
  }
  return unreferenced;
}
