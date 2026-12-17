/**
 * Default mod: shows the first tile it receives, with its heading, its
 * source, its metadata and its body. Its collection is the one it was opened
 * with (`context.collection`), or else the `from` parameter, the address of
 * a collection. When that collection lists the tile, it also shows the
 * tile's place in it, with Previous and Next, which replace the viewer with
 * the neighbouring tile. Links to tiles, in the metadata or the body, open in
 * a new viewer. For a tile the user added, "Where it comes from" offers
 * "Export" and "Remove" (only "Remove" for one added by URL).
 *
 * It keeps its single card: the theme's base stylesheet draws an `<article>`
 * as a card and a `<dl>` as a list of details, and its messages come from
 * the default mods' shared interface (default_mods/ui/). Its own CSS sets
 * layout only.
 */

import type { ModContext, ModEngine, ModYamlMapping } from "../../mod_api.d.ts";
import { readCollectionPlace } from "./collection_place.ts";
import { buildMessageRegion, buildStatusMessage } from "../../ui/alerts.ts";
import { renderMessagePage } from "../../ui/page_header.ts";
import { watchTileLinks } from "./tile_links.ts";
import { readUserTile, showUserTile } from "./user_tile_section.ts";
import { addViewerStyle, renderTile } from "./viewer_page.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The mod a linked or a neighbouring tile opens in when the config names none. */
const DEFAULT_TILE_VIEWER = "tile_viewer";

/** The mod the collection's title opens when the config names none. */
const DEFAULT_COLLECTION_VIEWER = "collection_viewer";

function readConfigText(
  config: ModYamlMapping,
  key: string,
  fallback: string,
): string {
  const value = config[key];
  return typeof value === "string" && value !== "" ? value : fallback;
}

/** The `from` parameter, or `null` when it is missing or empty. */
function readFrom(params: Record<string, string>): string | null {
  const from = params.from;
  return typeof from === "string" && from !== "" ? from : null;
}

/**
 * The viewer's collection: the one it was opened with, or else `from`, or
 * `null` without either. A `from` next to an opening collection is stale,
 * such as one kept when another collection is chosen in the stage bar.
 */
function readViewerCollection(context: ModContext): string | null {
  if (context.collection !== null) {
    return context.collection.source;
  }
  return readFrom(context.params);
}

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default async function mount(
  engine: ModEngine,
  context: ModContext,
): Promise<void> {
  addViewerStyle();
  const tile = context.tiles[0];
  if (tile === undefined) {
    renderMessagePage(
      context.mod.title,
      buildStatusMessage("No tile was given."),
    );
    return;
  }
  const view: ViewerView = {
    engine,
    tileViewer: readConfigText(
      context.config,
      "tile_viewer",
      DEFAULT_TILE_VIEWER,
    ),
    collectionViewer: readConfigText(
      context.config,
      "collection_viewer",
      DEFAULT_COLLECTION_VIEWER,
    ),
    tile,
    collection: readViewerCollection(context),
    collectionTiles: [],
    errors: buildMessageRegion(),
    messages: document.createElement("div"),
    userEntry: document.createElement("div"),
  };
  const card = renderTile(view);
  card.after(view.messages, view.userEntry);
  watchTileLinks(view);
  engine.on("catalog.changed", showUserTile.bind(undefined, view));
  const place = await readCollectionPlace(view);
  if (place !== null) {
    card.before(place);
  }
  await readUserTile(view);
}
