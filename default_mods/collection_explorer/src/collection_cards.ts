import type { CollectionInspection } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import { buildGridCard, buildGridCell } from "../../ui/card_grid.ts";
import type { CollectionEntry } from "./collection_entries.ts";
import { openViewer } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

function describeTileCount(count: number): string {
  if (count === 1) {
    return "1 tile";
  }
  const tileCount = `${count} tiles`;
  return tileCount;
}

/** A collection as a card: its title, its description, its number of tiles and "View". */
function buildCollectionCard(
  view: ExplorerView,
  inspection: CollectionInspection,
): HTMLElement {
  const description = document.createElement("p");
  description.textContent = inspection.description;
  const tileCount = document.createElement("p");
  tileCount.textContent = describeTileCount(inspection.tiles.length);
  // The card's heading names the collection, so the visible text does not
  // repeat it. The accessible name keeps it, for a screen reader moving
  // between buttons.
  const viewButton = buildActionButton({
    label: "View",
    handleClick: openViewer.bind(undefined, view, inspection),
    accessibleName: `View ${inspection.title}`,
  });
  const card = buildGridCard({
    title: inspection.title,
    badges: [],
    content: [description, tileCount],
    actions: [viewButton],
  });
  return card;
}

/** A cell of the explorer's grid: the collection's card, or the alert of a collection that cannot be inspected. */
export function buildCollectionCell(
  view: ExplorerView,
  entry: CollectionEntry,
): HTMLElement {
  const content =
    entry.inspection === null
      ? buildFailureAlert(entry.source, entry.error)
      : buildCollectionCard(view, entry.inspection);
  const cell = buildGridCell(content);
  return cell;
}
