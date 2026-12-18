import type { CollectionDraftEdits } from "../../mod_api.d.ts";
import { buildActionBar } from "../../ui/action_bar.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildStatusMessage } from "../../ui/alerts.ts";
import { buildField } from "../../ui/field.ts";
import { applyFinderFilters } from "../../ui/tile_finder.ts";
import { describeError } from "./error_messages.ts";
import type { ExplorerView } from "./explorer_view.ts";

/** What the explorer says when the user has no stored collection to add tiles to. */
export const NO_STORED_COLLECTION = "You have no collection of your own yet.";

function describeSelection(count: number): string {
  return count === 1 ? "1 tile selected" : `${count} tiles selected`;
}

/** The selected tiles, in list order. */
function listSelectedTiles(view: ExplorerView): string[] {
  const sources: string[] = [];
  for (const tile of view.finder.content.tiles) {
    if (tile.error === null && view.selected.has(tile.source)) {
      sources.push(tile.source);
    }
  }
  return sources;
}

function showRequestError(view: ExplorerView, error: unknown): void {
  view.status.textContent = describeError(error);
}

/** After a save: the selection cleared, the list drawn without it, and the bar gone. */
function clearSelection(view: ExplorerView): void {
  view.selected.clear();
  view.selectionStep = "actions";
  applyFinderFilters(view.finder);
  renderSelectionBar(view);
}

function showStep(
  view: ExplorerView,
  step: ExplorerView["selectionStep"],
): void {
  view.selectionStep = step;
  view.status.textContent = "";
  renderSelectionBar(view);
  view.selectionBar.querySelector<HTMLElement>("input, select")?.focus();
}

/**
 * Builds a new collection of the selected tiles, in list order, titled
 * `title`, sends its save confirmation, and opens the collection viewer for
 * the saved collection.
 */
async function createCollection(
  view: ExplorerView,
  title: string,
): Promise<void> {
  const engine = view.engine;
  const draft = await engine.request("collections.draft", { mode: "new" });
  const edited = await engine.request("collections.edit", {
    content: draft.content,
    edits: { title, tiles: listSelectedTiles(view) },
  });
  const saved = await engine.request("userCatalog.save", {
    kind: "collection",
    content: edited.content,
  });
  if (saved === null) {
    return;
  }
  clearSelection(view);
  await engine.request("mods.open", {
    mod: view.collectionViewer,
    params: { target: saved },
  });
}

/**
 * Adds the selected tiles the stored collection does not list to its end,
 * keeping its entries as written, and sends its save confirmation.
 */
async function addToCollection(
  view: ExplorerView,
  collection: string,
): Promise<void> {
  const engine = view.engine;
  const draft = await engine.request("collections.draft", {
    mode: "edit",
    collection,
  });
  const validation = await engine.request("collections.validate", {
    content: draft.content,
    collection,
  });
  const tiles: NonNullable<CollectionDraftEdits["tiles"]> = [];
  for (const [index, tile] of (validation.draft?.tiles ?? []).entries()) {
    tiles.push(tile.source ?? { entry: index + 1 });
  }
  for (const source of listSelectedTiles(view)) {
    if (!tiles.includes(source)) {
      tiles.push(source);
    }
  }
  const edited = await engine.request("collections.edit", {
    content: draft.content,
    collection,
    edits: { tiles },
  });
  const saved = await engine.request("userCatalog.save", {
    kind: "collection",
    content: edited.content,
    entry: collection,
  });
  if (saved !== null) {
    clearSelection(view);
  }
}

function submitTitle(view: ExplorerView, input: HTMLInputElement): void {
  const title = input.value.trim();
  if (title === "") {
    view.status.textContent = "A new collection needs a title.";
    input.focus();
    return;
  }
  createCollection(view, title).catch(showRequestError.bind(undefined, view));
}

function submitCollection(view: ExplorerView, select: HTMLSelectElement): void {
  addToCollection(view, select.value).catch(
    showRequestError.bind(undefined, view),
  );
}

function buildForm(name: string, content: HTMLElement[]): HTMLElement {
  const form = document.createElement("form");
  form.setAttribute("aria-label", name);
  form.append(...content);
  return form;
}

function buildCancelButton(view: ExplorerView): HTMLButtonElement {
  return buildActionButton({
    label: "Cancel",
    handleClick: showStep.bind(undefined, view, "actions"),
  });
}

function buildNewCollectionButton(view: ExplorerView): HTMLButtonElement {
  return buildActionButton({
    label: "New collection…",
    handleClick: showStep.bind(undefined, view, "title"),
  });
}

/** "New collection…", "Add to collection…" and "Clear". */
function buildActions(view: ExplorerView): HTMLElement {
  return buildForm("Selected tiles", [
    buildNewCollectionButton(view),
    buildActionButton({
      label: "Add to collection…",
      handleClick: showStep.bind(undefined, view, "collection"),
    }),
    buildActionButton({
      label: "Clear",
      handleClick: clearSelection.bind(undefined, view),
    }),
  ]);
}

/** The new collection's title, then "Create" and "Cancel". */
function buildTitleStep(view: ExplorerView): HTMLElement {
  const input = document.createElement("input");
  input.type = "text";
  input.name = "title";
  input.autocomplete = "off";
  return buildForm("New collection", [
    buildField({ name: ["Title"], control: input }),
    buildActionButton({
      label: "Create",
      handleClick: submitTitle.bind(undefined, view, input),
      variant: "primary",
    }),
    buildCancelButton(view),
  ]);
}

/** The user's stored collections in a native select, then "Add" and "Cancel"; without any, a notice and "New collection…". */
function buildCollectionStep(view: ExplorerView): HTMLElement {
  if (view.storedCollections.length === 0) {
    return buildForm("Add to collection", [
      buildStatusMessage(NO_STORED_COLLECTION),
      buildNewCollectionButton(view),
      buildCancelButton(view),
    ]);
  }
  const select = document.createElement("select");
  select.name = "collection";
  for (const collection of view.storedCollections) {
    const option = document.createElement("option");
    option.value = collection.source;
    option.textContent = collection.title;
    select.append(option);
  }
  return buildForm("Add to collection", [
    buildField({ name: ["Collection"], control: select }),
    buildActionButton({
      label: "Add",
      handleClick: submitCollection.bind(undefined, view, select),
      variant: "primary",
    }),
    buildCancelButton(view),
  ]);
}

function buildStep(view: ExplorerView): HTMLElement {
  if (view.selectionStep === "title") {
    return buildTitleStep(view);
  }
  if (view.selectionStep === "collection") {
    return buildCollectionStep(view);
  }
  return buildActions(view);
}

/**
 * The action bar while tiles are selected, the page's last element, so it
 * stays at the bottom of the frame: how many are selected, in an
 * `<output>`, then the current step. It leaves the page while none is.
 */
export function renderSelectionBar(view: ExplorerView): void {
  if (view.selected.size === 0) {
    view.selectionBar.remove();
    return;
  }
  const count = document.createElement("output");
  count.textContent = describeSelection(view.selected.size);
  view.selectionBar.replaceChildren(count, buildStep(view));
  if (view.selectionBar.parentElement !== document.body) {
    document.body.append(view.selectionBar);
  }
}

/** The action bar of selected tiles, empty and out of the page until a tile is selected. */
export function buildSelectionBar(): HTMLElement {
  return buildActionBar([]);
}
