import type {
  DraftStart,
  ModEngine,
  MosaicDraftEdits,
  MosaicInspection,
  MosaicShowLine,
} from "../../mod_api.d.ts";
import { buildDraftKey } from "../../ui/kept_draft.ts";
import type { DraftKind } from "../../ui/kept_draft.ts";
import { showEditMode } from "./edit_page.ts";
import type { EditStart } from "./edit_view.ts";
import { describeError } from "./error_messages.ts";
import { buildErrorAlert, buildStatusMessage } from "../../ui/alerts.ts";
import { renderMessagePage } from "../../ui/page_header.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The scheme of the mosaics stored in this browser, the only ones edit mode saves over. */
const BROWSER_FILE_PROTOCOL = "teselarium-browser:";

/** What the viewer says when `mode=edit` names a mosaic that is not stored in this browser. */
export const ONLY_STORED_MESSAGE =
  'Only mosaics stored in this browser can be edited. Use "Edit a copy" to save a copy of your own.';

/** Whether the viewed mosaic is stored in this browser: its address, and an inspection that succeeded. */
export function isStoredMosaic(inspection: MosaicInspection): boolean {
  return new URL(inspection.source).protocol === BROWSER_FILE_PROTOCOL;
}

/** A saved stored mosaic: inspected anew and shown in view mode. */
function showSavedMosaic(view: ViewerView): Promise<void> {
  return view.onUpdated();
}

/** A saved copy or new mosaic: the viewer replaces its own sandbox with the viewer of the saved mosaic. */
async function openSavedMosaic(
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

/**
 * Edit mode for the viewed mosaic, with the draft `mosaics.draft` starts:
 * `"edit"` saves over the stored mosaic, `"copy"` saves a copy, whose
 * references the engine made absolute. Leaving it shows the mosaic in view
 * mode again.
 */
export async function startViewerEditing(
  view: ViewerView,
  kind: Exclude<DraftKind, "new">,
): Promise<void> {
  const inspection = view.inspection;
  let draft: DraftStart;
  try {
    draft = await view.engine.request("mosaics.draft", {
      mode: kind,
      mosaic: inspection.source,
    });
  } catch (error) {
    view.messages.replaceChildren(buildErrorAlert(describeError(error)));
    return;
  }
  const start: EditStart = {
    kind,
    heading:
      kind === "edit"
        ? `Edit "${inspection.title}"`
        : `Copy of "${inspection.title}"`,
    content: draft.content,
    address: draft.entry,
    copiedFrom: draft.copiedFrom,
    storageKey: buildDraftKey(kind, inspection.source),
    onLeave: view.onShow,
    onSaved:
      kind === "edit"
        ? showSavedMosaic.bind(undefined, view)
        : openSavedMosaic.bind(undefined, view.engine, view.viewerSource),
  };
  await showEditMode(view.engine, start);
}

/** The `show` lines of the mosaic a combination was opened with as `sites`, or none when it cannot be inspected. */
async function readSitesLines(
  engine: ModEngine,
  sites: string | undefined,
): Promise<MosaicShowLine[]> {
  const lines: MosaicShowLine[] = [];
  if (sites === undefined || sites === "") {
    return lines;
  }
  const inspection = await engine.request("mosaics.inspect", { mosaic: sites });
  for (const permission of [
    ...inspection.permissions.granted,
    ...inspection.permissions.denied,
  ]) {
    lines.push({ host: permission.host, reason: permission.reason });
  }
  return lines;
}

/** The parameters of `mode=new`: the combination's mod, collection and sites. */
export interface NewMosaicParams {
  mod: string;
  collection: string | undefined;
  sites: string | undefined;
}

/** The combination's collection, or `null` for "None". */
function readDraftCollection(params: NewMosaicParams): string | null {
  if (params.collection === undefined || params.collection === "") {
    return null;
  }
  return params.collection;
}

/**
 * The combination's name, as the stage bar gives it: `<mod> + <collection>`
 * with their titles, or the mod's title alone without a collection. `null`
 * when either cannot be inspected.
 */
async function readCombinationTitle(
  engine: ModEngine,
  mod: string,
  collection: string | null,
): Promise<string | null> {
  try {
    const modInspection = await engine.request("mods.inspect", { mod });
    if (collection === null) {
      return modInspection.title;
    }
    const collectionInspection = await engine.request("collections.inspect", {
      collection,
    });
    const title = `${modInspection.title} + ${collectionInspection.title}`;
    return title;
  } catch {
    return null;
  }
}

function showNothingSaved(title: string): Promise<void> {
  renderMessagePage(title, buildStatusMessage("The new mosaic was not saved."));
  return Promise.resolve();
}

/**
 * Edit mode for a new mosaic from a combination (`mode=new`): the first
 * text of `mosaics.draft`, which `mosaics.edit` fills, titled after
 * the combination, or "Untitled mosaic" when its titles cannot be read, with
 * its mod, its collection or none, and the `show` lines of its `sites`
 * mosaic, if any.
 */
export async function startNewMosaic(
  engine: ModEngine,
  viewerSource: string,
  title: string,
  params: NewMosaicParams,
): Promise<void> {
  const collection = readDraftCollection(params);
  const edits: MosaicDraftEdits = { mod: params.mod };
  if (collection !== null) {
    edits.collection = collection;
  }
  const combinationTitle = await readCombinationTitle(
    engine,
    params.mod,
    collection,
  );
  if (combinationTitle !== null) {
    edits.title = combinationTitle;
  }
  let content: string;
  try {
    const show = await readSitesLines(engine, params.sites);
    if (show.length > 0) {
      edits.show = show;
    }
    const draft = await engine.request("mosaics.draft", { mode: "new" });
    const result = await engine.request("mosaics.edit", {
      content: draft.content,
      edits,
    });
    content = result.content;
  } catch (error) {
    renderMessagePage(title, buildErrorAlert(describeError(error)));
    return;
  }
  await showEditMode(engine, {
    kind: "new",
    heading: "New mosaic",
    content,
    address: null,
    copiedFrom: null,
    storageKey: buildDraftKey("new", params.mod, params.collection ?? null),
    onLeave: showNothingSaved.bind(undefined, title),
    onSaved: openSavedMosaic.bind(undefined, engine, viewerSource),
  });
}
