import type { BrowserFileReader } from "../../files/index.ts";
import type { Tile } from "../../tile/index.ts";
import { listMediaReferences } from "../../user_catalog/index.ts";
import type { FrameMedia } from "../sandbox/index.ts";

/**
 * One stored media file of a tile a mod receives: `url`, the frame's
 * `blob:` URL for it, `source`, its stored address, and `type`, its media
 * type. The engine sets `url` to the stored address; the frame loader
 * replaces it with its URL before the mod sees the tile.
 */
export interface TileMedia {
  url: string;
  source: string;
  type: string;
}

/** A tile as a mod receives it: with the stored media it refers to. */
export interface ModTile extends Tile {
  media: TileMedia[];
}

/** The tiles a mod receives with their `media` lists, and the stored media to deliver to its frame. */
export interface TileMediaDelivery {
  tiles: ModTile[];
  /** Each stored media file the tiles refer to, once, in the order the tiles first refer to it. */
  files: FrameMedia[];
}

/** The tile with an empty `media` list: no stored media, as for any tile that is not stored. */
export function withNoMedia(tile: Tile): ModTile {
  const modTile: ModTile = { ...tile, media: [] };
  return modTile;
}

/** Each tile with an empty `media` list. */
export function listTilesWithNoMedia(tiles: readonly Tile[]): ModTile[] {
  const modTiles: ModTile[] = [];
  for (const tile of tiles) {
    modTiles.push(withNoMedia(tile));
  }
  return modTiles;
}

/**
 * Reads each stored media address once, keeping the files the store holds
 * by address. An address it does not hold, or a missing reader, gives none.
 */
async function readStoredFile(
  files: Map<string, FrameMedia | null>,
  address: string,
  browserFiles: BrowserFileReader | undefined,
): Promise<FrameMedia | null> {
  if (files.has(address)) {
    return files.get(address) ?? null;
  }
  const stored = (await browserFiles?.readBlob(address)) ?? null;
  const file: FrameMedia | null =
    stored === null
      ? null
      : { source: address, type: stored.type, bytes: stored.bytes };
  files.set(address, file);
  return file;
}

/**
 * The media delivery of the tiles a mod receives: each tile's stored media
 * references (`listMediaReferences`), each read once from `browserFiles`,
 * however many tiles refer to it. Each tile gets its `media` list of the
 * files the store holds, in the order it refers to them, with `url` set to
 * the stored address until the frame replaces it. A reference the store
 * does not hold is left out of the list and of the delivery, so the tile
 * keeps its address. Remote tiles get an empty list. `bodyMedia` are the
 * scanned media addresses of the bodies, by tile source, when the caller
 * has them. The tiles are not changed.
 */
export async function deliverTileMedia(
  tiles: readonly Tile[],
  browserFiles: BrowserFileReader | undefined,
  bodyMedia?: ReadonlyMap<string, readonly string[]>,
): Promise<TileMediaDelivery> {
  const files = new Map<string, FrameMedia | null>();
  const modTiles: ModTile[] = [];
  for (const tile of tiles) {
    const media: TileMedia[] = [];
    const references = listMediaReferences(tile, bodyMedia?.get(tile.source));
    for (const reference of references) {
      const file = await readStoredFile(files, reference.address, browserFiles);
      if (file !== null) {
        media.push({ url: file.source, source: file.source, type: file.type });
      }
    }
    modTiles.push({ ...tile, media });
  }
  const delivered: FrameMedia[] = [];
  for (const file of files.values()) {
    if (file !== null) {
      delivered.push(file);
    }
  }
  const delivery: TileMediaDelivery = { tiles: modTiles, files: delivered };
  return delivery;
}
