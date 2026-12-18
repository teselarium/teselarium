/**
 * Default mod: shows the tile collection named by the `target` parameter,
 * from `collections.inspect`: its name, description, source, entry issues
 * and tiles, which it never requests. Selecting a tile opens it in the tile
 * viewer, with the collection as `from`. For a collection the user added,
 * "Where it comes from" says where it came from, with "Update from file…",
 * "Export", "History…" and "Remove" for a stored one, "Remove" for a remote
 * one. "Edit", for a stored collection, and "Edit a copy", for any other,
 * open edit mode, as the `mode` parameter, `edit` or `copy`, does.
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
  isStoredCollection,
  ONLY_STORED_MESSAGE,
  startCollectionEditing,
} from "./edit_start.ts";
import {
  readUserCollection,
  showCollectionAnew,
  showUserCollection,
} from "./user_collection_section.ts";
import { inspectTarget } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The mod a selected tile opens in when the config names none. */
const DEFAULT_TILE_VIEWER = "tile_viewer";

/** The values of the `mode` parameter. */
const EDIT_MODES = ["edit", "copy"];

/** The collection in view mode, as it is, with its section. */
async function showCollection(view: ViewerView): Promise<void> {
  renderCollection(view, view.inspection);
  await readUserCollection(view);
}

async function showWithAlert(view: ViewerView, message: string): Promise<void> {
  await showCollection(view);
  view.messages.replaceChildren(buildErrorAlert(message));
}

/** Starts the viewer in the mode of its `mode` parameter, or in view mode without one. */
function startInMode(
  view: ViewerView,
  mode: string | undefined,
): Promise<void> {
  if (mode === undefined || mode === "") {
    return showCollection(view);
  }
  if (mode === "copy") {
    return startCollectionEditing(view, "copy");
  }
  if (mode === "edit") {
    if (isStoredCollection(view)) {
      return startCollectionEditing(view, "edit");
    }
    return showWithAlert(view, ONLY_STORED_MESSAGE);
  }
  return showWithAlert(
    view,
    `The mode "${mode}" is not one of ${EDIT_MODES.join(", ")}.`,
  );
}

async function noUpdate(): Promise<void> {
  // Replaced once the view is built.
}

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
    viewerSource: context.mod.source,
    tileViewer: String(context.config.tile_viewer ?? DEFAULT_TILE_VIEWER),
    target,
    inspection: reading.inspection,
    messages: document.createElement("div"),
    userEntry: document.createElement("div"),
    status: buildMessageRegion(),
    onShow: noUpdate,
    onUpdated: noUpdate,
  };
  view.onShow = showCollection.bind(undefined, view);
  view.onUpdated = showCollectionAnew.bind(undefined, view);
  engine.on("catalog.changed", showUserCollection.bind(undefined, view));
  await startInMode(view, context.params.mode);
}
