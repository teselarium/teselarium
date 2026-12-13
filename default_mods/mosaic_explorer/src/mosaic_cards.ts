import type { CatalogMosaicEntry, MosaicInspection } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import type { ActionVariant } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import { buildBadge } from "../../ui/badges.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "../../ui/catalog_marks.ts";
import { buildGridCard, buildGridCell } from "../../ui/card_grid.ts";
import type { MosaicEntry } from "./mosaic_entries.ts";
import {
  downloadMosaic,
  exportMosaic,
  openMosaic,
  openViewer,
} from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

/**
 * A card's button. The card's heading names the mosaic, so the visible text
 * does not repeat it. The accessible name keeps it, for a screen reader
 * moving between buttons.
 */
function buildCardButton(
  label: string,
  title: string,
  handleClick: () => void,
  variant?: ActionVariant,
): HTMLButtonElement {
  const button = buildActionButton({
    label,
    handleClick,
    variant,
    accessibleName: `${label} ${title}`,
  });
  return button;
}

/**
 * The card's actions: "Open", its primary action, then "View" and "Export"
 * for a mosaic stored in this browser, whether or not it has unexported
 * changes, as in the viewer, or "Download" for any other, outline buttons.
 */
function buildCardActions(
  view: ExplorerView,
  inspection: MosaicInspection,
  catalogEntry: CatalogMosaicEntry,
): HTMLElement[] {
  const openButton = buildCardButton(
    "Open",
    inspection.title,
    openMosaic.bind(undefined, view, inspection),
    "primary",
  );
  const viewButton = buildCardButton(
    "View",
    inspection.title,
    openViewer.bind(undefined, view, inspection),
  );
  const isStored = catalogEntry.place === "browser";
  const actions = [
    openButton,
    viewButton,
    buildCardButton(
      isStored ? "Export" : "Download",
      inspection.title,
      (isStored ? exportMosaic : downloadMosaic).bind(
        undefined,
        view,
        inspection,
      ),
    ),
  ];
  return actions;
}

/** Who listed the mosaic, under the title, or `null` for the instance catalog's mosaics. */
function describeListedBy(catalogEntry: CatalogMosaicEntry): string | null {
  if (catalogEntry.defaultOf !== null) {
    return `Default mosaic of ${catalogEntry.defaultOf.title}`;
  }
  if (catalogEntry.listedBy === "user") {
    return ADDED_BY_YOU;
  }
  return null;
}

/** "Unexported changes", a warning badge, for a stored mosaic whose text no exported or imported file holds (`changedSinceExport`). */
function buildChangedBadge(): HTMLElement {
  return buildBadge("Unexported changes", "warning");
}

/** The items of the card's header after its title: where its file lives, the mark of who listed it and whether it has unexported changes. */
function buildHeaderItems(catalogEntry: CatalogMosaicEntry): HTMLElement[] {
  const items = [buildPlaceBadge(catalogEntry.place)];
  const listedBy = describeListedBy(catalogEntry);
  if (listedBy !== null) {
    items.push(buildListedByMark(listedBy));
  }
  if (catalogEntry.provenance?.changedSinceExport === true) {
    items.push(buildChangedBadge());
  }
  return items;
}

/** A mosaic as a card: its title and header items, its description and its actions. */
function buildMosaicCard(
  view: ExplorerView,
  inspection: MosaicInspection,
  catalogEntry: CatalogMosaicEntry,
): HTMLElement {
  const description = document.createElement("p");
  description.textContent = inspection.description;
  const card = buildGridCard({
    title: inspection.title,
    badges: buildHeaderItems(catalogEntry),
    content: [description],
    actions: buildCardActions(view, inspection, catalogEntry),
  });
  return card;
}

/** A cell of the explorer's grid: the mosaic's card, or the alert of a mosaic that cannot be inspected. */
export function buildMosaicCell(
  view: ExplorerView,
  entry: MosaicEntry,
): HTMLElement {
  const content =
    entry.inspection === null
      ? buildFailureAlert(entry.catalogEntry.source, entry.error)
      : buildMosaicCard(view, entry.inspection, entry.catalogEntry);
  const cell = buildGridCell(content);
  return cell;
}
