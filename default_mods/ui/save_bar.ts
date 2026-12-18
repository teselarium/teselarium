import { buildActionBar } from "./action_bar.ts";
import { buildActionButton } from "./actions.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

// The save bar of an editor's edit mode: an action bar with the draft's
// status, then "Save" and "Cancel".

/** The save bar's form: its buttons at the end of the bar, wrapping as needed. */
export const SAVE_BAR_STYLE: PartStyle = {
  part: "save-bar",
  css: `
    [data-tes-part="action-bar"] > form[aria-label="Draft"] { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); margin: 0 0 0 auto; }
  `,
};

/** What the save bar holds, and what its buttons do. */
export interface SaveBarOptions {
  /** The draft's status, before the buttons, such as the mosaic's tile count. */
  status: HTMLElement;
  /** "Save", a `<button type="submit">`, which its user disables while a save runs. */
  saveButton: HTMLButtonElement;
  handleSave: () => void;
  handleCancel: () => void;
}

/** "Save", the page's one primary action: a submit button, the base stylesheet's primary button. */
export function buildSaveButton(): HTMLButtonElement {
  const saveButton = document.createElement("button");
  saveButton.type = "submit";
  saveButton.textContent = "Save";
  return saveButton;
}

function handleSaveClick(handleSave: () => void, event: MouseEvent): void {
  // The sandbox has no `allow-forms`: the form is never submitted.
  event.preventDefault();
  handleSave();
}

/**
 * The save bar: the status, then a form named "Draft" with "Save" and
 * "Cancel", in an action bar at the bottom of the frame while the page
 * scrolls, as the page's last element.
 */
export function buildSaveBar(options: SaveBarOptions): HTMLElement {
  addPartStyle(SAVE_BAR_STYLE);
  const form = document.createElement("form");
  form.setAttribute("aria-label", "Draft");
  options.saveButton.addEventListener(
    "click",
    handleSaveClick.bind(undefined, options.handleSave),
  );
  const cancelButton = buildActionButton({
    label: "Cancel",
    handleClick: options.handleCancel,
  });
  form.append(options.saveButton, cancelButton);
  const bar = buildActionBar([options.status, form]);
  return bar;
}
