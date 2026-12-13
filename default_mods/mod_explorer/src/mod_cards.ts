import type { CatalogEntry, ModInspection } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import { buildBadge } from "../../ui/badges.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "../../ui/catalog_marks.ts";
import { buildGridCard, buildGridCell } from "../../ui/card_grid.ts";
import { openViewer } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";
import type { ModEntry } from "./mod_entries.ts";

/**
 * The items of the card's header after its title: its version, where its
 * file lives, and "Added by you" for a mod the user added.
 */
function buildHeaderItems(
  inspection: ModInspection,
  catalogEntry: CatalogEntry,
): HTMLElement[] {
  const items = [
    buildBadge(inspection.version, "secondary"),
    buildPlaceBadge(catalogEntry.place),
  ];
  if (catalogEntry.listedBy === "user") {
    items.push(buildListedByMark(ADDED_BY_YOU));
  }
  return items;
}

/** A mod as a card: its title and header items, its description and "View". */
function buildModCard(
  view: ExplorerView,
  inspection: ModInspection,
  catalogEntry: CatalogEntry,
): HTMLElement {
  const description = document.createElement("p");
  description.textContent = inspection.description;
  // The card's heading names the mod, so the visible text does not repeat
  // it. The accessible name keeps it, for a screen reader moving between buttons.
  const viewButton = buildActionButton({
    label: "View",
    handleClick: openViewer.bind(undefined, view, inspection),
    accessibleName: `View ${inspection.title}`,
  });
  const card = buildGridCard({
    title: inspection.title,
    badges: buildHeaderItems(inspection, catalogEntry),
    content: [description],
    actions: [viewButton],
  });
  return card;
}

/** A cell of the explorer's grid: the mod's card, or the alert of a mod that cannot be inspected. */
export function buildModCell(view: ExplorerView, entry: ModEntry): HTMLElement {
  const content =
    entry.inspection === null
      ? buildFailureAlert(entry.catalogEntry.source, entry.error)
      : buildModCard(view, entry.inspection, entry.catalogEntry);
  const cell = buildGridCell(content);
  return cell;
}
