import type {
  ModEngine,
  MosaicDraftEdits,
  MosaicDraftValidation,
} from "../../mod_api.d.ts";
import { renderForm } from "./edit_form.ts";
import type { EditStart, EditView } from "./edit_view.ts";
import { describeError } from "./error_messages.ts";
import {
  buildDraftEditor,
  changeDraftContent,
  openDraftEditor,
  refreshEditorForm,
  showEditorError,
} from "../../ui/draft_editor.ts";
import type { DraftEditor } from "../../ui/draft_editor.ts";

/** A default mod name, which `mods.inspect` resolves itself. */
const DEFAULT_MOD_NAME = /^[a-z][a-z0-9_]*$/;

/** The mod reference `mods.inspect` reads the default config with, or `null` when there is none to read. */
function readModReference(view: EditView): string | null {
  const mod = view.editor.validation?.draft?.mod ?? null;
  if (mod === null || mod === "") {
    return null;
  }
  if (DEFAULT_MOD_NAME.test(mod) || URL.canParse(mod)) {
    return mod;
  }
  if (view.editor.address === null) {
    return null;
  }
  return new URL(mod, view.editor.address).href;
}

async function readDefaultConfig(
  view: EditView,
  reference: string,
): Promise<void> {
  try {
    const inspection = await view.editor.engine.request("mods.inspect", {
      mod: reference,
    });
    view.defaultConfig = {
      reference,
      config: inspection.config,
      isLoaded: true,
    };
  } catch {
    view.defaultConfig = { reference, config: null, isLoaded: true };
  }
  refreshEditorForm(view.editor);
}

/** Reads the mod's default config again when the draft names another mod. */
function followDefaultConfig(view: EditView): void {
  const reference = readModReference(view);
  if (reference === null) {
    view.defaultConfig = null;
    return;
  }
  if (view.defaultConfig?.reference === reference) {
    return;
  }
  view.defaultConfig = { reference, config: null, isLoaded: false };
  void readDefaultConfig(view, reference);
}

function describeTileCount(validation: MosaicDraftValidation): string {
  if (validation.tiles !== null) {
    return `${validation.tiles.matching} of ${validation.tiles.total} tiles match`;
  }
  if (validation.draft?.collection === null) {
    return "No collection: the mod gets no tiles.";
  }
  return "Count unavailable";
}

/** The tile count in the save bar, and the mod's default config for the form. */
function followValidation(
  view: EditView,
  validation: MosaicDraftValidation,
): void {
  view.editor.nodes.status.textContent = describeTileCount(validation);
  followDefaultConfig(view);
}

function validateMosaicDraft(
  editor: DraftEditor<MosaicDraftValidation>,
): Promise<MosaicDraftValidation> {
  const content = editor.content;
  const params =
    editor.address === null ? { content } : { content, mosaic: editor.address };
  return editor.engine.request("mosaics.validate", params);
}

async function applyEdits(
  view: EditView,
  edits: MosaicDraftEdits,
): Promise<void> {
  const editor = view.editor;
  editor.nodes.messages.replaceChildren();
  try {
    const result = await editor.engine.request("mosaics.edit", {
      content: editor.content,
      edits,
    });
    changeDraftContent(editor, result.content);
  } catch (error) {
    showEditorError(editor, error);
  }
}

function sendEditsOf(view: EditView, edits: MosaicDraftEdits): void {
  void applyEdits(view, edits);
}

function ignoreEdits(): void {
  // Replaced once the view is built.
}

function buildEditView(engine: ModEngine, start: EditStart): EditView {
  const editor = buildDraftEditor<MosaicDraftValidation>(engine, {
    entryKind: "mosaic",
    heading: start.heading,
    content: start.content,
    address: start.address,
    copiedFrom: start.copiedFrom,
    storageKey: start.storageKey,
    sourceLabel: "YAML",
    sourceName: "Mosaic file",
    onLeave: start.onLeave,
    onSaved: start.onSaved,
    describeError,
  });
  const view: EditView = {
    editor,
    defaultConfig: null,
    sendEdits: ignoreEdits,
  };
  view.sendEdits = sendEditsOf.bind(undefined, view);
  editor.validate = validateMosaicDraft;
  editor.renderForm = renderForm.bind(undefined, view);
  editor.followValidation = followValidation.bind(undefined, view);
  return view;
}

/**
 * Edit mode of a mosaic, on the shared editor (`ui/draft_editor.ts`): the
 * "Form" and "YAML" tabs, and the tile count in the save bar. The form sends
 * its changes with `mosaics.edit` and shows the fields `mosaics.validate`
 * reads.
 */
export async function showEditMode(
  engine: ModEngine,
  start: EditStart,
): Promise<void> {
  const view = buildEditView(engine, start);
  await openDraftEditor(view.editor);
}
