import { buildStatusMessage } from "./alerts.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

// The tabs of an editor's edit mode: "Form" and the source tab, which its
// user labels ("YAML" for mosaics and collections), each with its panel.

/** The tab an editor shows. */
export type EditTab = "form" | "source";

/** The id of the form's panel; its tab is `<id>-tab`. */
const FORM_PANEL_ID = "draft-form";

/** The tabs, their panels, and the note that says why the Form tab is unavailable. */
export interface EditTabs {
  list: HTMLElement;
  formTab: HTMLButtonElement;
  sourceTab: HTMLButtonElement;
  formNote: HTMLElement;
  formPanel: HTMLElement;
  sourcePanel: HTMLElement;
}

/** The tab list and the panels, each set apart from what is above it. */
export const EDIT_TABS_STYLE: PartStyle = {
  part: "edit-tabs",
  css: `
    [role="tablist"] { margin-top: var(--tes-space-4); }
    [role="tabpanel"] { margin-top: var(--tes-space-4); }
  `,
};

function buildTab(label: string, panelId: string): HTMLButtonElement {
  const tab = document.createElement("button");
  tab.type = "button";
  tab.setAttribute("role", "tab");
  tab.id = `${panelId}-tab`;
  tab.setAttribute("aria-controls", panelId);
  tab.textContent = label;
  return tab;
}

function buildPanel(id: string): HTMLElement {
  const panel = document.createElement("section");
  panel.id = id;
  panel.setAttribute("role", "tabpanel");
  panel.setAttribute("aria-labelledby", `${id}-tab`);
  return panel;
}

/**
 * The "Form" tab and the source tab, labeled `sourceLabel`, in a tab list
 * named "Draft views", with their panels: `#draft-form`, and
 * `#draft-<label in lower case>`, such as `#draft-yaml`. Its user listens
 * to the tabs with `listenToEditTabs`.
 */
export function buildEditTabs(sourceLabel: string): EditTabs {
  addPartStyle(EDIT_TABS_STYLE);
  const sourcePanelId = `draft-${sourceLabel.toLowerCase()}`;
  const list = document.createElement("div");
  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Draft views");
  const tabs: EditTabs = {
    list,
    formTab: buildTab("Form", FORM_PANEL_ID),
    sourceTab: buildTab(sourceLabel, sourcePanelId),
    formNote: document.createElement("div"),
    formPanel: buildPanel(FORM_PANEL_ID),
    sourcePanel: buildPanel(sourcePanelId),
  };
  list.append(tabs.formTab, tabs.sourceTab);
  return tabs;
}

/** Calls `handleSelect` with the tab the user presses. */
export function listenToEditTabs(
  tabs: EditTabs,
  handleSelect: (tab: EditTab) => void,
): void {
  tabs.formTab.addEventListener("click", handleSelect.bind(undefined, "form"));
  tabs.sourceTab.addEventListener(
    "click",
    handleSelect.bind(undefined, "source"),
  );
}

/** Marks `tab` as selected and shows its panel only. */
export function selectEditTab(tabs: EditTabs, tab: EditTab): void {
  const isForm = tab === "form";
  tabs.formTab.setAttribute("aria-selected", String(isForm));
  tabs.sourceTab.setAttribute("aria-selected", String(!isForm));
  tabs.formPanel.hidden = !isForm;
  tabs.sourcePanel.hidden = isForm;
}

/**
 * Enables the Form tab, or disables it while the source cannot be read,
 * with a note: "The form is unavailable until the <source> can be read",
 * then the reason, when there is one.
 */
export function setFormReadable(
  tabs: EditTabs,
  isReadable: boolean,
  reason: string | null,
): void {
  tabs.formTab.disabled = !isReadable;
  if (isReadable) {
    tabs.formNote.replaceChildren();
    return;
  }
  const source = tabs.sourceTab.textContent;
  const ending = reason === null ? "." : `: ${reason}`;
  tabs.formNote.replaceChildren(
    buildStatusMessage(
      `The form is unavailable until the ${source} can be read${ending}`,
    ),
  );
}
