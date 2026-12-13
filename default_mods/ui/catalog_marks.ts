import type { CatalogPlace } from "../mod_api.d.ts";
import { buildBadge } from "./badges.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** The mark of who listed an entry takes a line of its own in a card's header. */
export const LISTED_BY_STYLE: PartStyle = {
  part: "listed-by",
  css: `
    [data-tes-part="listed-by"] { flex-basis: 100%; }
  `,
};

/** The mark of an entry the user listed. */
export const ADDED_BY_YOU = "Added by you";

/**
 * Where an entry's file lives, after its title: "Browser", a secondary
 * badge, for a file stored in this browser, or "Remote", an outline badge.
 */
export function buildPlaceBadge(place: CatalogPlace): HTMLElement {
  const badge =
    place === "browser"
      ? buildBadge("Browser", "secondary")
      : buildBadge("Remote", "outline");
  return badge;
}

/**
 * The mark of who listed an entry, under its title, such as "Added by you":
 * a `<small>`, not a `<p>`, so the card's first paragraph stays its
 * description.
 */
export function buildListedByMark(text: string): HTMLElement {
  addPartStyle(LISTED_BY_STYLE);
  const mark = document.createElement("small");
  mark.dataset.tesPart = "listed-by";
  mark.textContent = text;
  return mark;
}
