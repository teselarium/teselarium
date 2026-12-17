// Pure: read tiles and filters in, the tiles they let through out. The tile
// finder (`tile_finder.ts`) draws the controls; these functions decide what
// is shown, apart from the DOM.

import type {
  CatalogPlace,
  InspectedTile,
  ModYamlValue,
} from "../mod_api.d.ts";

/** The collections that list each tile, by the tile's address: catalog collection sources, in catalog order. */
export type TileMembership = ReadonlyMap<string, readonly string[]>;

/** A collection the finder can filter by: its source and its title. */
export interface FinderCollection {
  source: string;
  title: string;
}

/** The value of a select that lets every tile through: All, or Any field. */
export const ANY_VALUE = "";

/** The Collection filter's value for the tiles that no catalog collection lists. Never a source, which is an absolute address. */
export const NO_COLLECTION = "none";

/** What the finder lets through: the search text and the three filters. */
export interface TileFilters {
  search: string;
  /** `ANY_VALUE`, `NO_COLLECTION` or a collection's source. */
  collection: string;
  place: typeof ANY_VALUE | CatalogPlace;
  /** `ANY_VALUE` or a metadata field name. */
  field: string;
}

/** The scheme of the addresses of files stored in this browser. */
const STORED_PROTOCOL = "teselarium-browser:";

/** Where a tile's file lives, read from its address as the catalog does. */
export function readTilePlace(source: string): CatalogPlace {
  const place: CatalogPlace = source.startsWith(STORED_PROTOCOL)
    ? "browser"
    : "remote";
  return place;
}

/** Adds the strings of a metadata value, in lists and nested mappings too, to `strings`. */
function collectStrings(value: ModYamlValue, strings: string[]): void {
  if (typeof value === "string") {
    strings.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      collectStrings(item, strings);
    }
    return;
  }
  if (typeof value === "object" && value !== null) {
    for (const nested of Object.values(value)) {
      collectStrings(nested, strings);
    }
  }
}

/** The texts a search looks in: the label, the metadata strings and the body, or the source of a tile that cannot be read. */
function listSearchedTexts(tile: InspectedTile): string[] {
  if (tile.error !== null) {
    const failedTexts = [tile.source];
    return failedTexts;
  }
  const texts = [tile.label, tile.body];
  collectStrings(tile.metadata, texts);
  return texts;
}

/** Whether the tile's label, metadata strings or body hold `search`, ignoring letter case. An empty search lets every tile through. */
export function holdsSearchText(tile: InspectedTile, search: string): boolean {
  const wanted = search.trim().toLocaleLowerCase();
  if (wanted === "") {
    return true;
  }
  for (const text of listSearchedTexts(tile)) {
    if (text.toLocaleLowerCase().includes(wanted)) {
      return true;
    }
  }
  return false;
}

function matchesCollection(
  tile: InspectedTile,
  membership: TileMembership,
  collection: string,
): boolean {
  if (collection === ANY_VALUE) {
    return true;
  }
  const listing = membership.get(tile.source) ?? [];
  if (collection === NO_COLLECTION) {
    return listing.length === 0;
  }
  return listing.includes(collection);
}

function matchesField(tile: InspectedTile, field: string): boolean {
  if (field === ANY_VALUE) {
    return true;
  }
  const hasField =
    tile.metadata !== null && Object.hasOwn(tile.metadata, field);
  return hasField;
}

/** Whether the tile passes the search and each filter. */
export function matchesTileFilters(
  tile: InspectedTile,
  membership: TileMembership,
  filters: TileFilters,
): boolean {
  const matchesPlace =
    filters.place === ANY_VALUE || readTilePlace(tile.source) === filters.place;
  const matches =
    matchesPlace &&
    matchesCollection(tile, membership, filters.collection) &&
    matchesField(tile, filters.field) &&
    holdsSearchText(tile, filters.search);
  return matches;
}

/** The tiles the search and the filters let through, in list order. */
export function filterTiles(
  tiles: readonly InspectedTile[],
  membership: TileMembership,
  filters: TileFilters,
): InspectedTile[] {
  const shown: InspectedTile[] = [];
  for (const tile of tiles) {
    if (matchesTileFilters(tile, membership, filters)) {
      shown.push(tile);
    }
  }
  return shown;
}

/** The metadata field names of the read tiles, each once, sorted. */
export function listTileFieldNames(tiles: readonly InspectedTile[]): string[] {
  const names = new Set<string>();
  for (const tile of tiles) {
    for (const name of Object.keys(tile.metadata ?? {})) {
      names.add(name);
    }
  }
  const sortedNames = [...names].sort();
  return sortedNames;
}

/** The collections that list at least one of the tiles, in the order of `collections`. */
export function listListingCollections(
  collections: readonly FinderCollection[],
  membership: TileMembership,
): FinderCollection[] {
  const listing = new Set<string>();
  for (const sources of membership.values()) {
    for (const source of sources) {
      listing.add(source);
    }
  }
  const listingCollections: FinderCollection[] = [];
  for (const collection of collections) {
    if (listing.has(collection.source)) {
      listingCollections.push(collection);
    }
  }
  return listingCollections;
}

/** The line naming the collections that list a tile, such as `In Laureates, Books`, or `In no collection`. */
export function describeMembership(
  source: string,
  membership: TileMembership,
  collections: readonly FinderCollection[],
): string {
  const listing = membership.get(source) ?? [];
  const titles: string[] = [];
  for (const collection of collections) {
    if (listing.includes(collection.source)) {
      titles.push(collection.title);
    }
  }
  if (titles.length === 0) {
    return "In no collection";
  }
  const line = `In ${titles.join(", ")}`;
  return line;
}

/** How many tiles are shown out of how many are listed, such as `1 of 12 tiles`. */
export function describeShownCount(shown: number, listed: number): string {
  const noun = listed === 1 ? "tile" : "tiles";
  const count = `${shown} of ${listed} ${noun}`;
  return count;
}
