import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** A card section's heading is at the text's size: the card names a part of the page, the page's title is its level 1 heading. */
export const CARD_SECTION_STYLE: PartStyle = {
  part: "card-section",
  css: `
    section[aria-labelledby] > article > h2:first-child { font-size: var(--tes-font-size); }
  `,
};

/** The id of a card section's heading, from its title: "Where it comes from" gives `where-it-comes-from-heading`. */
export function readCardHeadingId(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const headingId = `${slug}-heading`;
  return headingId;
}

/**
 * A titled part of a page as a card: a `<section>` named by the `<h2>` of
 * the `<article>` it holds (`aria-labelledby`), then the content.
 */
export function buildCardSection(
  title: string,
  content: (string | Node)[],
): HTMLElement {
  addPartStyle(CARD_SECTION_STYLE);
  const heading = document.createElement("h2");
  heading.id = readCardHeadingId(title);
  heading.textContent = title;
  const card = document.createElement("article");
  card.append(heading, ...content);
  const section = document.createElement("section");
  section.setAttribute("aria-labelledby", heading.id);
  section.append(card);
  return section;
}

/** Replaces a card section's content under its heading. */
export function replaceCardContent(
  section: HTMLElement,
  content: (string | Node)[],
): void {
  const heading = section.querySelector(":scope > article > h2");
  const card = heading?.parentElement ?? null;
  if (heading === null || card === null) {
    throw new Error(
      `The <${section.tagName.toLowerCase()}> is not a card section: it has no <article> with an <h2>.`,
    );
  }
  card.replaceChildren(heading, ...content);
}
