import { buildActionRow } from "./actions.ts";
import { buildDataList } from "./data_list.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** What a viewer's header card shows. An empty description is left out, and so is the action row without actions. */
export interface PageHeaderContent {
  title: string;
  badges: HTMLElement[];
  description: string;
  source: string;
  actions: HTMLElement[];
}

/** The header card: the title and its badges on a line, wrapping, then the description, the source and the actions. */
export const PAGE_HEADER_STYLE: PartStyle = {
  part: "page-header",
  css: `
    [data-tes-part="page-header"] > header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); }
    [data-tes-part="page-header"] > header > h1 { margin: 0; min-width: 0; overflow-wrap: anywhere; }
    [data-tes-part="page-header"] > [data-tes-part="actions"] { margin-top: var(--tes-space-4); }
  `,
};

/**
 * A viewer's header card: `<article data-tes-part="page-header">` holding a
 * `<header>` with the title as the page's level 1 heading and its badges,
 * then the description, the source as a data list, and the action row.
 */
export function buildPageHeader(content: PageHeaderContent): HTMLElement {
  addPartStyle(PAGE_HEADER_STYLE);
  const heading = document.createElement("h1");
  heading.textContent = content.title;
  const header = document.createElement("header");
  header.append(heading, ...content.badges);
  const card = document.createElement("article");
  card.dataset.tesPart = "page-header";
  card.append(header);
  if (content.description !== "") {
    const description = document.createElement("p");
    description.textContent = content.description;
    card.append(description);
  }
  card.append(buildDataList([{ term: "Source", value: content.source }]));
  if (content.actions.length > 0) {
    card.append(buildActionRow(content.actions));
  }
  return card;
}

/** A page with only a title and a message, when a viewer or an explorer has nothing to show. */
export function renderMessagePage(title: string, message: HTMLElement): void {
  const heading = document.createElement("h1");
  heading.textContent = title;
  document.body.replaceChildren(heading, message);
}
