/**
 * Default mod: shows the metadata of the mod named by the `target`
 * parameter, runs it, and checks it. For a mod the user added, "Where it
 * comes from" says where it came from, with "Update from folder…", "Export"
 * and "Remove" for a stored one, "Remove" for a remote one.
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
import { readUserMod, showUserMod } from "./user_mod_section.ts";
import { addViewerStyle, renderInspection } from "./viewer_page.ts";
import type { ViewerView } from "./viewer_view.ts";

function buildViewerView(
  engine: ModEngine,
  context: ModContext,
  target: string,
  inspection: ModInspection,
): ViewerView {
  const view: ViewerView = {
    engine,
    apiVersion: context.api.version,
    target,
    inspection,
    collectionInput: null,
    messages: document.createElement("div"),
    userEntry: document.createElement("div"),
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
  const view = buildViewerView(engine, context, target, inspection);
  renderInspection(view);
  engine.on("catalog.changed", showUserMod.bind(undefined, view));
  await readUserMod(view);
}
