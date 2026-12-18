import type { InspectedTile } from "../../mod_api.d.ts";
import { buildIconButton } from "../../ui/actions.ts";
import { applyFinderFilters } from "../../ui/tile_finder.ts";
import { buildTileTable, redrawKeepingFocus } from "../../ui/tile_table.ts";
import { renderSelectionBar } from "./selection_bar.ts";
import { findUserTile, openViewer } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

/** The Actions cell: "View", an icon button named after the tile; nothing for a tile that cannot be read. */
function buildTileActions(
  view: ExplorerView,
  tile: InspectedTile,
): HTMLElement[] {
  const buttons: HTMLElement[] = [];
  if (tile.error !== null) {
    return buttons;
  }
  buttons.push(
    buildIconButton({
      icon: "view",
      accessibleName: `View ${tile.label}`,
      handleClick: openViewer.bind(undefined, view, tile),
    }),
  );
  return buttons;
}

function isSelected(view: ExplorerView, source: string): boolean {
  return view.selected.has(source);
}

function isNeverDisabled(): boolean {
  return false;
}

/** Checks or unchecks tiles, draws the list again with the focus kept, and shows the action bar. */
function changeSelection(
  view: ExplorerView,
  sources: string[],
  checked: boolean,
): void {
  for (const source of sources) {
    if (checked) {
      view.selected.add(source);
    } else {
      view.selected.delete(source);
    }
  }
  view.selectionStep = "actions";
  redrawKeepingFocus(
    view.finder.list,
    applyFinderFilters.bind(undefined, view.finder),
  );
  renderSelectionBar(view);
}

/** What the list says when it shows no tile: that the catalog has none, or that none matches. */
function describeEmptyList(view: ExplorerView): string {
  if (view.finder.content.tiles.length === 0) {
    return "No tiles in the catalog.";
  }
  return "No tile matches the search and filters.";
}

/**
 * Draws the visible tiles in the finder's list region as the shared tile
 * table (`ui/tile_table.ts`), with the selection column first, the
 * Collections column and "View" in the Actions column, or an empty state.
 */
export function renderTileTable(
  view: ExplorerView,
  visibleTiles: InspectedTile[],
): void {
  view.finder.list.replaceChildren(
    buildTileTable({
      tiles: visibleTiles,
      collections: {
        membership: view.listing.membership,
        collections: view.listing.collections,
      },
      findUserTile: findUserTile.bind(undefined, view),
      selection: {
        isChecked: isSelected.bind(undefined, view),
        isDisabled: isNeverDisabled,
        onChange: changeSelection.bind(undefined, view),
      },
      buildActions: buildTileActions.bind(undefined, view),
      emptyText: describeEmptyList(view),
    }),
  );
}
