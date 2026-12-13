import {
  buildDetailsSection,
  buildModHeader,
  buildPermissionsSection,
} from "./metadata_card.ts";
import { buildCollectionSection, buildRunActions } from "./run_choices.ts";
import type { ViewerView } from "./viewer_view.ts";

// Layout only: the colors, borders and fonts come from the theme and the
// shared parts (default_mods/ui/).
const VIEWER_STYLE = `
  dd code { overflow-wrap: anywhere; }
  form { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); }
  input[type="text"] { flex: 1; min-width: min(100%, 16rem); }
`;

export function addViewerStyle(): void {
  const style = document.createElement("style");
  style.textContent = VIEWER_STYLE;
  document.head.append(style);
}

/**
 * The viewed mod: its header card with the run actions, the messages,
 * "Where it comes from" for a user mod, then "Details", "Permissions" and
 * "Run with a collection".
 */
export function renderInspection(view: ViewerView): void {
  document.body.replaceChildren(
    buildModHeader(view.inspection, buildRunActions(view)),
    view.messages,
    view.userEntry,
    buildDetailsSection(view.inspection, view.apiVersion),
    buildPermissionsSection(view.inspection),
    buildCollectionSection(view),
  );
}
