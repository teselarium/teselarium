/**
 * Default mod: shows the metadata of the mod named by the `target`
 * parameter, runs it, and checks it.
 *
 * Like the other default mods, it is built from the default mods' shared
 * interface (default_mods/ui/): a header card with the actions, then cards
 * of data lists. Its look comes from the theme and those parts, and its own
 * CSS sets layout only.
 */

import type { ModContext, ModEngine, ModInspection } from "../../mod_api.d.ts";
import { describeError } from "./error_messages.ts";
import { buildErrorAlert, buildStatusMessage } from "../../ui/alerts.ts";
import { renderMessagePage } from "../../ui/page_header.ts";
import { addViewerStyle, renderInspection } from "./viewer_page.ts";
import type { ViewerView } from "./viewer_view.ts";

function buildViewerView(
  engine: ModEngine,
  context: ModContext,
  inspection: ModInspection,
): ViewerView {
  const view: ViewerView = {
    engine,
    apiVersion: context.api.version,
    inspection,
    collectionInput: null,
    messages: document.createElement("div"),
  };
  return view;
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
      buildStatusMessage("No mod was given."),
    );
    return;
  }
  let inspection: ModInspection;
  try {
    inspection = await engine.request("mods.inspect", { mod: target });
  } catch (error) {
    renderMessagePage(context.mod.title, buildErrorAlert(describeError(error)));
    return;
  }
  renderInspection(buildViewerView(engine, context, inspection));
}
