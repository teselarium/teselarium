import { FileFetchError, MarkdownParseError } from "../files/index.ts";
import type { FileFetchOptions } from "../files/index.ts";
import { loadTile } from "./tile_loader.ts";
import type { Tile } from "./tile_loader.ts";

/** Over HTTP/1.1, browsers open at most 6 connections per host. */
export const MAX_PARALLEL_TILE_LOADS = 6;

/** What came of loading one tile of a batch: the tile, or why it could not be read. */
export type TileLoadResult =
  | { kind: "tile"; tile: Tile }
  | { kind: "failed"; source: string; message: string };

/** Shared by the load workers of one batch. It never leaves `loadTileBatch`. */
interface TileBatchQueue {
  hrefs: readonly string[];
  next: number;
  results: TileLoadResult[];
}

/** Loads one tile. Only fetch and markdown failures become results; anything else is a bug. */
async function loadBatchTile(
  href: string,
  options: FileFetchOptions,
): Promise<TileLoadResult> {
  try {
    const tile = await loadTile(href, options);
    const loaded: TileLoadResult = { kind: "tile", tile };
    return loaded;
  } catch (error) {
    if (
      error instanceof FileFetchError ||
      error instanceof MarkdownParseError
    ) {
      const failed: TileLoadResult = {
        kind: "failed",
        source: error.source,
        message: error.message,
      };
      return failed;
    }
    throw error;
  }
}

/**
 * Takes the next waiting load until none is left. The cursor only moves
 * between awaits, so no load is taken twice.
 */
async function runTileBatchWorker(
  queue: TileBatchQueue,
  options: FileFetchOptions,
): Promise<void> {
  while (queue.next < queue.hrefs.length) {
    const index = queue.next;
    queue.next += 1;
    queue.results[index] = await loadBatchTile(queue.hrefs[index], options);
  }
}

/**
 * Loads the tiles at `hrefs` with at most `MAX_PARALLEL_TILE_LOADS` in
 * progress, and answers one result per address, in the same order. A tile
 * that cannot be fetched or parsed is a `failed` result, and the rest of the
 * batch still loads.
 */
export async function loadTileBatch(
  hrefs: readonly string[],
  options: FileFetchOptions,
): Promise<TileLoadResult[]> {
  const queue: TileBatchQueue = { hrefs, next: 0, results: [] };
  const workerCount = Math.min(MAX_PARALLEL_TILE_LOADS, hrefs.length);
  const workers: Promise<void>[] = [];
  for (let worker = 0; worker < workerCount; worker += 1) {
    workers.push(runTileBatchWorker(queue, options));
  }
  await Promise.all(workers);
  return queue.results;
}
