import type { CollectionInspection, ModEngine } from "../../mod_api.d.ts";
import { buildErrorAlert } from "../../ui/alerts.ts";
import { describeError } from "./error_messages.ts";

/**
 * What the viewer shows and opens tiles with: the engine, the viewer's own
 * source, which a saved copy reopens, the tile viewer's mod reference, the
 * target parameter and its inspection, the messages under the header (a
 * user collection's removal or a refused request), the place of "Where it
 * comes from", and the status region for errors from opening a tile.
 * Mutable: an update inspects the target anew.
 */
export interface ViewerView {
  engine: ModEngine;
  viewerSource: string;
  tileViewer: string;
  target: string;
  inspection: CollectionInspection;
  messages: HTMLElement;
  userEntry: HTMLElement;
  status: HTMLElement;
  /** Shows the collection in view mode again, as it is. */
  onShow: () => Promise<void>;
  /** Inspects the collection anew and shows it in view mode. */
  onUpdated: () => Promise<void>;
}

function showOpenError(view: ViewerView, error: unknown): void {
  view.status.textContent = describeError(error);
}

/** Shows a refused user catalog request in the messages, as an alert. */
export function showError(view: ViewerView, error: unknown): void {
  view.messages.replaceChildren(buildErrorAlert(describeError(error)));
}

/** Opens the tile viewer for a tile of the collection, with the collection's source as `from`. */
export function openTile(
  view: ViewerView,
  collectionSource: string,
  tileSource: string,
): void {
  view.status.textContent = "";
  const request = view.engine.request("mods.open", {
    mod: view.tileViewer,
    tile: tileSource,
    params: { from: collectionSource },
  });
  request.catch(showOpenError.bind(undefined, view));
}

/** The viewer's target: its inspection, or why it cannot be inspected. */
export type TargetReading =
  | { inspection: CollectionInspection; error: null }
  | { inspection: null; error: string };

/** Inspects the target collection. Its tiles are never requested. */
export async function inspectTarget(
  engine: ModEngine,
  target: string,
): Promise<TargetReading> {
  try {
    const inspection = await engine.request("collections.inspect", {
      collection: target,
    });
    const reading: TargetReading = { inspection, error: null };
    return reading;
  } catch (error) {
    const failedReading: TargetReading = {
      inspection: null,
      error: describeError(error),
    };
    return failedReading;
  }
}
