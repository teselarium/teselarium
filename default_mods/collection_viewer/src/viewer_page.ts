import type { CollectionInspection } from "../../mod_api.d.ts";
import { renderMessagePage } from "../../ui/page_header.ts";
import { buildCollectionActions } from "./collection_actions.ts";
import { buildCollectionHeader } from "./collection_card.ts";
import { buildEntryIssues } from "./entry_issues.ts";
import { buildTileList } from "./tile_list.ts";
import type { ViewerView } from "./viewer_view.ts";

// Layout only: the colors, borders and fonts come from the theme and the
// shared parts (default_mods/ui/).
const VIEWER_STYLE = `
  section { margin-top: var(--tes-space-4); }
  li { overflow-wrap: anywhere; }
  section[aria-label="Tiles"] > label { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); }
  section[aria-label="Tiles"] > label > input[type="search"] { flex: 1; min-width: min(100%, 16rem); max-width: 24rem; }
  /* Edit mode: the groups of the form, each field's label above it, "Add tiles…" under the tiles, and the picker's buttons. */
  fieldset { display: grid; gap: var(--tes-space-3); min-width: 0; }
  fieldset > button { justify-self: start; }
  form[aria-label="Add tiles"] { display: flex; flex-wrap: wrap; gap: var(--tes-space-2); margin-top: var(--tes-space-4); }
  section[aria-label="Tiles"] > small { display: block; margin: var(--tes-space-2) 0 var(--tes-space-4); }
  section[aria-label="Tiles"] article { padding: var(--tes-space-2) var(--tes-space-4); }
  td > button { white-space: normal; text-align: start; overflow-wrap: anywhere; }
`;

export function addViewerStyle(): void {
  const style = document.createElement("style");
  style.textContent = VIEWER_STYLE;
  document.head.append(style);
}

/** The page while the target is inspected: the region is busy. */
export function renderLoading(title: string): void {
  const loading = document.createElement("p");
  loading.setAttribute("aria-busy", "true");
  loading.textContent = "Loading the collection…";
  renderMessagePage(title, loading);
}

/**
 * The viewed collection: its header card, with "Edit" or "Edit a copy",
 * the messages, its entry issues,
 * if any, "Where it comes from" for a user collection, its tiles, and the
 * status region for errors from opening a tile, empty until one.
 */
export function renderCollection(
  view: ViewerView,
  inspection: CollectionInspection,
): void {
  document.body.replaceChildren(
    buildCollectionHeader(inspection, buildCollectionActions(view)),
    view.messages,
    ...buildEntryIssues(inspection.issues),
    view.userEntry,
    buildTileList(view, inspection),
    view.status,
  );
}
