import type { Catalog } from "../../mod_api.d.ts";
import {
  buildUserEntrySection,
  findUserEntry,
} from "../../ui/user_entry_section.ts";
import type { UserEntryAction } from "../../ui/user_entry_section.ts";
import { showError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** What a user mosaic offers: its file's update, export and history, its folder's export, and its removal. */
const MOSAIC_ACTIONS: readonly UserEntryAction[] = [
  "update",
  "export",
  "history",
  "exportFolder",
  "remove",
];

function inspectAnew(view: ViewerView): void {
  void view.onUpdated();
}

/**
 * Shows "Where it comes from" (the shared user entry section) when the
 * catalog lists the viewed mosaic as the user's, and nothing otherwise, in
 * place of what was shown.
 */
export function showProvenance(view: ViewerView, catalog: Catalog): void {
  const entry = findUserEntry(catalog.mosaics, view.inspection.source);
  if (entry === null) {
    view.provenance.replaceChildren();
    return;
  }
  view.provenance.replaceChildren(
    buildUserEntrySection({
      engine: view.engine,
      kind: "mosaic",
      entry,
      actions: MOSAIC_ACTIONS,
      messages: view.messages,
      showError: showError.bind(undefined, view),
      onUpdated: inspectAnew.bind(undefined, view),
    }),
  );
}

/** Reads the catalog and shows the provenance. A catalog that cannot be read shows none. */
export async function readProvenance(view: ViewerView): Promise<void> {
  try {
    const catalog = await view.engine.request("catalog.list", {});
    showProvenance(view, catalog);
  } catch {
    view.provenance.replaceChildren();
  }
}
