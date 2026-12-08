import { buildActionRow } from "./actions.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** What an explorer's card shows: its title, its badges, its content (the description first) and its actions. */
export interface GridCardContent {
  title: string;
  badges: HTMLElement[];
  content: HTMLElement[];
  actions: HTMLElement[];
}

/**
 * The grid: as many columns of at least 16rem as fit, one on a phone. Each
 * card is a column as tall as its row, whose action row is pushed to its
 * bottom, so the actions of a row's cards line up.
 */
export const CARD_GRID_STYLE: PartStyle = {
  part: "card-grid",
  css: `
    [data-tes-part="card-grid"] { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr)); gap: var(--tes-space-4); margin: 0; padding: 0; list-style: none; }
    [data-tes-part="card-grid"] > li { display: grid; min-width: 0; }
    [data-tes-part="card-grid"] > li > * { margin: 0; }
    [data-tes-part="card-grid"] > li > article { display: flex; flex-direction: column; }
    [data-tes-part="card-grid"] > li > article > header { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-1) var(--tes-space-2); }
    [data-tes-part="card-grid"] > li > article > header > h2 { flex: 1 1 auto; min-width: 0; margin: 0; overflow-wrap: anywhere; }
    [data-tes-part="card-grid"] > li > article > [data-tes-part="actions"] { margin-top: auto; padding-top: var(--tes-space-4); }
  `,
};

/**
 * An explorer's card: an `<article>` with a `<header>` holding the title as
 * a level 2 heading and the badges, then the content, then the action row,
 * always its last child.
 */
export function buildGridCard(content: GridCardContent): HTMLElement {
  const heading = document.createElement("h2");
  heading.textContent = content.title;
  const header = document.createElement("header");
  header.append(heading, ...content.badges);
  const card = document.createElement("article");
  card.append(header, ...content.content, buildActionRow(content.actions));
  return card;
}

/** A cell of the grid: a `<li>` holding a card, or the alert of a thing that cannot be shown. */
export function buildGridCell(content: HTMLElement): HTMLElement {
  const cell = document.createElement("li");
  cell.append(content);
  return cell;
}

/** The grid of cards: `<ul data-tes-part="card-grid">` holding the cells. */
export function buildCardGrid(cells: HTMLElement[]): HTMLElement {
  addPartStyle(CARD_GRID_STYLE);
  const grid = document.createElement("ul");
  grid.dataset.tesPart = "card-grid";
  grid.append(...cells);
  return grid;
}
