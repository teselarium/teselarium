import { BROWSER_FILE_PROTOCOL, resolveLocation } from "../../files/index.ts";
import type { FileFetchOptions, YamlMapping } from "../../files/index.ts";
import { loadTileBatch } from "../../tile/index.ts";
import type { TileLoadResult } from "../../tile/index.ts";
import { checkOpenGrant } from "../permissions/index.ts";
import { describeEngineError, ModMethodError } from "./engine_errors.ts";
import { PERMISSION_DENIED } from "./mod_messages.ts";
import { throwInvalidParams } from "./mod_methods.ts";
import type { ModMethodContext, ModMethodTable } from "./mod_methods.ts";
import { readTileBodyHtml } from "./mod_tile_bodies.ts";
import { readTileLabel } from "./tile_labels.ts";
import { resolveTilePaths } from "./tile_paths.ts";

const INSPECT_METHOD = "tiles.inspect";

/** The most tiles one `tiles.inspect` reads. */
export const MAX_INSPECTED_TILES = 50;

/** What `tiles.renderBody` answers. */
interface RenderedBodyResult {
  html: string;
}

function readTileSource(params: YamlMapping): string {
  const source = params.source;
  if (typeof source !== "string") {
    throwInvalidParams("tiles.renderBody", '"source" must be a string');
  }
  return source;
}

/**
 * `tiles.renderBody { source }`: answers `{ html }`, the rendered body of
 * the tile the mod currently receives whose `source` is `source`. Raises
 * `INVALID_PARAMS` for a source that is not a string or names no such tile.
 * Rejects with the renderer's error when the body cannot be rendered, which
 * the session answers with `-32603`.
 */
async function renderTileBodyForMod(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<RenderedBodyResult> {
  const source = readTileSource(params);
  const html = await readTileBodyHtml(context.tileBodies, source);
  if (html === null) {
    throwInvalidParams(
      "tiles.renderBody",
      `the source ${source} is not one of the mod's tiles`,
    );
  }
  const result: RenderedBodyResult = { html };
  return result;
}

/**
 * One tile `tiles.inspect` read: its address, label, metadata with relative
 * paths resolved, and body as written; or, for a tile that cannot be read,
 * the error's message, with `label`, `metadata` and `body` `null`.
 */
export type InspectedTile =
  | {
      source: string;
      label: string;
      metadata: YamlMapping;
      body: string;
      error: null;
    }
  | {
      source: string;
      label: null;
      metadata: null;
      body: null;
      error: string;
    };

/** What `tiles.inspect` answers: one entry per requested location, in the same order. */
export interface TileInspection {
  tiles: InspectedTile[];
}

/** Reads `tiles`, a list of 1 to 50 non-empty strings, or raises `INVALID_PARAMS`. */
function readTileLocations(params: YamlMapping): string[] {
  const tiles = params.tiles;
  if (!Array.isArray(tiles) || tiles.length === 0) {
    throwInvalidParams(
      INSPECT_METHOD,
      `"tiles" must be a list of 1 to ${MAX_INSPECTED_TILES} tile locations`,
    );
  }
  if (tiles.length > MAX_INSPECTED_TILES) {
    throwInvalidParams(
      INSPECT_METHOD,
      `"tiles" holds at most ${MAX_INSPECTED_TILES} locations, and it holds ${tiles.length}`,
    );
  }
  const locations: string[] = [];
  for (const [index, location] of tiles.entries()) {
    if (typeof location !== "string" || location === "") {
      throwInvalidParams(
        INSPECT_METHOD,
        `"tiles" must hold non-empty strings, and item ${index + 1} is not one`,
      );
    }
    locations.push(location);
  }
  return locations;
}

/** Resolves a tile location against the app's address, or raises `INVALID_PARAMS`. */
function resolveRequestedTile(
  context: ModMethodContext,
  location: string,
): string {
  try {
    const source = resolveLocation(location, context.fetchOptions.baseUrl);
    return source.href;
  } catch (error) {
    throwInvalidParams(INSPECT_METHOD, describeEngineError(error));
  }
}

/**
 * Checks that the requesting mod may reach the tile at `source`: a stored
 * tile needs nothing, any other a granted `open` permission for its origin.
 * Runs before any request, so a mod without the grant cannot make the
 * engine fetch a URL.
 */
function checkTileAccess(context: ModMethodContext, source: string): void {
  if (new URL(source).protocol === BROWSER_FILE_PROTOCOL) {
    return;
  }
  const denial = checkOpenGrant(context.grants, source, "tiles");
  if (denial !== null) {
    throw new ModMethodError(PERMISSION_DENIED, denial);
  }
}

/** A read tile as an inspected one, or a tile that failed with its message. */
function buildInspectedTile(
  requestedSource: string,
  result: TileLoadResult,
): InspectedTile {
  if (result.kind === "failed") {
    const failedTile: InspectedTile = {
      source: requestedSource,
      label: null,
      metadata: null,
      body: null,
      error: result.message,
    };
    return failedTile;
  }
  const resolvedTile = resolveTilePaths(result.tile);
  const inspectedTile: InspectedTile = {
    source: resolvedTile.source,
    label: readTileLabel(resolvedTile),
    metadata: resolvedTile.metadata,
    body: resolvedTile.body,
    error: null,
  };
  return inspectedTile;
}

/**
 * `tiles.inspect { tiles }`: reads each tile, at most 6 at a time, without
 * mounting a mod, and answers `{ tiles }` in the requested order. Picked
 * files are never given, so a mod cannot read the user's files through it.
 */
async function inspectRequestedTiles(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<TileInspection> {
  const sources: string[] = [];
  for (const location of readTileLocations(params)) {
    sources.push(resolveRequestedTile(context, location));
  }
  for (const source of sources) {
    checkTileAccess(context, source);
  }
  const loadOptions: FileFetchOptions = {
    fetch: context.fetchOptions.fetch,
    browserFiles: context.fetchOptions.browserFiles,
  };
  const results = await loadTileBatch(sources, loadOptions);
  const tiles: InspectedTile[] = [];
  for (const [index, result] of results.entries()) {
    tiles.push(buildInspectedTile(sources[index], result));
  }
  const inspection: TileInspection = { tiles };
  return inspection;
}

/** The `tiles.*` requests: what the engine does with the mod's tiles, and reading tiles by address. */
export const TILES_METHODS: ModMethodTable = {
  "tiles.inspect": inspectRequestedTiles,
  "tiles.renderBody": renderTileBodyForMod,
};
