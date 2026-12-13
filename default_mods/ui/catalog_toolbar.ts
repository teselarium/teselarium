import type { ModEngine } from "../mod_api.d.ts";
import { buildActionButton, buildActionRow } from "./actions.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** What the toolbar sends its requests with, and where it shows a refusal. */
export interface CatalogToolbarOptions {
  engine: ModEngine;
  /** The explorer's `role="status"` region, emptied before a request. */
  status: HTMLElement;
  /** How the explorer words an engine error. */
  describeError: (error: unknown) => string;
}

/** The toolbar keeps its distance from the list under it. */
export const CATALOG_TOOLBAR_STYLE: PartStyle = {
  part: "catalog-toolbar",
  css: `
    [data-tes-part="catalog-toolbar"] { margin-bottom: var(--tes-space-4); }
  `,
};

function showRefusal(options: CatalogToolbarOptions, error: unknown): void {
  options.status.textContent = options.describeError(error);
}

/** Sends a user catalog request with no params, and shows a refusal in the status region. */
function sendCatalogRequest(
  options: CatalogToolbarOptions,
  method: "userCatalog.import" | "userCatalog.add",
): void {
  options.status.textContent = "";
  const request = options.engine.request(method, {});
  request.catch(showRefusal.bind(undefined, options));
}

/**
 * An explorer's user catalog toolbar, above its list: "Import…", which opens
 * the app's import dialog, and "Add by URL…", the app's "Add by URL" dialog,
 * outline buttons, so a card's primary action stays the page's. A refusal,
 * such as a hidden mod's, is shown in the status region. The explorer lists
 * what they add when it receives `catalog.changed`.
 */
export function buildCatalogToolbar(
  options: CatalogToolbarOptions,
): HTMLElement {
  addPartStyle(CATALOG_TOOLBAR_STYLE);
  const toolbar = document.createElement("div");
  toolbar.dataset.tesPart = "catalog-toolbar";
  toolbar.append(
    buildActionRow([
      buildActionButton({
        label: "Import…",
        handleClick: sendCatalogRequest.bind(
          undefined,
          options,
          "userCatalog.import",
        ),
        variant: "outline",
      }),
      buildActionButton({
        label: "Add by URL…",
        handleClick: sendCatalogRequest.bind(
          undefined,
          options,
          "userCatalog.add",
        ),
        variant: "outline",
      }),
    ]),
  );
  return toolbar;
}
