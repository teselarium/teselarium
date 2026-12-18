import type { DraftStart, ModEngine } from "../../mod_api.d.ts";
import { buildErrorAlert } from "../../ui/alerts.ts";
import { buildDraftKey } from "../../ui/kept_draft.ts";
import { showCollectionEditMode } from "./edit_page.ts";
import type { CollectionEditStart } from "./edit_view.ts";
import { describeError } from "./error_messages.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The scheme of the collections stored in this browser, the only ones edit mode saves over. */
const BROWSER_FILE_PROTOCOL = "teselarium-browser:";

/** The kinds of edit mode the viewer starts: a stored collection, or a copy of any. */
export type CollectionEditKind = "edit" | "copy";

/** What the viewer says when `mode=edit` names a collection that is not stored in this browser. */
export const ONLY_STORED_MESSAGE =
  'Only collections stored in this browser can be edited. Use "Edit a copy" to save a copy of your own.';

/** Whether the viewed collection is stored in this browser: its address, and an inspection that succeeded. */
export function isStoredCollection(view: ViewerView): boolean {
  return new URL(view.inspection.source).protocol === BROWSER_FILE_PROTOCOL;
}

/** A saved copy: the viewer replaces its own sandbox with the viewer of the saved collection. */
async function openSavedCollection(
  engine: ModEngine,
  viewerSource: string,
  address: string,
): Promise<void> {
  try {
    await engine.request("mods.open", {
      mod: viewerSource,
      params: { target: address },
      replace: true,
    });
  } catch (error) {
    document.body.append(buildErrorAlert(describeError(error)));
  }
}

function buildEditStart(
  view: ViewerView,
  kind: CollectionEditKind,
  draft: DraftStart,
): CollectionEditStart {
  const title = view.inspection.title;
  const start: CollectionEditStart = {
    heading: kind === "edit" ? `Edit "${title}"` : `Copy of "${title}"`,
    content: draft.content,
    address: draft.entry,
    copiedFrom: draft.copiedFrom,
    storageKey: buildDraftKey(kind, view.inspection.source),
    onLeave: view.onShow,
    onSaved:
      kind === "edit"
        ? view.onUpdated
        : openSavedCollection.bind(undefined, view.engine, view.viewerSource),
  };
  return start;
}

/**
 * Edit mode for the viewed collection, with the draft `collections.draft`
 * starts: `"edit"` saves over the stored collection, `"copy"` saves a copy,
 * whose tile paths the engine made absolute. Leaving it shows the collection
 * in view mode again.
 */
export async function startCollectionEditing(
  view: ViewerView,
  kind: CollectionEditKind,
): Promise<void> {
  let draft: DraftStart;
  try {
    draft = await view.engine.request("collections.draft", {
      mode: kind,
      collection: view.inspection.source,
    });
  } catch (error) {
    view.messages.replaceChildren(buildErrorAlert(describeError(error)));
    return;
  }
  await showCollectionEditMode(view, buildEditStart(view, kind, draft));
}
