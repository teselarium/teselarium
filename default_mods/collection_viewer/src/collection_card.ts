import type { CollectionInspection } from "../../mod_api.d.ts";
import { buildPageHeader } from "../../ui/page_header.ts";

/** The collection's header card: its title, its description and its source. The viewer has no actions of its own. */
export function buildCollectionHeader(
  inspection: CollectionInspection,
): HTMLElement {
  const header = buildPageHeader({
    title: inspection.title,
    badges: [],
    description: inspection.description,
    source: inspection.source,
    actions: [],
  });
  return header;
}
