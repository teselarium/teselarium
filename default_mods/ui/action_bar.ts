import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/**
 * The action bar stays at the bottom of the frame while the page scrolls.
 * It is sticky, not fixed: it keeps its place at the end of the page, so
 * scrolled to the end it sits under the content and never covers it.
 */
export const ACTION_BAR_STYLE: PartStyle = {
  part: "action-bar",
  css: `
    [data-tes-part="action-bar"] { position: sticky; bottom: 0; z-index: 1; display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2) var(--tes-space-4); margin-top: var(--tes-space-4); padding: var(--tes-space-3) 0; border-top-width: 1px; border-top-style: solid; border-top-color: var(--tes-border); background-color: var(--tes-background); }
    [data-tes-part="action-bar"] > form { display: flex; flex-wrap: wrap; align-items: end; gap: var(--tes-space-2); }
  `,
};

/** An action bar: `<div data-tes-part="action-bar">` holding the page's actions and their status, as the page's last element. */
export function buildActionBar(content: HTMLElement[]): HTMLElement {
  addPartStyle(ACTION_BAR_STYLE);
  const bar = document.createElement("div");
  bar.dataset.tesPart = "action-bar";
  bar.append(...content);
  return bar;
}
