import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** An empty state is quiet text: it says what is missing without drawing a box. */
export const EMPTY_STATE_STYLE: PartStyle = {
  part: "empty",
  css: `
    [data-tes-part="empty"] { margin: 0; color: var(--tes-muted-foreground); }
  `,
};

/** An empty state: a sentence that says what is missing, such as "No aliases", in place of "(none)". */
export function buildEmptyState(text: string): HTMLElement {
  addPartStyle(EMPTY_STATE_STYLE);
  const emptyState = document.createElement("p");
  emptyState.dataset.tesPart = "empty";
  emptyState.textContent = text;
  return emptyState;
}
