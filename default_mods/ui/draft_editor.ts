import type { ModEngine } from "../mod_api.d.ts";
import { buildErrorAlert, buildStatusMessage } from "./alerts.ts";
import {
  buildEditTabs,
  listenToEditTabs,
  selectEditTab,
  setFormReadable,
} from "./edit_tabs.ts";
import type { EditTab, EditTabs } from "./edit_tabs.ts";
import {
  buildKeptDraftOffer,
  dropDraft,
  keepDraft,
  readKeptDraft,
} from "./kept_draft.ts";
import { buildSaveBar, buildSaveButton } from "./save_bar.ts";
import {
  buildProblemList,
  buildSourceText,
  describeProblem,
  renderProblems,
} from "./source_tab.ts";
import type { SourceProblem } from "./source_tab.ts";

// An editor's edit mode, which the mosaic viewer and the collection viewer
// share: the draft's text, its debounced validation, the kept draft, the
// Form and source tabs, the problems and the save bar. Each editor gives its
// own validation request and draws its own form.

/** How long an editor waits after the user stops typing before it validates the draft. */
export const VALIDATION_DELAY_MS = 500;

/** The kinds of entry an editor saves with `userCatalog.save`. */
export type DraftEntryKind = "mosaic" | "collection";

/** What a validation request answers, as the editor reads it: `draft` is `null` when the text cannot be read. */
export interface DraftValidationAnswer {
  errors: SourceProblem[];
  warnings: SourceProblem[];
  draft: unknown;
}

/** Where edit mode starts: what it edits, its first text, and what leaving and saving do. */
export interface DraftEditorStart {
  entryKind: DraftEntryKind;
  /** The page's heading, such as `Edit "Shown mosaic"`. */
  heading: string;
  content: string;
  /** The stored entry it saves over, or `null` for a copy or a new entry. */
  address: string | null;
  /** For a copy, the address of the entry it copies, or `null`. */
  copiedFrom: string | null;
  storageKey: string;
  /** The source tab's label, such as "YAML". */
  sourceLabel: string;
  /** The source textarea's accessible name, such as "Mosaic file". */
  sourceName: string;
  /** Leaves edit mode without saving. */
  onLeave: () => Promise<void>;
  /** Shows the saved entry, at its address. */
  onSaved: (address: string) => Promise<void>;
  describeError: (error: unknown) => string;
}

/** The parts of the edit page that change. */
export interface DraftEditorNodes {
  notice: HTMLElement;
  tabs: EditTabs;
  textarea: HTMLTextAreaElement;
  problems: HTMLElement;
  /** The draft's status in the save bar, which the editor's user fills. */
  status: HTMLElement;
  saveButton: HTMLButtonElement;
  messages: HTMLElement;
}

/** Edit mode: the draft, its latest validation, and the page. Mutable. */
export interface DraftEditor<
  V extends DraftValidationAnswer,
> extends DraftEditorStart {
  engine: ModEngine;
  /** The text edit mode started with: the draft has unsaved changes when it differs. */
  baseContent: string;
  validation: V | null;
  /** The number of the newest validation request: an older answer is ignored. */
  latestValidation: number;
  validationTimer: ReturnType<typeof setTimeout> | null;
  nodes: DraftEditorNodes;
  /** Ctrl+S and Cmd+S, removed when edit mode is left. */
  keyHandler: (event: KeyboardEvent) => void;
  /** Sends the editor's validation request for its content. Set by its user before it opens. */
  validate: (editor: DraftEditor<V>) => Promise<V>;
  /** Draws the Form tab from the latest validation. Set by its user before it opens. */
  renderForm: () => void;
  /** Shows what the editor's user reads from a new validation, after the problems. */
  followValidation: (validation: V) => void;
}

/** Whether the draft differs from the text edit mode started with. */
export function hasUnsavedChanges<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): boolean {
  return editor.content !== editor.baseContent;
}

/** Shows an error of a request in the messages region. */
export function showEditorError<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  error: unknown,
): void {
  editor.nodes.messages.replaceChildren(
    buildErrorAlert(editor.describeError(error)),
  );
}

function isFocusedIn(element: HTMLElement): boolean {
  return element.contains(document.activeElement);
}

/** Draws the form again, unless the user is typing in it: their field keeps its text and its focus. */
export function refreshEditorForm<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  const formPanel = editor.nodes.tabs.formPanel;
  if (!formPanel.hidden && !isFocusedIn(formPanel)) {
    editor.renderForm();
  }
}

function selectTab<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  tab: EditTab,
): void {
  selectEditTab(editor.nodes.tabs, tab);
  if (tab === "form") {
    editor.renderForm();
  } else {
    editor.nodes.textarea.value = editor.content;
  }
}

/** The Form tab is unavailable while the text cannot be read, and says why. */
function followReadability<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  validation: V,
): void {
  const isReadable = validation.draft !== null;
  const reason = validation.errors[0];
  setFormReadable(
    editor.nodes.tabs,
    isReadable,
    reason === undefined ? null : describeProblem(reason),
  );
  if (!isReadable && !editor.nodes.tabs.formPanel.hidden) {
    selectTab(editor, "source");
  }
}

function showValidation<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  validation: V,
): void {
  editor.validation = validation;
  renderProblems(editor.nodes.problems, validation.errors, validation.warnings);
  followReadability(editor, validation);
  editor.followValidation(validation);
  refreshEditorForm(editor);
}

/** Validates the draft. An answer to an older request than the newest is ignored. */
export async function validateDraft<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<void> {
  editor.latestValidation += 1;
  const request = editor.latestValidation;
  try {
    const validation = await editor.validate(editor);
    if (request === editor.latestValidation) {
      showValidation(editor, validation);
    }
  } catch (error) {
    if (request === editor.latestValidation) {
      showEditorError(editor, error);
    }
  }
}

function runScheduledValidation<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  editor.validationTimer = null;
  void validateDraft(editor);
}

/** Validates half a second after the last change, so typing sends one request. */
function scheduleValidation<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  if (editor.validationTimer !== null) {
    clearTimeout(editor.validationTimer);
  }
  editor.validationTimer = setTimeout(
    (runScheduledValidation<V>).bind(undefined, editor),
    VALIDATION_DELAY_MS,
  );
}

/** Replaces the draft's text, keeps it in the viewer's storage, and validates it after the pause. */
export function changeDraftContent<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  content: string,
): void {
  editor.content = content;
  if (editor.nodes.textarea.value !== content) {
    editor.nodes.textarea.value = content;
  }
  if (hasUnsavedChanges(editor)) {
    void keepDraft(editor.engine, editor.storageKey, content);
  } else {
    void dropDraft(editor.engine, editor.storageKey);
  }
  scheduleValidation(editor);
}

function handleTextInput<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  changeDraftContent(editor, editor.nodes.textarea.value);
}

function stopEditing<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  document.removeEventListener("keydown", editor.keyHandler);
  if (editor.validationTimer !== null) {
    clearTimeout(editor.validationTimer);
  }
  editor.latestValidation += 1;
}

function buildSaveParams<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): {
  kind: DraftEntryKind;
  content: string;
  entry?: string;
  copiedFrom?: string;
} {
  const params: {
    kind: DraftEntryKind;
    content: string;
    entry?: string;
    copiedFrom?: string;
  } = { kind: editor.entryKind, content: editor.content };
  if (editor.address !== null) {
    params.entry = editor.address;
  }
  if (editor.copiedFrom !== null) {
    params.copiedFrom = editor.copiedFrom;
  }
  return params;
}

/** Sends `userCatalog.save`. A saved address shows the entry, and `null` keeps edit mode and the draft. */
async function saveDraft<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<void> {
  const saveButton = editor.nodes.saveButton;
  if (saveButton.disabled) {
    return;
  }
  saveButton.disabled = true;
  editor.nodes.messages.replaceChildren();
  try {
    const saved = await editor.engine.request(
      "userCatalog.save",
      buildSaveParams(editor),
    );
    saveButton.disabled = false;
    if (saved !== null) {
      await dropDraft(editor.engine, editor.storageKey);
      stopEditing(editor);
      await editor.onSaved(saved);
    }
  } catch (error) {
    saveButton.disabled = false;
    showEditorError(editor, error);
  }
}

/** Ctrl+S or Cmd+S saves, in the frame, so only while the viewer has the focus. */
function handleSaveKey<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  event: KeyboardEvent,
): void {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
    event.preventDefault();
    void saveDraft(editor);
  }
}

async function confirmDiscard<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<boolean> {
  try {
    const isConfirmed = await editor.engine.request("ui.confirm", {
      message: `Discard your changes to this ${editor.entryKind}?`,
      confirmLabel: "Discard",
      cancelLabel: "Keep editing",
    });
    return isConfirmed === true;
  } catch (error) {
    showEditorError(editor, error);
    return false;
  }
}

/** "Cancel": with unsaved changes, asks first, then drops the kept draft and leaves edit mode. */
async function cancelEditing<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<void> {
  if (hasUnsavedChanges(editor) && !(await confirmDiscard(editor))) {
    return;
  }
  await dropDraft(editor.engine, editor.storageKey);
  stopEditing(editor);
  await editor.onLeave();
}

function restoreKeptDraft<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
  kept: string,
): void {
  editor.nodes.notice.replaceChildren();
  changeDraftContent(editor, kept);
  void validateDraft(editor);
}

function discardKeptDraft<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): void {
  editor.nodes.notice.replaceChildren();
  void dropDraft(editor.engine, editor.storageKey);
}

/** "Restore draft" and "Discard", when a draft of this entry was kept and differs from what edit mode starts with. */
async function offerKeptDraft<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<void> {
  const kept = await readKeptDraft(editor.engine, editor.storageKey);
  if (kept === null || kept === editor.baseContent) {
    return;
  }
  editor.nodes.notice.replaceChildren(
    ...buildKeptDraftOffer({
      entryName: editor.entryKind,
      handleRestore: (restoreKeptDraft<V>).bind(undefined, editor, kept),
      handleDiscard: (discardKeptDraft<V>).bind(undefined, editor),
    }),
  );
}

function ignoreValidation(): void {
  // An editor that reads nothing more from its validations.
}

function drawNothing(): void {
  // Replaced by the editor's user before the editor opens.
}

function refuseValidation(): Promise<never> {
  return Promise.reject(
    new Error("The editor was opened before its validation was set"),
  );
}

function ignoreKey(): void {
  // Replaced once the editor is built.
}

function buildNodes(start: DraftEditorStart): DraftEditorNodes {
  const nodes: DraftEditorNodes = {
    notice: document.createElement("div"),
    tabs: buildEditTabs(start.sourceLabel),
    textarea: buildSourceText(start.sourceName),
    problems: buildProblemList(),
    status: document.createElement("output"),
    saveButton: buildSaveButton(),
    messages: document.createElement("div"),
  };
  return nodes;
}

/**
 * An editor for `start`, not shown yet. Its user sets `validate`,
 * `renderForm` and, if it reads more from each validation,
 * `followValidation`, then opens it with `openDraftEditor`. The save bar's
 * status is an `<output>`, whose implicit `status` role announces each
 * change, without the boxed look the base stylesheet gives `role="status"`.
 */
export function buildDraftEditor<V extends DraftValidationAnswer>(
  engine: ModEngine,
  start: DraftEditorStart,
): DraftEditor<V> {
  const editor: DraftEditor<V> = {
    ...start,
    engine,
    baseContent: start.content,
    validation: null,
    latestValidation: 0,
    validationTimer: null,
    nodes: buildNodes(start),
    keyHandler: ignoreKey,
    validate: refuseValidation,
    renderForm: drawNothing,
    followValidation: ignoreValidation,
  };
  editor.keyHandler = (handleSaveKey<V>).bind(undefined, editor);
  return editor;
}

/**
 * Edit mode: the heading, a kept draft's notice, the "Form" and source
 * tabs, the problems of the latest validation and the messages, then the
 * save bar, the page's last element: the status, "Save" (the page's one
 * primary action) and "Cancel". The source text is the draft: the form
 * sends its changes with its edit request and shows the fields its
 * validation reads. Resolves once the kept draft is offered and the draft
 * validated.
 */
export async function openDraftEditor<V extends DraftValidationAnswer>(
  editor: DraftEditor<V>,
): Promise<void> {
  const tabs = editor.nodes.tabs;
  listenToEditTabs(tabs, (selectTab<V>).bind(undefined, editor));
  tabs.sourcePanel.append(editor.nodes.textarea);
  tabs.formPanel.append(buildStatusMessage("Reading the draft…"));
  const heading = document.createElement("h1");
  heading.textContent = editor.heading;
  editor.nodes.textarea.value = editor.content;
  editor.nodes.textarea.addEventListener(
    "input",
    (handleTextInput<V>).bind(undefined, editor),
  );
  document.body.replaceChildren(
    heading,
    editor.nodes.notice,
    tabs.list,
    tabs.formNote,
    tabs.formPanel,
    tabs.sourcePanel,
    editor.nodes.problems,
    editor.nodes.messages,
    buildSaveBar({
      status: editor.nodes.status,
      saveButton: editor.nodes.saveButton,
      handleSave: (saveDraft<V>).bind(undefined, editor),
      handleCancel: (cancelEditing<V>).bind(undefined, editor),
    }),
  );
  selectTab(editor, "form");
  document.addEventListener("keydown", editor.keyHandler);
  await Promise.all([offerKeptDraft(editor), validateDraft(editor)]);
}
