import {
  buildLoadingSection,
  showCollection,
  showMod,
} from "./bundle_sections.ts";
import { buildMosaicActions } from "./mosaic_actions.ts";
import { readProvenance } from "./provenance_section.ts";
import {
  buildDetailsSection,
  buildMosaicHeader,
  buildPermissionsSection,
} from "./mosaic_card.ts";
import type { ViewerView } from "./viewer_view.ts";

// Layout only: the colors, borders and fonts come from the theme and the
// shared parts (default_mods/ui/).
const VIEWER_STYLE = `
  /* The mod and the collection: one column, two from 40rem, each card as tall as the row. */
  .card-pair { display: grid; grid-template-columns: minmax(0, 1fr); gap: var(--tes-space-4); margin-bottom: var(--tes-space-4); }
  .card-pair > section { display: grid; }
  .card-pair > section > article { margin: 0; }
  @media (min-width: 40rem) {
    .card-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  }
  dd code, td code { overflow-wrap: anywhere; }
  /* Edit mode: the groups of the form, each field's label above it, then the save bar. */
  form { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); margin-top: var(--tes-space-4); }
  [data-tes-part="action-bar"] > form { margin: 0 0 0 auto; }
  section { margin-top: var(--tes-space-4); }
  section[aria-labelledby] { margin-top: 0; }
  [role="tablist"] { margin-top: var(--tes-space-4); }
  [role="tabpanel"] { margin-top: var(--tes-space-4); }
  fieldset { display: grid; gap: var(--tes-space-3); }
  fieldset > p, pre { margin: 0; }
  fieldset h3 { margin: 0 0 var(--tes-space-2); }
  textarea[name="content"] { box-sizing: border-box; width: 100%; max-width: 100%; }
  /* The alias fields and the config's two parts: as many columns at least 14rem wide as fit. */
  .edit-columns { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr)); gap: var(--tes-space-3) var(--tes-space-4); }
  /* The site rows share the header row's columns: each row's host, reason and "Remove" are cells of one grid. */
  .site-rows { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 2fr) auto; align-items: end; gap: var(--tes-space-2); }
  .site-rows > div { display: contents; }
  .site-rows:not(:has([data-show-row])) { display: none; }
  ul[aria-label="Problems"] { padding-left: 0; list-style: none; }
  /* Below 30rem, each site row is a block: its host above its reason, then "Remove", without the header row. */
  @media (max-width: 29.99rem) {
    .site-rows { grid-template-columns: minmax(0, 1fr); gap: var(--tes-space-4); }
    .site-rows > [aria-hidden="true"] { display: none; }
    .site-rows > [data-show-row] { display: grid; gap: var(--tes-space-2); }
    .site-rows > [data-show-row] > button { justify-self: start; }
  }
`;

export function addViewerStyle(): void {
  const style = document.createElement("style");
  style.textContent = VIEWER_STYLE;
  document.head.append(style);
}

/** The mosaic's mod and collection, side by side from 40rem. */
function buildCardPair(
  modSection: HTMLElement,
  collectionSection: HTMLElement,
): HTMLElement {
  const pair = document.createElement("div");
  pair.className = "card-pair";
  pair.append(modSection, collectionSection);
  return pair;
}

/**
 * The viewed mosaic: its header card with the actions, the messages, the
 * "Mod" and "Collection" cards, which load in parallel, "Details",
 * "Permissions", and "Where it comes from" for a user mosaic of the
 * catalog. Resolves once the mod, the collection and the provenance are
 * shown.
 */
export async function renderInspection(view: ViewerView): Promise<void> {
  const modSection = buildLoadingSection("Mod", "the mod");
  const collectionSection = buildLoadingSection("Collection", "the collection");
  document.body.replaceChildren(
    buildMosaicHeader(view.inspection, buildMosaicActions(view)),
    view.messages,
    buildCardPair(modSection, collectionSection),
    buildDetailsSection(view.inspection),
    buildPermissionsSection(view.inspection),
    view.provenance,
  );
  await Promise.all([
    showMod(view, modSection),
    showCollection(view, collectionSection),
    readProvenance(view),
  ]);
}
