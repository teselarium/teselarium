import { buildActionIcon } from "./icons.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** The button variants of the base stylesheet; a button without one is the outline button. */
export type ActionVariant =
  "primary" | "outline" | "secondary" | "ghost" | "destructive" | "link";

/** An action button: its text, its click handler, and optionally its variant and an accessible name longer than its text. */
export interface ActionButtonOptions {
  label: string;
  handleClick: (event: MouseEvent) => void;
  variant?: ActionVariant;
  accessibleName?: string;
}

/** The action row: its buttons on one line, wrapping onto more as needed. */
export const ACTIONS_STYLE: PartStyle = {
  part: "actions",
  css: `
    [data-tes-part="actions"] { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); }
  `,
};

/**
 * A button of an action: a `<button type="button">` with the action's icon
 * before its text when the text names one (see icons.ts), and its variant.
 */
export function buildActionButton(
  options: ActionButtonOptions,
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  const icon = buildActionIcon(options.label);
  if (icon !== null) {
    button.append(icon);
  }
  button.append(options.label);
  if (options.variant !== undefined) {
    button.dataset.tesVariant = options.variant;
  }
  if (options.accessibleName !== undefined) {
    button.setAttribute("aria-label", options.accessibleName);
  }
  button.addEventListener("click", options.handleClick);
  return button;
}

/** An icon button: the action whose icon it shows, the accessible name that says what it acts on, its click handler and optionally its variant. */
export interface IconButtonOptions {
  action: string;
  accessibleName: string;
  handleClick: (event: MouseEvent) => void;
  variant?: ActionVariant;
}

/**
 * A button that shows only the icon of an action (see icons.ts), such as
 * "View": a `<button type="button" data-tes-size="icon">`, which the base
 * stylesheet draws as a square, named by `aria-label`, such as
 * "View Kallocain", since its icon says nothing to a screen reader. Throws
 * for an action that has no icon, as a button without one would be empty.
 */
export function buildIconButton(options: IconButtonOptions): HTMLButtonElement {
  const icon = buildActionIcon(options.action);
  if (icon === null) {
    throw new Error(
      `The icon button "${options.accessibleName}" names the action "${options.action}", which has no icon in ui/icons.ts.`,
    );
  }
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tesSize = "icon";
  button.setAttribute("aria-label", options.accessibleName);
  if (options.variant !== undefined) {
    button.dataset.tesVariant = options.variant;
  }
  button.append(icon);
  button.addEventListener("click", options.handleClick);
  return button;
}

/** A title that opens another view: a link button, `link` colored and underlined, without an icon. */
export function buildLinkButton(
  text: string,
  handleClick: (event: MouseEvent) => void,
): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.tesVariant = "link";
  button.textContent = text;
  button.addEventListener("click", handleClick);
  return button;
}

/** An action row: `<div data-tes-part="actions">` holding the buttons, the primary one first. */
export function buildActionRow(buttons: HTMLElement[]): HTMLElement {
  addPartStyle(ACTIONS_STYLE);
  const row = document.createElement("div");
  row.dataset.tesPart = "actions";
  row.append(...buttons);
  return row;
}
