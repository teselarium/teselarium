import { buildActionButton } from "../../ui/actions.ts";
import { isStoredCollection, startCollectionEditing } from "./edit_start.ts";
import type { CollectionEditKind } from "./edit_start.ts";
import type { ViewerView } from "./viewer_view.ts";

function editCollection(view: ViewerView, kind: CollectionEditKind): void {
  void startCollectionEditing(view, kind);
}

/** The header card's action: "Edit" for a collection stored in this browser, "Edit a copy" for any other, an outline button. */
export function buildCollectionActions(view: ViewerView): HTMLElement[] {
  const kind: CollectionEditKind = isStoredCollection(view) ? "edit" : "copy";
  const actions = [
    buildActionButton({
      label: kind === "edit" ? "Edit" : "Edit a copy",
      handleClick: editCollection.bind(undefined, view, kind),
    }),
  ];
  return actions;
}
