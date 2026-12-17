import { describe, expect, it } from "vitest";
import type { InspectedTile, ModYamlMapping } from "../mod_api.d.ts";
import {
  ANY_VALUE,
  describeMembership,
  describeShownCount,
  filterTiles,
  listListingCollections,
  listTileFieldNames,
  NO_COLLECTION,
  readTilePlace,
} from "./tile_search.ts";
import type {
  FinderCollection,
  TileFilters,
  TileMembership,
} from "./tile_search.ts";

const BOOKS_URL = "https://tiles.example.net/books/";
const LAUREATES_SOURCE = "https://tiles.example.net/laureates.yaml";
const BOOKS_SOURCE = "https://tiles.example.net/books.yaml";

function buildTile(
  name: string,
  metadata: ModYamlMapping,
  body: string,
): InspectedTile {
  const tile: InspectedTile = {
    source: `${BOOKS_URL}${name}.md`,
    label: typeof metadata.title === "string" ? metadata.title : `${name}.md`,
    metadata,
    body,
    error: null,
  };
  return tile;
}

const KALLOCAIN = buildTile(
  "kallocain",
  {
    title: "Kallocain",
    authors: ["Karin Boye"],
    cover: "https://media.example.net/kallocain.jpg",
  },
  "A dystopia of the Worldstate.\n",
);
const WE = buildTile(
  "we",
  {
    title: "We",
    authors: ["Yevgeny Zamyatin"],
    publication: { place: "New York", year: 1924 },
  },
  "The One State.\n",
);
const KANG = buildTile(
  "human_acts",
  { title: "Human Acts", authors: ["Han Kang"], cover: "./human_acts.jpg" },
  "Gwangju, 1980.\n",
);
const STORED = {
  ...buildTile("notes", { year: 2024 }, "Kang's books to read.\n"),
  source: "teselarium-browser:///r1/notes.md",
} satisfies InspectedTile;
const MISSING: InspectedTile = {
  source: `${BOOKS_URL}missing.md`,
  label: null,
  metadata: null,
  body: null,
  error: `Cannot load file "${BOOKS_URL}missing.md": HTTP 404 Not Found`,
};

const TILES: InspectedTile[] = [KALLOCAIN, WE, KANG, STORED, MISSING];

const MEMBERSHIP: TileMembership = new Map([
  [KALLOCAIN.source, [LAUREATES_SOURCE, BOOKS_SOURCE]],
  [WE.source, [BOOKS_SOURCE]],
  [KANG.source, [LAUREATES_SOURCE]],
  [MISSING.source, [BOOKS_SOURCE]],
]);

const COLLECTIONS: FinderCollection[] = [
  { source: LAUREATES_SOURCE, title: "Laureates" },
  { source: BOOKS_SOURCE, title: "Books" },
  { source: "https://tiles.example.net/empty.yaml", title: "Empty" },
];

const NO_FILTERS: TileFilters = {
  search: "",
  collection: ANY_VALUE,
  place: ANY_VALUE,
  field: ANY_VALUE,
};

function listShownSources(filters: Partial<TileFilters>): string[] {
  const shown = filterTiles(TILES, MEMBERSHIP, { ...NO_FILTERS, ...filters });
  const sources: string[] = [];
  for (const tile of shown) {
    sources.push(tile.source);
  }
  return sources;
}

describe("Tile explorer search", function describeSearch(): void {
  it("Search a metadata value", function searchesMetadata(): void {
    const shown = listShownSources({ search: "boye" });

    expect(shown).toEqual([KALLOCAIN.source]);
    expect(describeShownCount(shown.length, TILES.length)).toBe("1 of 5 tiles");
  });

  it("Search the body", function searchesBody(): void {
    expect(listShownSources({ search: "dystopia" })).toEqual([
      KALLOCAIN.source,
    ]);
  });

  it("searches the label, ignoring letter case", function searchesLabel(): void {
    expect(listShownSources({ search: "HUMAN" })).toEqual([KANG.source]);
  });

  it("searches strings in nested mappings, and no keys or numbers", function searchesNested(): void {
    expect(listShownSources({ search: "new york" })).toEqual([WE.source]);
    expect(listShownSources({ search: "publication" })).toEqual([]);
    expect(listShownSources({ search: "1924" })).toEqual([]);
  });

  it("searches the source of a tile that cannot be read", function searchesFailedSource(): void {
    expect(listShownSources({ search: "missing" })).toEqual([MISSING.source]);
  });

  it("shows every tile for an empty or blank search", function showsAll(): void {
    expect(listShownSources({ search: "" })).toHaveLength(5);
    expect(listShownSources({ search: "  " })).toHaveLength(5);
  });
});

describe("Tile explorer filters", function describeFilters(): void {
  it("Tiles of no collection", function filtersNoCollection(): void {
    expect(listShownSources({ collection: NO_COLLECTION })).toEqual([
      STORED.source,
    ]);
  });

  it("shows the tiles a collection lists", function filtersCollection(): void {
    expect(listShownSources({ collection: LAUREATES_SOURCE })).toEqual([
      KALLOCAIN.source,
      KANG.source,
    ]);
  });

  it("shows stored or remote tiles", function filtersPlace(): void {
    expect(listShownSources({ place: "browser" })).toEqual([STORED.source]);
    expect(listShownSources({ place: "remote" })).toEqual([
      KALLOCAIN.source,
      WE.source,
      KANG.source,
      MISSING.source,
    ]);
  });

  it("shows the tiles that have a field", function filtersField(): void {
    expect(listShownSources({ field: "cover" })).toEqual([
      KALLOCAIN.source,
      KANG.source,
    ]);
  });

  it("Field and search together", function combinesFieldAndSearch(): void {
    expect(listShownSources({ field: "cover", search: "kang" })).toEqual([
      KANG.source,
    ]);
  });

  it("combines every filter", function combinesAll(): void {
    expect(
      listShownSources({
        collection: BOOKS_SOURCE,
        place: "remote",
        field: "authors",
        search: "state",
      }),
    ).toEqual([KALLOCAIN.source, WE.source]);
  });
});

describe("filter options and lines", function describeOptions(): void {
  it("lists the field names of the read tiles, each once, sorted", function listsFields(): void {
    expect(listTileFieldNames(TILES)).toEqual([
      "authors",
      "cover",
      "publication",
      "title",
      "year",
    ]);
  });

  it("lists the collections that list a tile, in catalog order", function listsCollections(): void {
    expect(listListingCollections(COLLECTIONS, MEMBERSHIP)).toEqual([
      COLLECTIONS[0],
      COLLECTIONS[1],
    ]);
  });

  it("names the collections of a tile, or none", function describesMembership(): void {
    expect(describeMembership(KALLOCAIN.source, MEMBERSHIP, COLLECTIONS)).toBe(
      "In Laureates, Books",
    );
    expect(describeMembership(STORED.source, MEMBERSHIP, COLLECTIONS)).toBe(
      "In no collection",
    );
  });

  it("reads a tile's place from its address", function readsPlace(): void {
    expect(readTilePlace(STORED.source)).toBe("browser");
    expect(readTilePlace(KALLOCAIN.source)).toBe("remote");
  });

  it("counts one listed tile in the singular", function countsOne(): void {
    expect(describeShownCount(1, 1)).toBe("1 of 1 tile");
    expect(describeShownCount(0, 3)).toBe("0 of 3 tiles");
  });
});
