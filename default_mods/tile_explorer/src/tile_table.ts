import type { InspectedTile } from "../../mod_api.d.ts";
import { buildIconButton } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "../../ui/catalog_marks.ts";
import { buildEmptyState } from "../../ui/empty_state.ts";
import { buildStackingTable, buildTableRow } from "../../ui/stacking_table.ts";
import { describeMembership, readTilePlace } from "../../ui/tile_search.ts";
import { buildVisuallyHidden } from "../../ui/visually_hidden.ts";
import { findUserTile, openViewer } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

/** The headings of the Tile, Collections and Place columns; the Actions heading is built visually hidden, since icons need no caption. */
const TEXT_COLUMNS = ["Tile", "Collections", "Place"];

/** The Place cell: where the tile's file lives, and "Added by you" for a user's tile. */
function buildPlaceCell(view: ExplorerView, source: string): DocumentFragment {
  const userTile = findUserTile(view, source);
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

/** The Actions cell: "View", an icon button named after the tile; nothing for a tile that cannot be read. */
function buildActionsCell(
  view: ExplorerView,
  tile: InspectedTile,
): string | HTMLElement {
  if (tile.error !== null) {
    return "";
  }
  return buildIconButton({
    action: "View",
    accessibleName: `View ${tile.label}`,
    handleClick: openViewer.bind(undefined, view, tile),
  });
}

/** A tile's row: its label, the collections that list it, its place and its actions. */
function buildTileRow(view: ExplorerView, tile: InspectedTile): HTMLElement {
  const collections = describeMembership(
    tile.source,
    view.listing.membership,
    view.listing.collections,
  );
  const row = buildTableRow([
    buildTileCell(tile),
    collections,
    buildPlaceCell(view, tile.source),
    buildActionsCell(view, tile),
  ]);
  return row;
}

/** What the list says when it shows no tile: that the catalog has none, or that none matches. */
function describeEmptyList(view: ExplorerView): string {
  if (view.finder.content.tiles.length === 0) {
    return "No tiles in the catalog.";
  }
  return "No tile matches the search and filters.";
}

/**
 * Draws the visible tiles in the finder's list region as a stacking table in
 * an `<article>`, which the theme draws as a card with row separators, or an
 * empty state.
 */
export function renderTileTable(
  view: ExplorerView,
  visibleTiles: InspectedTile[],
): void {
  if (visibleTiles.length === 0) {
    view.finder.list.replaceChildren(buildEmptyState(describeEmptyList(view)));
    return;
  }
  const rows: HTMLElement[] = [];
  for (const tile of visibleTiles) {
    rows.push(buildTileRow(view, tile));
  }
  const card = document.createElement("article");
  card.append(
    buildStackingTable([...TEXT_COLUMNS, buildVisuallyHidden("Actions")], rows),
  );
  view.finder.list.replaceChildren(card);
}
