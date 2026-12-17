import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** A form control a field holds. */
export type FieldControl =
  HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

/** A field: its name, as text and nodes such as a badge, and its control. */
export interface FieldOptions {
  name: (string | Node)[];
  control: FieldControl;
}

/**
 * A field is one column: its name above its control, the control as wide as
 * the field, and the field as narrow as its container allows. The name's
 * parts, such as a "required" badge, sit on one line, wrapping as needed.
 */
export const FIELD_STYLE: PartStyle = {
  part: "field",
  css: `
    [data-tes-part="field"] { display: flex; flex-direction: column; gap: var(--tes-space-1); min-width: 0; }
    [data-tes-part="field"] > span { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); }
    [data-tes-part="field"] > :is(input, select, textarea) { box-sizing: border-box; width: 100%; max-width: 100%; }
  `,
};

/**
 * A field: `<label data-tes-part="field">` holding a `<span>` with its name,
 * then its control, so the name is the control's accessible name without
 * an id. A name kept for assistive technology only is a visually hidden
 * part inside the span.
 */
export function buildField(options: FieldOptions): HTMLElement {
  addPartStyle(FIELD_STYLE);
  const name = document.createElement("span");
  name.append(...options.name);
  const field = document.createElement("label");
  field.dataset.tesPart = "field";
  field.append(name, options.control);
  return field;
}
