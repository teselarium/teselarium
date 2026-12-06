import { buildActionButton, buildActionRow } from "../../ui/actions.ts";
import { buildCardGrid } from "../../ui/card_grid.ts";
import { buildMosaicCell } from "./mosaic_cards.ts";
import type { MosaicEntry } from "./mosaic_entries.ts";
import { addMosaicByUrl, importMosaics } from "./explorer_view.ts";
import type { ExplorerView } from "./explorer_view.ts";

// Layout only: the colors, borders and fonts come from the theme and the
// shared parts (default_mods/ui/). The mark of who listed a mosaic takes a
// line of its own in its card's header.
const EXPLORER_STYLE = `
  header > small { flex-basis: 100%; }
  body > [data-tes-part="actions"] { margin-bottom: var(--tes-space-4); }
`;

/** Marks the list region busy while the mosaics load, in place of the list. */
export function showMosaicsLoading(view: ExplorerView): void {
  view.content.setAttribute("aria-busy", "true");
  view.content.textContent = "Loading mosaics…";
}

/** "Import…" and "Add by URL…", above the list: outline buttons, so "Open" stays the page's primary action. */
function buildToolbar(view: ExplorerView): HTMLElement {
  const toolbar = buildActionRow([
    buildActionButton({
      label: "Import…",
      handleClick: importMosaics.bind(undefined, view),
      variant: "outline",
    }),
    buildActionButton({
      label: "Add by URL…",
      handleClick: addMosaicByUrl.bind(undefined, view),
      variant: "outline",
    }),
  ]);
  return toolbar;
}

/** The page while the mosaics load: the toolbar, the busy region, and the status region, empty. */
export function buildExplorerPage(view: ExplorerView, title: string): void {
  const style = document.createElement("style");
  style.textContent = EXPLORER_STYLE;
  document.head.append(style);
  const heading = document.createElement("h1");
  heading.textContent = title;
  showMosaicsLoading(view);
  document.body.replaceChildren(
    heading,
    buildToolbar(view),
    view.content,
    view.status,
  );
}

/** Replaces the loading message with the list of mosaics, and ends the busy state. */
export function renderMosaicList(
  view: ExplorerView,
  entries: MosaicEntry[],
): void {
  const cells: HTMLElement[] = [];
  for (const entry of entries) {
    cells.push(buildMosaicCell(view, entry));
  }
  view.content.replaceChildren(buildCardGrid(cells));
  view.content.removeAttribute("aria-busy");
}
