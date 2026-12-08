import type { ModOpenParams, MosaicOpenParams } from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildCardSection } from "../../ui/card_section.ts";
import { checkMod } from "./mod_check.ts";
import { readTypedCollection, showError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

const COLLECTION_FIELD_ID = "collection-address";

/** Opens the viewed mod with a collection, or without tiles when `collection` is `null`. */
function openMod(view: ViewerView, collection: string | null): void {
  const params: ModOpenParams = { mod: view.inspection.source };
  if (collection !== null) {
    params.collection = collection;
  }
  view.messages.replaceChildren();
  const request = view.engine.request("mods.open", params);
  request.catch(showError.bind(undefined, view));
}

/** Opens the viewed mod's default mosaic, which names the mod and its collection. */
function openDefaultMosaic(view: ViewerView, defaultMosaic: string): void {
  const params: MosaicOpenParams = { mosaic: defaultMosaic };
  view.messages.replaceChildren();
  const request = view.engine.request("mosaics.open", params);
  request.catch(showError.bind(undefined, view));
}

function runWithoutTiles(view: ViewerView): void {
  openMod(view, null);
}

function runWithTypedCollection(view: ViewerView, event: MouseEvent): void {
  event.preventDefault();
  const collection = readTypedCollection(view);
  if (collection === null) {
    return;
  }
  openMod(view, collection);
}

/**
 * The header card's actions: "Open default mosaic", when the mod declares
 * one, the page's one primary action, then "Run without tiles" and "Check
 * mod".
 */
export function buildRunActions(view: ViewerView): HTMLElement[] {
  const actions: HTMLElement[] = [];
  const defaultMosaic = view.inspection.defaultMosaic;
  if (defaultMosaic !== null) {
    actions.push(
      buildActionButton({
        label: "Open default mosaic",
        handleClick: openDefaultMosaic.bind(undefined, view, defaultMosaic),
        variant: "primary",
      }),
    );
  }
  actions.push(
    buildActionButton({
      label: "Run without tiles",
      handleClick: runWithoutTiles.bind(undefined, view),
    }),
    buildActionButton({
      label: "Check mod",
      handleClick: checkMod.bind(undefined, view),
    }),
  );
  return actions;
}

/**
 * "Run with a collection", a card of its own: the collection address and its
 * submit button, an outline button, so the page keeps one primary action.
 * Enter in the field clicks it, as in any form.
 */
export function buildCollectionSection(view: ViewerView): HTMLElement {
  const form = document.createElement("form");
  form.setAttribute("aria-label", "Run with a collection");
  const label = document.createElement("label");
  label.htmlFor = COLLECTION_FIELD_ID;
  label.textContent = "Collection address";
  const input = document.createElement("input");
  input.id = COLLECTION_FIELD_ID;
  input.type = "text";
  input.inputMode = "url";
  input.placeholder =
    "./collection.yaml or https://example.org/collection.yaml";
  view.collectionInput = input;
  const runButton = document.createElement("button");
  runButton.type = "submit";
  runButton.dataset.tesVariant = "outline";
  runButton.textContent = "Run with this collection";
  runButton.addEventListener(
    "click",
    runWithTypedCollection.bind(undefined, view),
  );
  form.append(label, input, runButton);
  const section = buildCardSection("Run with a collection", [form]);
  return section;
}
