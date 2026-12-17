import type { Catalog } from "../../mod_api.d.ts";
import {
  buildUserEntrySection,
  findUserEntry,
} from "../../ui/user_entry_section.ts";
import type { UserEntryAction } from "../../ui/user_entry_section.ts";
import { showEntryError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** What a user tile offers: its file's export, and its removal from the catalog. */
const TILE_ACTIONS: readonly UserEntryAction[] = ["export", "remove"];

/** A tile offers no update, so the section never calls back after one. */
function ignoreUpdate(): void {}

/**
 * Shows "Where it comes from" (the shared user entry section) when the
 * catalog lists the viewed tile as the user's: "Export" and "Remove" for a
 * stored tile, "Remove" for one added by URL. Shows nothing for any other
 * tile, in place of what was shown.
 */
export function showUserTile(view: ViewerView, catalog: Catalog): void {
  const entry = findUserEntry(catalog.tiles, view.tile.source);
  if (entry === null) {
    view.userEntry.replaceChildren();
    return;
  }
  view.userEntry.replaceChildren(
    buildUserEntrySection({
      engine: view.engine,
      kind: "tile",
      entry,
      actions: TILE_ACTIONS,
      messages: view.messages,
      showError: showEntryError.bind(undefined, view),
      onUpdated: ignoreUpdate,
    }),
  );
}

/** Reads the catalog and shows the user tile's section. A catalog that cannot be read shows none. */
export async function readUserTile(view: ViewerView): Promise<void> {
  try {
    const catalog = await view.engine.request("catalog.list", {});
    showUserTile(view, catalog);
  } catch {
    view.userEntry.replaceChildren();
  }
}
