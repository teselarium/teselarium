import type { Catalog } from "../../mod_api.d.ts";
import {
  buildUserEntrySection,
  findUserEntry,
} from "../../ui/user_entry_section.ts";
import type { UserEntryAction } from "../../ui/user_entry_section.ts";
import { renderInspection } from "./viewer_page.ts";
import { showError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** What a user mod offers: its update from its folder, its `.zip`, and its removal with its files. */
const MOD_ACTIONS: readonly UserEntryAction[] = ["update", "export", "remove"];

/**
 * Shows "Where it comes from" (the shared user entry section) when the
 * catalog lists the viewed mod as the user's, and nothing otherwise, in
 * place of what was shown.
 */
export function showUserMod(view: ViewerView, catalog: Catalog): void {
  const entry = findUserEntry(catalog.mods, view.inspection.source);
  if (entry === null) {
    view.userEntry.replaceChildren();
    return;
  }
  view.userEntry.replaceChildren(
    buildUserEntrySection({
      engine: view.engine,
      kind: "mod",
      entry,
      actions: MOD_ACTIONS,
      messages: view.messages,
      showError: showError.bind(undefined, view),
      onUpdated: showUpdatedMod.bind(undefined, view),
    }),
  );
}

/** Reads the catalog and shows the user mod's section. A catalog that cannot be read shows none. */
export async function readUserMod(view: ViewerView): Promise<void> {
  try {
    const catalog = await view.engine.request("catalog.list", {});
    showUserMod(view, catalog);
  } catch {
    view.userEntry.replaceChildren();
  }
}

/** After an update: the mod inspected anew and shown again, with its section. */
async function showModAnew(view: ViewerView): Promise<void> {
  try {
    view.inspection = await view.engine.request("mods.inspect", {
      mod: view.target,
    });
  } catch (error) {
    showError(view, error);
    return;
  }
  view.collectionInput = null;
  renderInspection(view);
  await readUserMod(view);
}

function showUpdatedMod(view: ViewerView): void {
  void showModAnew(view);
}
