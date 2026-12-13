/**
 * Default mod: shows the tile collection named by the `target` parameter,
 * from `collections.inspect`: its name, description, source, entry issues
 * and tiles, which it never requests. Selecting a tile opens it in the tile
 * viewer, with the collection as `from`. For a collection the user added,
 * "Where it comes from" says where it came from, with "Update from file…",
 * "Export" and "Remove" for a stored one, "Remove" for a remote one.
 *
 * Like the other default mods, it is built from the default mods' shared
 * interface (default_mods/ui/): a header card, then the tiles in a stacking
 * table. Its look comes from the theme and those parts, and its own CSS sets
 * layout only.
 */

import type { ModContext, ModEngine } from "../../mod_api.d.ts";
import {
  buildErrorAlert,
  buildMessageRegion,
  buildStatusMessage,
} from "../../ui/alerts.ts";
import { renderMessagePage } from "../../ui/page_header.ts";
import {
  addViewerStyle,
  renderCollection,
  renderLoading,
} from "./viewer_page.ts";
import {
  readUserCollection,
  showUserCollection,
} from "./user_collection_section.ts";
import { inspectTarget } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The mod a selected tile opens in when the config names none. */
const DEFAULT_TILE_VIEWER = "tile_viewer";

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default async function mount(
  engine: ModEngine,
  context: ModContext,
): Promise<void> {
  addViewerStyle();
  const target = context.params.target;
  if (typeof target !== "string" || target === "") {
    renderMessagePage(
      context.mod.title,
      buildStatusMessage("No collection was given."),
    );
    return;
  }
  renderLoading(context.mod.title);
  const reading = await inspectTarget(engine, target);
  if (reading.inspection === null) {
    renderMessagePage(context.mod.title, buildErrorAlert(reading.error));
    return;
  }
  const view: ViewerView = {
    engine,
    tileViewer: String(context.config.tile_viewer ?? DEFAULT_TILE_VIEWER),
    target,
    inspection: reading.inspection,
    messages: document.createElement("div"),
    userEntry: document.createElement("div"),
    status: buildMessageRegion(),
  };
  renderCollection(view, reading.inspection);
  engine.on("catalog.changed", showUserCollection.bind(undefined, view));
  await readUserCollection(view);
}
