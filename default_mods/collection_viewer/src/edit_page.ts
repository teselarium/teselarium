import {
  buildDraftEditor,
  openDraftEditor,
  refreshEditorForm,
} from "../../ui/draft_editor.ts";
import type { DraftEditor } from "../../ui/draft_editor.ts";
import type {
  CollectionDraftValidation,
  InspectedTile,
} from "../../mod_api.d.ts";
import { readTilesInBatches } from "../../ui/tile_reading.ts";
import { renderCollectionForm } from "./edit_form.ts";
import type {
  CollectionEditStart,
  CollectionEditView,
  CollectionValidation,
} from "./edit_view.ts";
import { describeError } from "./error_messages.ts";
import type { ViewerView } from "./viewer_view.ts";

function validateCollectionDraft(
  editor: DraftEditor<CollectionValidation>,
): Promise<CollectionValidation> {
  const content = editor.content;
  const params =
    editor.address === null
      ? { content }
      : { content, collection: editor.address };
  return editor.engine
    .request("collections.validate", params)
    .then(addValidatedContent.bind(undefined, content));
}

function addValidatedContent(
  content: string,
  validation: CollectionDraftValidation,
): CollectionValidation {
  const withContent: CollectionValidation = {
    ...validation,
    validatedContent: content,
  };
  return withContent;
}

/** The number of tiles a draft lists, as the save bar says it, such as "3 tiles". */
function describeTileCount(validation: CollectionValidation): string {
  const count = validation.draft?.tiles.length ?? 0;
  return count === 1 ? "1 tile" : `${count} tiles`;
}

function recordLabels(
  view: CollectionEditView,
  _readTiles: InspectedTile[],
  _batch: string[],
  batchTiles: InspectedTile[],
): boolean {
  for (const tile of batchTiles) {
    if (tile.error === null) {
      view.labels.set(tile.source, tile.label);
    }
  }
  return true;
}

/** Reads the labels of the draft's tiles not read yet, then draws the form again with them. */
async function readMissingLabels(
  view: CollectionEditView,
  validation: CollectionValidation,
): Promise<void> {
  const missing: string[] = [];
  for (const tile of validation.draft?.tiles ?? []) {
    if (tile.source !== null && !view.labels.has(tile.source)) {
      missing.push(tile.source);
    }
  }
  if (missing.length === 0) {
    return;
  }
  await readTilesInBatches(
    view.editor.engine,
    missing,
    recordLabels.bind(undefined, view),
  );
  refreshEditorForm(view.editor);
}

function followValidation(
  view: CollectionEditView,
  validation: CollectionValidation,
): void {
  view.editor.nodes.status.textContent = describeTileCount(validation);
  void readMissingLabels(view, validation);
}

function buildEditView(
  viewer: ViewerView,
  start: CollectionEditStart,
): CollectionEditView {
  const editor = buildDraftEditor<CollectionValidation>(viewer.engine, {
    entryKind: "collection",
    heading: start.heading,
    content: start.content,
    address: start.address,
    copiedFrom: start.copiedFrom,
    storageKey: start.storageKey,
    sourceLabel: "YAML",
    sourceName: "Collection file",
    onLeave: start.onLeave,
    onSaved: start.onSaved,
    describeError,
  });
  const view: CollectionEditView = {
    viewer,
    editor,
    tiles: [],
    tilesContent: null,
    labels: new Map(),
    edits: Promise.resolve(),
    isPicking: false,
  };
  editor.validate = validateCollectionDraft;
  editor.renderForm = renderCollectionForm.bind(undefined, view);
  editor.followValidation = followValidation.bind(undefined, view);
  return view;
}

/**
 * Edit mode of a collection, on the shared editor (`ui/draft_editor.ts`):
 * the "Form" and "YAML" tabs, and the tile count in the save bar. The form
 * sends its changes with `collections.edit` and shows the fields
 * `collections.validate` reads.
 */
export async function showCollectionEditMode(
  viewer: ViewerView,
  start: CollectionEditStart,
): Promise<void> {
  const view = buildEditView(viewer, start);
  await openDraftEditor(view.editor);
}
