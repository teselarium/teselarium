import type { CollectionInspection } from "../../mod_api.d.ts";
import { buildPageHeader } from "../../ui/page_header.ts";

/** The collection's header card: its title, its description, its source and its actions. */
export function buildCollectionHeader(
  inspection: CollectionInspection,
  actions: HTMLElement[],
): HTMLElement {
  const header = buildPageHeader({
    title: inspection.title,
    badges: [],
    description: inspection.description,
    source: inspection.source,
    actions,
  });
  return header;
}
