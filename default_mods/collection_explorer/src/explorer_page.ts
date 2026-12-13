import { buildCardGrid } from "../../ui/card_grid.ts";
import { buildCatalogToolbar } from "../../ui/catalog_toolbar.ts";
import { describeError } from "./error_messages.ts";
import { buildCollectionCell } from "./collection_cards.ts";
import type { CollectionEntry } from "./collection_entries.ts";
import type { ExplorerView } from "./explorer_view.ts";

/** Marks the list region busy while the collections load, in place of the list. */
export function showCollectionsLoading(view: ExplorerView): void {
  view.content.setAttribute("aria-busy", "true");
  view.content.textContent = "Loading collections…";
}

/**
 * The page while the collections load: the user catalog toolbar, the busy
 * region, and the status region, empty. The layout and look come from the
 * theme and the shared parts (default_mods/ui/), so the explorer has no
 * style of its own.
 */
export function buildExplorerPage(view: ExplorerView, title: string): void {
  const heading = document.createElement("h1");
  heading.textContent = title;
  showCollectionsLoading(view);
  document.body.replaceChildren(
    heading,
    buildCatalogToolbar({
      engine: view.engine,
      status: view.status,
      describeError,
    }),
    view.content,
    view.status,
  );
}

/** Replaces the loading message with the grid of collections, and ends the busy state. */
export function renderCollectionList(
  view: ExplorerView,
  entries: CollectionEntry[],
): void {
  const cells: HTMLElement[] = [];
  for (const entry of entries) {
    cells.push(buildCollectionCell(view, entry));
  }
  view.content.replaceChildren(buildCardGrid(cells));
  view.content.removeAttribute("aria-busy");
}
