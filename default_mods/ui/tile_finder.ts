import type { InspectedTile } from "../mod_api.d.ts";
import { buildField } from "./field.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";
import {
  ANY_VALUE,
  describeShownCount,
  filterTiles,
  listListingCollections,
  listTileFieldNames,
  NO_COLLECTION,
} from "./tile_search.ts";
import type {
  FinderCollection,
  TileFilters,
  TileMembership,
} from "./tile_search.ts";

/** What the finder searches and filters: the read tiles, which collections list them, and the catalog's collections. */
export interface TileFinderContent {
  tiles: readonly InspectedTile[];
  membership: TileMembership;
  /** The catalog's collections, in catalog order. Only those that list a read tile are offered. */
  collections: readonly FinderCollection[];
}

/** What the finder is built with: the list region's accessible name, and what it calls with the visible tiles. */
export interface TileFinderOptions {
  listLabel: string;
  onChange: (visibleTiles: InspectedTile[]) => void;
}

/**
 * The tile finder: a `<search>` with the search field and the Collection,
 * Place and Field selects, the count line, and the list region, where the
 * mod draws the visible tiles it is called back with. Mutable: its content
 * changes as tiles are read.
 */
export interface TileFinder {
  element: HTMLElement;
  list: HTMLElement;
  search: HTMLInputElement;
  collection: HTMLSelectElement;
  place: HTMLSelectElement;
  field: HTMLSelectElement;
  count: HTMLOutputElement;
  content: TileFinderContent;
  onChange: (visibleTiles: InspectedTile[]) => void;
}

/**
 * The controls sit side by side, wrapping, the search field wider; in a
 * narrow frame each takes the full width, above the list.
 */
export const TILE_FINDER_STYLE: PartStyle = {
  part: "tile-finder",
  css: `
    [data-tes-part="tile-finder"] { display: flex; flex-direction: column; gap: var(--tes-space-3); min-width: 0; }
    [data-tes-part="tile-finder"] > search { display: flex; flex-wrap: wrap; gap: var(--tes-space-3); }
    [data-tes-part="tile-finder"] > search > * { flex: 1 1 10rem; }
    [data-tes-part="tile-finder"] > search > :first-child { flex: 2 1 16rem; }
    @media (max-width: 29.99rem) {
      [data-tes-part="tile-finder"] > search > *, [data-tes-part="tile-finder"] > search > :first-child { flex-basis: 100%; }
    }
  `,
};

/** An option of a select: its value and its text. */
interface SelectOption {
  value: string;
  text: string;
}

const PLACE_OPTIONS: SelectOption[] = [
  { value: ANY_VALUE, text: "All" },
  { value: "browser", text: "Browser" },
  { value: "remote", text: "Remote" },
];

function buildOption(option: SelectOption): HTMLOptionElement {
  const element = document.createElement("option");
  element.value = option.value;
  element.textContent = option.text;
  return element;
}

/** Replaces a select's options, keeping its value when it is still offered, and All otherwise. */
function replaceOptions(
  select: HTMLSelectElement,
  options: SelectOption[],
): void {
  const chosen = select.value;
  const elements: HTMLOptionElement[] = [];
  let isChosenOffered = false;
  for (const option of options) {
    elements.push(buildOption(option));
    isChosenOffered ||= option.value === chosen;
  }
  select.replaceChildren(...elements);
  select.value = isChosenOffered ? chosen : ANY_VALUE;
}

function listCollectionOptions(content: TileFinderContent): SelectOption[] {
  const options: SelectOption[] = [{ value: ANY_VALUE, text: "All" }];
  const collections = listListingCollections(
    content.collections,
    content.membership,
  );
  for (const collection of collections) {
    options.push({ value: collection.source, text: collection.title });
  }
  options.push({ value: NO_COLLECTION, text: "No collection" });
  return options;
}

function listFieldOptions(content: TileFinderContent): SelectOption[] {
  const options: SelectOption[] = [{ value: ANY_VALUE, text: "Any" }];
  for (const name of listTileFieldNames(content.tiles)) {
    options.push({ value: name, text: name });
  }
  return options;
}

/** The search text and the filters the finder's controls hold now. */
export function readFinderFilters(finder: TileFinder): TileFilters {
  const filters: TileFilters = {
    search: finder.search.value,
    collection: finder.collection.value,
    place: finder.place.value as TileFilters["place"],
    field: finder.field.value,
  };
  return filters;
}

/** Filters the tiles with the controls' values, says how many are shown, and calls back with them. */
export function applyFinderFilters(finder: TileFinder): void {
  const visibleTiles = filterTiles(
    finder.content.tiles,
    finder.content.membership,
    readFinderFilters(finder),
  );
  finder.count.textContent = describeShownCount(
    visibleTiles.length,
    finder.content.tiles.length,
  );
  finder.onChange(visibleTiles);
}

/**
 * Gives the finder new content, such as a batch more of read tiles or a new
 * catalog: the Collection and Field options follow it, a chosen option that
 * is no longer offered goes back to All or Any, and the visible tiles are
 * called back again.
 */
export function setFinderContent(
  finder: TileFinder,
  content: TileFinderContent,
): void {
  finder.content = content;
  replaceOptions(finder.collection, listCollectionOptions(content));
  replaceOptions(finder.field, listFieldOptions(content));
  applyFinderFilters(finder);
}

function buildSelect(options: SelectOption[]): HTMLSelectElement {
  const select = document.createElement("select");
  for (const option of options) {
    select.append(buildOption(option));
  }
  return select;
}

/** Builds the finder with no tile; `setFinderContent` gives it the tiles. */
export function buildTileFinder(options: TileFinderOptions): TileFinder {
  addPartStyle(TILE_FINDER_STYLE);
  const search = document.createElement("input");
  search.type = "search";
  const list = document.createElement("section");
  list.setAttribute("aria-label", options.listLabel);
  const finder: TileFinder = {
    element: document.createElement("div"),
    list,
    search,
    collection: buildSelect([{ value: ANY_VALUE, text: "All" }]),
    place: buildSelect(PLACE_OPTIONS),
    field: buildSelect([{ value: ANY_VALUE, text: "Any" }]),
    count: document.createElement("output"),
    content: { tiles: [], membership: new Map(), collections: [] },
    onChange: options.onChange,
  };
  const controls = document.createElement("search");
  controls.append(
    buildField({ name: ["Search"], control: search }),
    buildField({ name: ["Collection"], control: finder.collection }),
    buildField({ name: ["Place"], control: finder.place }),
    buildField({ name: ["Field"], control: finder.field }),
  );
  const handleChange = applyFinderFilters.bind(undefined, finder);
  search.addEventListener("input", handleChange);
  for (const select of [finder.collection, finder.place, finder.field]) {
    select.addEventListener("change", handleChange);
  }
  finder.element.dataset.tesPart = "tile-finder";
  finder.element.append(controls, finder.count, list);
  return finder;
}
