import type { CatalogEntry, InspectedTile } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildErrorAlert } from "../../ui/alerts.ts";
import {
  applyFinderFilters,
  buildTileFinder,
  setFinderContent,
} from "../../ui/tile_finder.ts";
import type { TileFinder } from "../../ui/tile_finder.ts";
import { addReadAddress, listCatalogTiles } from "../../ui/tile_listing.ts";
import type { TileListing } from "../../ui/tile_listing.ts";
import {
  describeReadProgress,
  readTilesInBatches,
} from "../../ui/tile_reading.ts";
import { buildTileTable, redrawKeepingFocus } from "../../ui/tile_table.ts";
import { buildListedTile, sendTileOrder } from "./edit_view.ts";
import type { CollectionEditView } from "./edit_view.ts";
import { describeError } from "./error_messages.ts";

/**
 * The picker of "Add tiles…": the tile finder over the catalog's tiles, the
 * tiles the user checked, and the tiles the draft lists, which are checked
 * and cannot be unchecked. Mutable: the tiles are read in batches.
 */
interface TilePicker {
  view: CollectionEditView;
  /** Shows the form again once the picker closes. */
  onDone: () => void;
  finder: TileFinder;
  listing: TileListing;
  /** The tiles read so far, in list order. */
  tiles: InspectedTile[];
  checked: Set<string>;
  listed: Set<string>;
  progress: HTMLElement;
}

function isChecked(picker: TilePicker, source: string): boolean {
  return picker.listed.has(source) || picker.checked.has(source);
}

function isListed(picker: TilePicker, source: string): boolean {
  return picker.listed.has(source);
}

function findUserTile(picker: TilePicker, source: string): CatalogEntry | null {
  return picker.listing.userTiles.get(source) ?? null;
}

function changeChecked(
  picker: TilePicker,
  sources: string[],
  checked: boolean,
): void {
  for (const source of sources) {
    if (checked) {
      picker.checked.add(source);
    } else {
      picker.checked.delete(source);
    }
  }
  redrawKeepingFocus(
    picker.finder.list,
    applyFinderFilters.bind(undefined, picker.finder),
  );
}

/** Draws the visible tiles: the tile table with its selection column, the Collections column and no Actions column. */
function drawVisibleTiles(
  picker: TilePicker,
  visibleTiles: InspectedTile[],
): void {
  picker.finder.list.replaceChildren(
    buildTileTable({
      tiles: visibleTiles,
      collections: {
        membership: picker.listing.membership,
        collections: picker.listing.collections,
      },
      findUserTile: findUserTile.bind(undefined, picker),
      selection: {
        isChecked: isChecked.bind(undefined, picker),
        isDisabled: isListed.bind(undefined, picker),
        onChange: changeChecked.bind(undefined, picker),
      },
      buildActions: null,
      emptyText:
        picker.tiles.length === 0
          ? "No tiles in the catalog."
          : "No tile matches the search and filters.",
    }),
  );
}

function showReadTiles(picker: TilePicker): void {
  setFinderContent(picker.finder, {
    tiles: picker.tiles,
    membership: picker.listing.membership,
    collections: picker.listing.collections,
  });
  picker.finder.list.removeAttribute("aria-busy");
}

function drawReadBatch(
  picker: TilePicker,
  readTiles: InspectedTile[],
  batch: string[],
  batchTiles: InspectedTile[],
): boolean {
  if (!picker.view.isPicking) {
    return false;
  }
  for (const [index, tile] of batchTiles.entries()) {
    addReadAddress(picker.listing, batch[index], tile.source);
  }
  picker.tiles = readTiles;
  redrawKeepingFocus(picker.finder.list, showReadTiles.bind(undefined, picker));
  picker.progress.textContent = describeReadProgress(
    readTiles.length,
    picker.listing.sources.length,
  );
  return true;
}

/** Lists the catalog's tiles, as the tile explorer does, and reads them batch by batch. */
async function readCatalogTiles(picker: TilePicker): Promise<void> {
  const engine = picker.view.editor.engine;
  try {
    const catalog = await engine.request("catalog.list", {});
    picker.listing = await listCatalogTiles(engine, catalog);
  } catch (error) {
    picker.finder.list.replaceChildren(buildErrorAlert(describeError(error)));
    return;
  }
  picker.progress.textContent = describeReadProgress(
    0,
    picker.listing.sources.length,
  );
  await readTilesInBatches(
    engine,
    picker.listing.sources,
    drawReadBatch.bind(undefined, picker),
  );
  if (picker.listing.sources.length === 0) {
    showReadTiles(picker);
  }
}

/** "Add": appends the checked tiles to the form, in list order, and sends the new order. */
function addCheckedTiles(picker: TilePicker): void {
  const view = picker.view;
  for (const tile of picker.tiles) {
    if (tile.error !== null || !picker.checked.has(tile.source)) {
      continue;
    }
    if (picker.listed.has(tile.source)) {
      continue;
    }
    view.labels.set(tile.source, tile.label);
    view.tiles.push({
      item: tile.source,
      tile: buildListedTile(view, tile.source),
      buttons: [],
    });
  }
  sendTileOrder(view);
  picker.onDone();
}

function cancelPicking(picker: TilePicker): void {
  picker.onDone();
}

function listListedSources(view: CollectionEditView): Set<string> {
  const listed = new Set<string>();
  for (const formTile of view.tiles) {
    if (typeof formTile.item === "string") {
      listed.add(formTile.item);
    }
  }
  return listed;
}

function drawNoTiles(): void {
  // Replaced once the picker exists.
}

function buildPicker(view: CollectionEditView, onDone: () => void): TilePicker {
  const progress = document.createElement("p");
  progress.setAttribute("role", "status");
  const picker: TilePicker = {
    view,
    onDone,
    finder: buildTileFinder({
      listLabel: "Tiles to add",
      onChange: drawNoTiles,
    }),
    listing: {
      sources: [],
      membership: new Map(),
      collections: [],
      userTiles: new Map(),
      failedCollections: [],
    },
    tiles: [],
    checked: new Set(),
    listed: listListedSources(view),
    progress,
  };
  picker.finder.onChange = drawVisibleTiles.bind(undefined, picker);
  return picker;
}

/** The picker's "Add" and "Cancel", in a form named "Add tiles". */
function buildPickerActions(picker: TilePicker): HTMLElement {
  const form = document.createElement("form");
  form.setAttribute("aria-label", "Add tiles");
  form.append(
    buildActionButton({
      label: "Add",
      handleClick: addCheckedTiles.bind(undefined, picker),
      variant: "primary",
    }),
    buildActionButton({
      label: "Cancel",
      handleClick: cancelPicking.bind(undefined, picker),
    }),
  );
  return form;
}

/**
 * "Add tiles…": shows, in the Form tab, the tile explorer's search, filters
 * and table, with the selection column and no Actions column, the tiles
 * the draft lists checked and disabled, then "Add" and "Cancel". It reads
 * the catalog's collection indexes and tiles as the tile explorer does.
 * Closing it calls `onDone`.
 */
export function openTilePicker(
  view: CollectionEditView,
  onDone: () => void,
): void {
  view.isPicking = true;
  const picker = buildPicker(view, onDone);
  const heading = document.createElement("h2");
  heading.textContent = "Add tiles";
  picker.finder.list.setAttribute("aria-busy", "true");
  picker.finder.list.textContent = "Loading tiles…";
  view.editor.nodes.tabs.formPanel.replaceChildren(
    heading,
    picker.finder.element,
    picker.progress,
    buildPickerActions(picker),
  );
  picker.finder.search.focus();
  void readCatalogTiles(picker);
}
