import type { InspectedTile } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "../../ui/catalog_marks.ts";
import {
  buildCardGrid,
  buildGridCard,
  buildGridCell,
} from "../../ui/card_grid.ts";
import { buildEmptyState } from "../../ui/empty_state.ts";
import { describeMembership, readTilePlace } from "../../ui/tile_search.ts";
import { findUserTile, openViewer } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

/** The items of the card's header after its title: where its file lives, and "Added by you" for a user's tile. */
function buildHeaderItems(view: ExplorerView, source: string): HTMLElement[] {
  const userTile = findUserTile(view, source);
  const place = userTile?.place ?? readTilePlace(source);
  const items = [buildPlaceBadge(place)];
  if (userTile?.listedBy === "user") {
    items.push(buildListedByMark(ADDED_BY_YOU));
  }
  return items;
}

/** A read tile as a card: its label and header items, the collections that list it, and "View". */
function buildTileCard(
  view: ExplorerView,
  tile: InspectedTile,
  label: string,
): HTMLElement {
  const membershipLine = document.createElement("p");
  membershipLine.textContent = describeMembership(
    tile.source,
    view.listing.membership,
    view.listing.collections,
  );
  // The card's heading names the tile, so the visible text does not repeat
  // it. The accessible name keeps it, for a screen reader moving between
  // buttons.
  const viewButton = buildActionButton({
    label: "View",
    handleClick: openViewer.bind(undefined, view, tile),
    accessibleName: `View ${label}`,
  });
  const card = buildGridCard({
    title: label,
    badges: buildHeaderItems(view, tile.source),
    content: [membershipLine],
    actions: [viewButton],
  });
  return card;
}

/** A cell of the explorer's grid: the tile's card, or the alert of a tile that cannot be read. */
function buildTileCell(view: ExplorerView, tile: InspectedTile): HTMLElement {
  const content =
    tile.error === null
      ? buildTileCard(view, tile, tile.label)
      : buildFailureAlert(tile.source, tile.error);
  const cell = buildGridCell(content);
  return cell;
}

/** What the list says when it shows no tile: that the catalog has none, or that none matches. */
function describeEmptyList(view: ExplorerView): string {
  if (view.finder.content.tiles.length === 0) {
    return "No tiles in the catalog.";
  }
  return "No tile matches the search and filters.";
}

/** Draws the visible tiles in the finder's list region as a grid of cards, or an empty state. */
export function renderTileCards(
  view: ExplorerView,
  visibleTiles: InspectedTile[],
): void {
  if (visibleTiles.length === 0) {
    view.finder.list.replaceChildren(buildEmptyState(describeEmptyList(view)));
    return;
  }
  const cells: HTMLElement[] = [];
  for (const tile of visibleTiles) {
    cells.push(buildTileCell(view, tile));
  }
  view.finder.list.replaceChildren(buildCardGrid(cells));
}
