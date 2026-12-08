import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/**
 * The declarations that hide an element from sight but keep it for
 * assistive technology. The stacking table hides its header row with them
 * in a narrow frame, so both share this one rule.
 */
export const VISUALLY_HIDDEN_DECLARATIONS =
  "position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap;";

/** Text kept for assistive technology only. */
export const VISUALLY_HIDDEN_STYLE: PartStyle = {
  part: "visually-hidden",
  css: `
    [data-tes-part="visually-hidden"] { ${VISUALLY_HIDDEN_DECLARATIONS} }
  `,
};

/** Text for assistive technology only: `<span data-tes-part="visually-hidden">`, such as a field's name that a visible column heading already shows. */
export function buildVisuallyHidden(text: string): HTMLElement {
  addPartStyle(VISUALLY_HIDDEN_STYLE);
  const hidden = document.createElement("span");
  hidden.dataset.tesPart = "visually-hidden";
  hidden.textContent = text;
  return hidden;
}
