import type {
  CollectionDraftFields,
  CollectionDraftTile,
  InspectedTile,
} from "../../mod_api.d.ts";
import { buildActionButton, buildIconButton } from "../../ui/actions.ts";
import { buildField } from "../../ui/field.ts";
import type { IconName } from "../../ui/icons.ts";
import { buildTileTable } from "../../ui/tile_table.ts";
import {
  buildListedTile,
  sendCollectionEdits,
  sendTileOrder,
} from "./edit_view.ts";
import type { CollectionEditView, FormTile } from "./edit_view.ts";
import { openTilePicker } from "./tile_picker.ts";

/** What an entry that does not resolve says when the validation gives no error. */
const UNRESOLVED_ENTRY_ERROR = "This entry names no tile.";

/** The text of an optional field: an empty field removes its key. */
function readOptionalText(value: string): string | null {
  const text = value.trim();
  return text === "" ? null : text;
}

function sendTitleEdit(view: CollectionEditView, event: Event): void {
  const input = event.currentTarget as HTMLInputElement;
  sendCollectionEdits(view, { title: input.value.trim() });
}

function sendDescriptionEdit(view: CollectionEditView, event: Event): void {
  const input = event.currentTarget as HTMLTextAreaElement;
  sendCollectionEdits(view, { description: readOptionalText(input.value) });
}

/** An entry as written, as its alert row names it: `path: <path>`, `url: <url>`, or its position. */
function describeEntry(tile: CollectionDraftTile, position: number): string {
  if (tile.entry === null) {
    return `Entry ${position}`;
  }
  if ("path" in tile.entry) {
    return `path: ${tile.entry.path}`;
  }
  return `url: ${tile.entry.url}`;
}

/** A form tile of a draft's entry: a tile by its label, read or by file name, or the alert of an entry that does not resolve. */
function buildFormTile(
  view: CollectionEditView,
  draftTile: CollectionDraftTile,
  index: number,
): FormTile {
  const source = draftTile.source;
  if (source === null) {
    const unresolved: FormTile = {
      item: { entry: index + 1 },
      tile: {
        source: describeEntry(draftTile, index + 1),
        label: null,
        metadata: null,
        body: null,
        error: draftTile.error ?? UNRESOLVED_ENTRY_ERROR,
      },
      buttons: [],
    };
    return unresolved;
  }
  const formTile: FormTile = {
    item: source,
    tile: buildListedTile(view, source),
    buttons: [],
  };
  return formTile;
}

/** The form's tiles by the labels read since they were built. */
function relabelTiles(view: CollectionEditView): void {
  for (const formTile of view.tiles) {
    if (typeof formTile.item === "string") {
      formTile.tile = buildListedTile(view, formTile.item);
    }
  }
}

/** The form's tiles from the draft's fields, unless they already describe the draft's text, after edits not validated yet. */
function followDraftTiles(
  view: CollectionEditView,
  draft: CollectionDraftFields,
): void {
  if (view.tilesContent === view.editor.content) {
    relabelTiles(view);
    return;
  }
  const tiles: FormTile[] = [];
  for (const [index, draftTile] of draft.tiles.entries()) {
    tiles.push(buildFormTile(view, draftTile, index));
  }
  view.tiles = tiles;
  view.tilesContent = view.editor.validation?.validatedContent ?? null;
}

/** "Move up" and "Move down" are unavailable at the ends of the list, and keep their focus. */
function updateMoveStates(view: CollectionEditView): void {
  const lastIndex = view.tiles.length - 1;
  for (const [index, formTile] of view.tiles.entries()) {
    const [up, down] = formTile.buttons;
    if (formTile.buttons.length === 3) {
      up.setAttribute("aria-disabled", String(index === 0));
      down.setAttribute("aria-disabled", String(index === lastIndex));
    }
  }
}

function readRow(formTile: FormTile): HTMLElement | null {
  return formTile.buttons[0]?.closest("tr") ?? null;
}

/**
 * Moves a tile one place up or down. The row it swaps with moves around it,
 * so the pressed button, still in its row, keeps the focus and is named
 * after the same tile.
 */
function moveTile(
  view: CollectionEditView,
  formTile: FormTile,
  offset: -1 | 1,
  event: MouseEvent,
): void {
  const button = event.currentTarget as HTMLButtonElement;
  const index = view.tiles.indexOf(formTile);
  const otherIndex = index + offset;
  if (button.getAttribute("aria-disabled") === "true" || index === -1) {
    return;
  }
  const other = view.tiles[otherIndex];
  const row = readRow(formTile);
  const otherRow = readRow(other);
  if (other === undefined || row === null || otherRow === null) {
    return;
  }
  view.tiles[otherIndex] = formTile;
  view.tiles[index] = other;
  row.parentElement?.insertBefore(
    otherRow,
    offset === -1 ? row.nextSibling : row,
  );
  updateMoveStates(view);
  sendTileOrder(view);
}

function findAddButton(view: CollectionEditView): HTMLElement | null {
  return view.editor.nodes.tabs.formPanel.querySelector<HTMLElement>(
    "[data-add-tiles]",
  );
}

/** Removes a tile, and gives the focus to the next tile's "Remove", the previous one's, or "Add tiles…". */
function removeTile(view: CollectionEditView, formTile: FormTile): void {
  const index = view.tiles.indexOf(formTile);
  if (index === -1) {
    return;
  }
  view.tiles.splice(index, 1);
  readRow(formTile)?.remove();
  const next = view.tiles[index] ?? view.tiles[index - 1];
  const nextRemove = next?.buttons[next.buttons.length - 1];
  (nextRemove ?? findAddButton(view))?.focus();
  updateMoveStates(view);
  sendTileOrder(view);
}

function buildTileButton(
  icon: IconName,
  accessibleName: string,
  handleClick: (event: MouseEvent) => void,
): HTMLButtonElement {
  return buildIconButton({
    icon,
    accessibleName,
    handleClick,
    variant: "outline",
  });
}

/** The Actions cell: "Move up", "Move down" and "Remove" icon buttons named after the tile, or "Remove" only for an alert row. */
function buildTileActions(
  view: CollectionEditView,
  formTiles: Map<InspectedTile, FormTile>,
  tile: InspectedTile,
): HTMLElement[] {
  const formTile = formTiles.get(tile);
  if (formTile === undefined) {
    const noButtons: HTMLElement[] = [];
    return noButtons;
  }
  const name = tile.label ?? tile.source;
  const remove = buildTileButton(
    "remove",
    `Remove ${name}`,
    removeTile.bind(undefined, view, formTile),
  );
  if (tile.error !== null) {
    formTile.buttons = [remove];
    return formTile.buttons;
  }
  formTile.buttons = [
    buildTileButton(
      "arrow-up",
      `Move ${name} up`,
      moveTile.bind(undefined, view, formTile, -1),
    ),
    buildTileButton(
      "arrow-down",
      `Move ${name} down`,
      moveTile.bind(undefined, view, formTile, 1),
    ),
    remove,
  ];
  return formTile.buttons;
}

function hasFilePlace(tile: InspectedTile): boolean {
  return tile.error === null;
}

/** "Tiles": the shared tile table with Tile, Place and Actions, in the draft's order, then "Add tiles…". */
function buildTilesGroup(view: CollectionEditView): HTMLElement {
  const formTiles = new Map<InspectedTile, FormTile>();
  const tiles: InspectedTile[] = [];
  for (const formTile of view.tiles) {
    formTiles.set(formTile.tile, formTile);
    tiles.push(formTile.tile);
  }
  const table = buildTileTable({
    tiles,
    collections: null,
    findUserTile: findNoUserTile,
    hasPlace: hasFilePlace,
    selection: null,
    buildActions: buildTileActions.bind(undefined, view, formTiles),
    emptyText: "No tiles yet.",
  });
  const addButton = buildActionButton({
    label: "Add tiles…",
    handleClick: openTilePicker.bind(
      undefined,
      view,
      showFormAgain.bind(undefined, view),
    ),
  });
  addButton.dataset.addTiles = "";
  const group = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = "Tiles";
  group.append(legend, table, addButton);
  updateMoveStates(view);
  return group;
}

function findNoUserTile(): null {
  return null;
}

/** "General": the title and the description. */
function buildGeneralGroup(
  view: CollectionEditView,
  draft: CollectionDraftFields,
): HTMLElement {
  const title = document.createElement("input");
  title.type = "text";
  title.name = "title";
  title.autocomplete = "off";
  title.value = draft.title ?? "";
  title.addEventListener("change", sendTitleEdit.bind(undefined, view));
  const description = document.createElement("textarea");
  description.name = "description";
  description.rows = 2;
  description.value = draft.description ?? "";
  description.addEventListener(
    "change",
    sendDescriptionEdit.bind(undefined, view),
  );
  const group = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = "General";
  group.append(
    legend,
    buildField({ name: ["Title"], control: title }),
    buildField({ name: ["Description"], control: description }),
  );
  return group;
}

/** The "Form" tab: "General" and "Tiles", from the latest validation, or the picker while "Add tiles…" is open. */
export function renderCollectionForm(view: CollectionEditView): void {
  const validation = view.editor.validation;
  if (view.isPicking || validation === null || validation.draft === null) {
    return;
  }
  followDraftTiles(view, validation.draft);
  view.editor.nodes.tabs.formPanel.replaceChildren(
    buildGeneralGroup(view, validation.draft),
    buildTilesGroup(view),
  );
}

/** Draws the form again with its tiles as they are, and gives the focus to "Add tiles…". */
export function showFormAgain(view: CollectionEditView): void {
  view.isPicking = false;
  renderCollectionForm(view);
  findAddButton(view)?.focus();
}
