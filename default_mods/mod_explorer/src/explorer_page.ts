import { buildCardGrid } from "../../ui/card_grid.ts";
import type { ExplorerView } from "./explorer_view.ts";
import { buildModCell } from "./mod_cards.ts";
import type { ModEntry } from "./mod_entries.ts";

/** Marks the list region busy while the mods load, in place of the list. */
export function showModsLoading(view: ExplorerView): void {
  view.content.setAttribute("aria-busy", "true");
  view.content.textContent = "Loading mods…";
}

/**
 * The page while the mods load: the region is busy, and the status region
 * waits, empty. The layout and look come from the theme and the shared
 * parts (default_mods/ui/), so the explorer has no style of its own.
 */
export function buildExplorerPage(view: ExplorerView, title: string): void {
  const heading = document.createElement("h1");
  heading.textContent = title;
  showModsLoading(view);
  document.body.replaceChildren(heading, view.content, view.status);
}

/** Replaces the loading message with the grid of mods, and ends the busy state. */
export function renderModList(view: ExplorerView, entries: ModEntry[]): void {
  const cells: HTMLElement[] = [];
  for (const entry of entries) {
    cells.push(buildModCell(view, entry));
  }
  view.content.replaceChildren(buildCardGrid(cells));
  view.content.removeAttribute("aria-busy");
}
