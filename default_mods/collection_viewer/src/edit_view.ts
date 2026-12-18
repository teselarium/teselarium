import type {
  CollectionDraftEdits,
  CollectionDraftValidation,
  InspectedTile,
} from "../../mod_api.d.ts";
import { changeDraftContent, showEditorError } from "../../ui/draft_editor.ts";
import type { DraftEditor } from "../../ui/draft_editor.ts";
import { readTileLabel } from "../../ui/tile_label.ts";
import type { ViewerView } from "./viewer_view.ts";

// The state of the collection viewer's edit mode, and the edits it sends,
// which the form and the picker share.

/** Where edit mode starts: its heading, its first text and addresses, and what leaving and saving do. */
export interface CollectionEditStart {
  /** The page's heading, such as `Edit "Laureates"`. */
  heading: string;
  content: string;
  /** The stored collection it saves over, or `null` for a copy. */
  address: string | null;
  /** For a copy, the address of the collection it copies, or `null`. */
  copiedFrom: string | null;
  storageKey: string;
  onLeave: () => Promise<void>;
  onSaved: (address: string) => Promise<void>;
}

/** A validation, with the text it validated, so the form knows whether it still describes the draft. */
export type CollectionValidation = CollectionDraftValidation & {
  validatedContent: string;
};

/** An item of the `tiles` edit: a tile's address, or the position of an entry that does not resolve. */
export type TileItem = string | { entry: number };

/**
 * A tile of the form, in the draft's order: its item, the tile the table
 * draws (an alert for an entry that does not resolve), and its icon buttons
 * once drawn.
 */
export interface FormTile {
  item: TileItem;
  tile: InspectedTile;
  buttons: HTMLButtonElement[];
}

/** Edit mode of a collection: the shared editor, and what the collection's form adds. Mutable. */
export interface CollectionEditView {
  viewer: ViewerView;
  editor: DraftEditor<CollectionValidation>;
  /** The form's tiles, which its icon buttons and "Add tiles…" change before the draft is validated again. */
  tiles: FormTile[];
  /** The text `tiles` describes. */
  tilesContent: string | null;
  /** The labels `tiles.inspect` read, by address. */
  labels: Map<string, string>;
  /** The edits sent so far: each waits for the one before, so each applies to the text the one before made. */
  edits: Promise<void>;
  /** Whether "Add tiles…" shows the picker in place of the form. */
  isPicking: boolean;
}

/** A tile the form lists by its address: its label once `tiles.inspect` read it, its file name until then. */
export function buildListedTile(
  view: CollectionEditView,
  source: string,
): InspectedTile {
  const tile: InspectedTile = {
    source,
    label: view.labels.get(source) ?? readTileLabel({ source, metadata: {} }),
    metadata: {},
    body: "",
    error: null,
  };
  return tile;
}

/**
 * Applies the form's edits to the draft. A `tiles` edit lists the tiles in
 * their new order, so each entry named by its position is at its place in
 * that list once applied.
 */
async function applyEdits(
  view: CollectionEditView,
  edits: CollectionDraftEdits,
): Promise<void> {
  const editor = view.editor;
  editor.nodes.messages.replaceChildren();
  const params =
    editor.address === null
      ? { content: editor.content, edits }
      : { content: editor.content, collection: editor.address, edits };
  try {
    const result = await editor.engine.request("collections.edit", params);
    changeDraftContent(editor, result.content);
    if (edits.tiles !== undefined) {
      renumberEntries(view);
      view.tilesContent = result.content;
    }
  } catch (error) {
    showEditorError(editor, error);
  }
}

/** The form's tiles, as the `tiles` edit lists them. */
export function listTileItems(view: CollectionEditView): TileItem[] {
  const items: TileItem[] = [];
  for (const formTile of view.tiles) {
    items.push(formTile.item);
  }
  return items;
}

/** Once a `tiles` edit applied, the entries named by their position are at their place in the list. */
function renumberEntries(view: CollectionEditView): void {
  for (const [index, formTile] of view.tiles.entries()) {
    if (typeof formTile.item !== "string") {
      formTile.item = { entry: index + 1 };
    }
  }
}

/** Sends the form's edits after the edits sent before. */
export function sendCollectionEdits(
  view: CollectionEditView,
  edits: CollectionDraftEdits,
): void {
  view.edits = view.edits.then(applyEdits.bind(undefined, view, edits));
}

/** Sends the form's tiles, in their order, as a `tiles` edit. */
export function sendTileOrder(view: CollectionEditView): void {
  const items = listTileItems(view);
  view.edits = view.edits.then(
    applyEdits.bind(undefined, view, { tiles: items }),
  );
}
