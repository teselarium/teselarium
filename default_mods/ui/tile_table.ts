import type { CatalogEntry, InspectedTile } from "../mod_api.d.ts";
import { buildActionRow } from "./actions.ts";
import { buildFailureAlert } from "./alerts.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "./catalog_marks.ts";
import { buildEmptyState } from "./empty_state.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";
import { buildStackingTable, buildTableRow } from "./stacking_table.ts";
import { describeMembership, readTilePlace } from "./tile_search.ts";
import type { FinderCollection, TileMembership } from "./tile_search.ts";
import {
  buildVisuallyHidden,
  VISUALLY_HIDDEN_DECLARATIONS,
} from "./visually_hidden.ts";

// The tile table: the one drawing of a list of tiles, in the tile explorer
// and in the collection viewer's editor. It knows no action: its user
// chooses its columns and builds the icon buttons of each row.

/** The collections the Collections column names for each tile. */
export interface TileTableCollections {
  membership: TileMembership;
  collections: readonly FinderCollection[];
}

/** The selection column: which tiles are checked or cannot be changed, and what a change does. */
export interface TileTableSelection {
  isChecked: (source: string) => boolean;
  isDisabled: (source: string) => boolean;
  /** Called with the tiles the user checked or unchecked, one, or every shown tile from the header. */
  onChange: (sources: string[], isChecked: boolean) => void;
}

/** What the table draws, and its optional columns. */
export interface TileTableOptions {
  tiles: readonly InspectedTile[];
  /** The Collections column, or `null` to leave it out. */
  collections: TileTableCollections | null;
  /** The user's catalog entry of a tile, for its Place cell, or `null`. */
  findUserTile: (source: string) => CatalogEntry | null;
  /** Whether a tile has a place to show. Without it, every tile has one; an entry that names no file has none. */
  hasPlace?: (tile: InspectedTile) => boolean;
  /** The selection column, first, or `null` to leave it out. */
  selection: TileTableSelection | null;
  /** The icon buttons of a tile's Actions cell, or `null` to leave the column out. */
  buildActions: ((tile: InspectedTile) => HTMLElement[]) | null;
  /** What the table says in place of the table when it has no tile. */
  emptyText: string;
}

const SELECTOR = '[data-tes-part="tile-table"]';

/**
 * A checkbox's target is at least 32px square. A selected row has the
 * accent background, besides its checked checkbox, so it is not marked by
 * color alone. Below 30rem the header's checkbox stays visible above the
 * stacked rows, while the other headings stay hidden.
 */
export const TILE_TABLE_STYLE: PartStyle = {
  part: "tile-table",
  css: `
    ${SELECTOR} [data-tes-part="tile-check"] { display: inline-flex; align-items: center; justify-content: center; min-width: 2rem; min-height: 2rem; }
    ${SELECTOR} tr[data-selected] { background-color: var(--tes-accent); color: var(--tes-accent-foreground); }
    @media (max-width: 29.99rem) {
      ${SELECTOR} table > thead:has(input[type="checkbox"]) { position: static; display: block; width: auto; height: auto; overflow: visible; clip-path: none; white-space: normal; }
      ${SELECTOR} table > thead:has(input[type="checkbox"]) > tr { display: block; }
      ${SELECTOR} table > thead:has(input[type="checkbox"]) > tr > th:not(:first-child) { ${VISUALLY_HIDDEN_DECLARATIONS} }
    }
  `,
};

/** The Place cell: where the tile's file lives, and "Added by you" for a user's tile. */
function buildPlaceCell(
  options: TileTableOptions,
  source: string,
): DocumentFragment {
  const userTile = options.findUserTile(source);
  const place = userTile?.place ?? readTilePlace(source);
  const cell = document.createDocumentFragment();
  cell.append(buildPlaceBadge(place));
  if (userTile?.listedBy === "user") {
    cell.append(" ", buildListedByMark(ADDED_BY_YOU));
  }
  return cell;
}

/** The Tile cell: the label of a read tile, or the alert of a tile that cannot be read. */
function buildTileCell(tile: InspectedTile): string | HTMLElement {
  if (tile.error !== null) {
    return buildFailureAlert(tile.source, tile.error);
  }
  return tile.label;
}

/** A checkbox in its 32px target. */
function buildCheckTarget(checkbox: HTMLInputElement): HTMLElement {
  const target = document.createElement("label");
  target.dataset.tesPart = "tile-check";
  target.append(checkbox);
  return target;
}

function buildCheckbox(name: string): HTMLInputElement {
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.setAttribute("aria-label", name);
  return checkbox;
}

function handleRowCheck(
  selection: TileTableSelection,
  source: string,
  event: Event,
): void {
  const checkbox = event.currentTarget as HTMLInputElement;
  selection.onChange([source], checkbox.checked);
}

/** The selection cell: a checkbox named `Select <label>`; nothing for a tile that cannot be read. */
function buildSelectionCell(
  selection: TileTableSelection,
  tile: InspectedTile,
): string | HTMLElement {
  if (tile.error !== null) {
    return "";
  }
  const checkbox = buildCheckbox(`Select ${tile.label}`);
  checkbox.checked = selection.isChecked(tile.source);
  checkbox.disabled = selection.isDisabled(tile.source);
  checkbox.addEventListener(
    "change",
    handleRowCheck.bind(undefined, selection, tile.source),
  );
  return buildCheckTarget(checkbox);
}

function buildActionsCell(
  buildActions: (tile: InspectedTile) => HTMLElement[],
  tile: InspectedTile,
): string | HTMLElement {
  const buttons = buildActions(tile);
  if (buttons.length === 0) {
    return "";
  }
  return buildActionRow(buttons);
}

/** A tile's row: its checkbox, label, collections, place and actions, as the options choose. */
function buildTileRow(
  options: TileTableOptions,
  tile: InspectedTile,
): HTMLElement {
  const cells: (string | Node)[] = [];
  if (options.selection !== null) {
    cells.push(buildSelectionCell(options.selection, tile));
  }
  cells.push(buildTileCell(tile));
  if (options.collections !== null) {
    cells.push(
      describeMembership(
        tile.source,
        options.collections.membership,
        options.collections.collections,
      ),
    );
  }
  const hasPlace = options.hasPlace?.(tile) ?? true;
  cells.push(hasPlace ? buildPlaceCell(options, tile.source) : "");
  if (options.buildActions !== null) {
    cells.push(buildActionsCell(options.buildActions, tile));
  }
  const row = buildTableRow(cells);
  if (options.selection?.isChecked(tile.source) === true) {
    row.dataset.selected = "";
  }
  return row;
}

/** The shown tiles the header checkbox changes: read, and not disabled. */
function listChangeableSources(
  options: TileTableOptions,
  selection: TileTableSelection,
): string[] {
  const sources: string[] = [];
  for (const tile of options.tiles) {
    if (tile.error === null && !selection.isDisabled(tile.source)) {
      sources.push(tile.source);
    }
  }
  return sources;
}

function handleHeaderCheck(
  selection: TileTableSelection,
  sources: string[],
  event: Event,
): void {
  const checkbox = event.currentTarget as HTMLInputElement;
  selection.onChange(sources, checkbox.checked);
}

/** "Select all shown": checked when every changeable shown tile is, mixed when some are. */
function buildHeaderCheckbox(
  options: TileTableOptions,
  selection: TileTableSelection,
): HTMLElement {
  const sources = listChangeableSources(options, selection);
  let checkedCount = 0;
  for (const source of sources) {
    if (selection.isChecked(source)) {
      checkedCount += 1;
    }
  }
  const checkbox = buildCheckbox("Select all shown");
  checkbox.disabled = sources.length === 0;
  checkbox.checked = sources.length > 0 && checkedCount === sources.length;
  checkbox.indeterminate = checkedCount > 0 && checkedCount < sources.length;
  checkbox.addEventListener(
    "change",
    handleHeaderCheck.bind(undefined, selection, sources),
  );
  return buildCheckTarget(checkbox);
}

function listColumns(options: TileTableOptions): (string | Node)[] {
  const columns: (string | Node)[] = [];
  if (options.selection !== null) {
    columns.push(buildHeaderCheckbox(options, options.selection));
  }
  columns.push("Tile");
  if (options.collections !== null) {
    columns.push("Collections");
  }
  columns.push("Place");
  if (options.buildActions !== null) {
    // Icons need no caption: the heading is for assistive technology only.
    columns.push(buildVisuallyHidden("Actions"));
  }
  return columns;
}

/**
 * The tile table: the given tiles as a stacking table in an
 * `<article data-tes-part="tile-table">`, which the theme draws as a card
 * with row separators, with the columns the options choose, in this order:
 * the selection column, Tile, Collections, Place and Actions. A tile that
 * cannot be read is an alert row. Without tiles, an empty state.
 */
export function buildTileTable(options: TileTableOptions): HTMLElement {
  if (options.tiles.length === 0) {
    return buildEmptyState(options.emptyText);
  }
  addPartStyle(TILE_TABLE_STYLE);
  const rows: HTMLElement[] = [];
  for (const tile of options.tiles) {
    rows.push(buildTileRow(options, tile));
  }
  const card = document.createElement("article");
  card.dataset.tesPart = "tile-table";
  card.append(buildStackingTable(listColumns(options), rows));
  return card;
}

/** The checkboxes and buttons of a container, in document order. */
function listControls(container: HTMLElement): HTMLElement[] {
  const controls: HTMLElement[] = [];
  for (const control of container.querySelectorAll<HTMLElement>(
    "input, button",
  )) {
    controls.push(control);
  }
  return controls;
}

/**
 * Calls `draw`, which redraws a tile table in `container`, and gives the
 * focus back to the control at the same place, so a checkbox the user
 * checked keeps the focus once its table is drawn again.
 */
export function redrawKeepingFocus(
  container: HTMLElement,
  draw: () => void,
): void {
  const focused = document.activeElement as HTMLElement | null;
  const index =
    focused === null ? -1 : listControls(container).indexOf(focused);
  draw();
  if (index !== -1) {
    listControls(container)[index]?.focus();
  }
}
