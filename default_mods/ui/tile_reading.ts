import type { InspectedTile, ModEngine } from "../mod_api.d.ts";
import { describeError } from "./error_messages.ts";

/** The most tiles one `tiles.inspect` reads, so the list shows each batch as soon as it is read. */
export const TILE_BATCH_SIZE = 50;

/** The tiles of a batch whose request failed, such as a refused permission: each with the request's error. */
function buildFailedBatch(sources: string[], error: string): InspectedTile[] {
  const failedTiles: InspectedTile[] = [];
  for (const source of sources) {
    failedTiles.push({
      source,
      label: null,
      metadata: null,
      body: null,
      error,
    });
  }
  return failedTiles;
}

/** Reads one batch of tiles. A request that fails makes each of its tiles fail with its error. */
export async function readTileBatch(
  engine: ModEngine,
  sources: string[],
): Promise<InspectedTile[]> {
  try {
    const inspection = await engine.request("tiles.inspect", {
      tiles: sources,
    });
    return inspection.tiles;
  } catch (error) {
    return buildFailedBatch(sources, describeError(error));
  }
}

/** The addresses in batches of at most `TILE_BATCH_SIZE`, in list order. */
export function splitIntoBatches(sources: readonly string[]): string[][] {
  const batches: string[][] = [];
  for (let start = 0; start < sources.length; start += TILE_BATCH_SIZE) {
    batches.push(sources.slice(start, start + TILE_BATCH_SIZE));
  }
  return batches;
}

/** The progress line while tiles remain to read, such as `Read 50 of 180 tiles`, or empty once all are read. */
export function describeReadProgress(read: number, total: number): string {
  if (read >= total) {
    return "";
  }
  const progress = `Read ${read} of ${total} tiles`;
  return progress;
}

/**
 * Called with the tiles read so far, the batch just read and its tiles.
 * Answers whether to read on: `false` once a newer reading started.
 */
export type TileBatchCallback = (
  readTiles: InspectedTile[],
  batch: string[],
  batchTiles: InspectedTile[],
) => boolean;

/**
 * Reads the tiles at `sources` batch by batch, in list order, calling
 * `onBatch` after each one, so a list shows each batch as soon as it is
 * read, until `onBatch` answers `false`.
 */
export async function readTilesInBatches(
  engine: ModEngine,
  sources: readonly string[],
  onBatch: TileBatchCallback,
): Promise<void> {
  const readTiles: InspectedTile[] = [];
  for (const batch of splitIntoBatches(sources)) {
    const batchTiles = await readTileBatch(engine, batch);
    readTiles.push(...batchTiles);
    if (!onBatch([...readTiles], batch, batchTiles)) {
      return;
    }
  }
}
