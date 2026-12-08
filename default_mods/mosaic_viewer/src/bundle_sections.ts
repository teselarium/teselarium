import type { CollectionInspection, ModInspection } from "../../mod_api.d.ts";
import { buildLinkButton } from "../../ui/actions.ts";
import { buildFailureAlert } from "../../ui/alerts.ts";
import { buildApiRangeDescription } from "../../ui/api_range.ts";
import { buildBadge } from "../../ui/badges.ts";
import { buildCardSection, replaceCardContent } from "../../ui/card_section.ts";
import { buildDataList } from "../../ui/data_list.ts";
import { buildEmptyState } from "../../ui/empty_state.ts";
import { describeError } from "./error_messages.ts";
import { openViewer } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** A card section that says it is loading, until its inspection settles. */
export function buildLoadingSection(title: string, what: string): HTMLElement {
  const loading = document.createElement("p");
  loading.textContent = `Loading ${what}…`;
  const section = buildCardSection(title, [loading]);
  section.setAttribute("aria-busy", "true");
  return section;
}

/** Replaces a loading section's content under its heading, and ends the busy state. */
function fillSection(section: HTMLElement, content: HTMLElement): void {
  replaceCardContent(section, [content]);
  section.removeAttribute("aria-busy");
}

/** A title that opens its viewer: a link button, since it goes to another page. */
function buildTitleButton(
  view: ViewerView,
  title: string,
  viewer: string,
  target: string,
): HTMLButtonElement {
  const button = buildLinkButton(
    title,
    openViewer.bind(undefined, view, viewer, target),
  );
  return button;
}

function buildModDetails(
  view: ViewerView,
  modInspection: ModInspection,
): HTMLElement {
  const details = buildDataList([
    {
      term: "Title",
      value: buildTitleButton(
        view,
        modInspection.title,
        view.modViewer,
        modInspection.source,
      ),
    },
    {
      term: "Version",
      value: buildBadge(modInspection.version, "secondary"),
    },
    {
      term: "API range",
      value: buildApiRangeDescription(modInspection, view.apiVersion),
    },
  ]);
  return details;
}

function describeTileCount(count: number): string {
  if (count === 1) {
    return "1 tile";
  }
  const tileCount = `${count} tiles`;
  return tileCount;
}

function buildCollectionDetails(
  view: ViewerView,
  collectionInspection: CollectionInspection,
): HTMLElement {
  const details = buildDataList([
    {
      term: "Title",
      value: buildTitleButton(
        view,
        collectionInspection.title,
        view.collectionViewer,
        collectionInspection.source,
      ),
    },
    {
      term: "Tiles",
      value: describeTileCount(collectionInspection.tiles.length),
    },
  ]);
  return details;
}

/** Inspects the mosaic's mod and fills "Mod": its title, version and API range, or an alert. */
export async function showMod(
  view: ViewerView,
  section: HTMLElement,
): Promise<void> {
  const address = view.inspection.mod;
  try {
    const modInspection = await view.engine.request("mods.inspect", {
      mod: address,
    });
    fillSection(section, buildModDetails(view, modInspection));
  } catch (error) {
    fillSection(section, buildFailureAlert(address, describeError(error)));
  }
}

/** Inspects the mosaic's collection and fills "Collection": its title and number of tiles, the empty state "No collection", or an alert. */
export async function showCollection(
  view: ViewerView,
  section: HTMLElement,
): Promise<void> {
  const address = view.inspection.collection;
  if (address === null) {
    fillSection(section, buildEmptyState("No collection"));
    return;
  }
  try {
    const collectionInspection = await view.engine.request(
      "collections.inspect",
      { collection: address },
    );
    fillSection(section, buildCollectionDetails(view, collectionInspection));
  } catch (error) {
    fillSection(section, buildFailureAlert(address, describeError(error)));
  }
}
