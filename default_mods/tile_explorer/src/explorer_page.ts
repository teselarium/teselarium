import type { InspectedTile } from "../../mod_api.d.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import { buildCatalogToolbar } from "../../ui/catalog_toolbar.ts";
import { setFinderContent } from "../../ui/tile_finder.ts";
import { describeError } from "./error_messages.ts";
import type { ExplorerView } from "./explorer_view.ts";
import type { TileListing } from "../../ui/tile_listing.ts";

/** Marks the list region busy while the catalog is listed and the first tiles are read, in place of the list. */
export function showTilesLoading(view: ExplorerView): void {
  view.finder.list.setAttribute("aria-busy", "true");
  view.finder.list.textContent = "Loading tiles…";
  view.progress.textContent = "";
  view.collectionAlerts.replaceChildren();
}

/**
 * The page while the tiles load: the user catalog toolbar, the alerts of
 * the collections that cannot be read, the tile finder with its busy list,
 * the reading progress and the status region, both empty. The action bar of
 * selected tiles joins the page, as its last element, once a tile is
 * selected. The layout and
 * look come from the theme and the shared parts (default_mods/ui/), so the
 * explorer has no style of its own.
 */
export function buildExplorerPage(view: ExplorerView, title: string): void {
  const heading = document.createElement("h1");
  heading.textContent = title;
  showTilesLoading(view);
  document.body.replaceChildren(
    heading,
    buildCatalogToolbar({
      engine: view.engine,
      status: view.status,
      describeError,
    }),
    view.collectionAlerts,
    view.finder.element,
    view.progress,
    view.status,
  );
}

/** Shows the alerts of the listing's collections that cannot be inspected. */
export function renderCollectionAlerts(
  view: ExplorerView,
  listing: TileListing,
): void {
  const alerts: HTMLElement[] = [];
  for (const failure of listing.failedCollections) {
    alerts.push(buildFailureAlert(failure.source, failure.error));
  }
  view.collectionAlerts.replaceChildren(...alerts);
}

/** Gives the finder the tiles read so far, which draws them, and ends the busy state. */
export function renderReadTiles(
  view: ExplorerView,
  tiles: readonly InspectedTile[],
): void {
  setFinderContent(view.finder, {
    tiles,
    membership: view.listing.membership,
    collections: view.listing.collections,
  });
  view.finder.list.removeAttribute("aria-busy");
}
