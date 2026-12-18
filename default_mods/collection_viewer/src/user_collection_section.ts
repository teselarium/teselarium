import type { Catalog } from "../../mod_api.d.ts";
import {
  buildUserEntrySection,
  findUserEntry,
} from "../../ui/user_entry_section.ts";
import type { UserEntryAction } from "../../ui/user_entry_section.ts";
import { renderCollection } from "./viewer_page.ts";
import { inspectTarget, showError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** What a user collection offers: its file's update, export and history, and its removal, which keeps its tiles. */
const COLLECTION_ACTIONS: readonly UserEntryAction[] = [
  "update",
  "export",
  "history",
  "remove",
];

/**
 * Shows "Where it comes from" (the shared user entry section) when the
 * catalog lists the viewed collection as the user's, and nothing otherwise,
 * in place of what was shown.
 */
export function showUserCollection(view: ViewerView, catalog: Catalog): void {
  const entry = findUserEntry(catalog.collections, view.inspection.source);
  if (entry === null) {
    view.userEntry.replaceChildren();
    return;
  }
  view.userEntry.replaceChildren(
    buildUserEntrySection({
      engine: view.engine,
      kind: "collection",
      entry,
      actions: COLLECTION_ACTIONS,
      messages: view.messages,
      showError: showError.bind(undefined, view),
      onUpdated: showUpdatedCollection.bind(undefined, view),
    }),
  );
}

/** Reads the catalog and shows the user collection's section. A catalog that cannot be read shows none. */
export async function readUserCollection(view: ViewerView): Promise<void> {
  try {
    const catalog = await view.engine.request("catalog.list", {});
    showUserCollection(view, catalog);
  } catch {
    view.userEntry.replaceChildren();
  }
}

/** After an update, a restore or a save: the collection inspected anew and shown again, with its section. */
export async function showCollectionAnew(view: ViewerView): Promise<void> {
  const reading = await inspectTarget(view.engine, view.target);
  if (reading.inspection === null) {
    showError(view, reading.error);
    return;
  }
  view.inspection = reading.inspection;
  renderCollection(view, reading.inspection);
  await readUserCollection(view);
}

function showUpdatedCollection(view: ViewerView): void {
  void showCollectionAnew(view);
}
