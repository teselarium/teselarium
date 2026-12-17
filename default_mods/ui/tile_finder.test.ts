import { afterEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";
import type { InspectedTile } from "../mod_api.d.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";
import { buildTileFinder, setFinderContent } from "./tile_finder.ts";
import type { TileFinder, TileFinderContent } from "./tile_finder.ts";
import { NO_COLLECTION } from "./tile_search.ts";

afterEach(clearDocument);

const LAUREATES_SOURCE = "https://tiles.example.net/laureates.yaml";
const BOOKS_SOURCE = "https://tiles.example.net/books.yaml";

function buildTile(
  source: string,
  title: string,
  metadata: Record<string, string>,
): InspectedTile {
  const tile: InspectedTile = {
    source,
    label: title,
    metadata: { title, ...metadata },
    body: "",
    error: null,
  };
  return tile;
}

const KALLOCAIN = buildTile(
  "https://tiles.example.net/kallocain.md",
  "Kallocain",
  { author: "Karin Boye" },
);
const HUMAN_ACTS = buildTile(
  "https://tiles.example.net/human_acts.md",
  "Human Acts",
  { cover: "https://media.example.net/human_acts.jpg" },
);
const NOTES = buildTile("teselarium-browser:///r1/notes.md", "Notes", {});

const CONTENT: TileFinderContent = {
  tiles: [KALLOCAIN, HUMAN_ACTS, NOTES],
  membership: new Map([
    [KALLOCAIN.source, [BOOKS_SOURCE]],
    [HUMAN_ACTS.source, [LAUREATES_SOURCE]],
  ]),
  collections: [
    { source: LAUREATES_SOURCE, title: "Laureates" },
    { source: BOOKS_SOURCE, title: "Books" },
    { source: "https://tiles.example.net/empty.yaml", title: "Empty" },
  ],
};

type ChangeSpy = (visibleTiles: InspectedTile[]) => void;

function buildFinder(): { finder: TileFinder; onChange: Mock<ChangeSpy> } {
  const onChange = vi.fn<ChangeSpy>();
  const finder = buildTileFinder({ listLabel: "Tiles", onChange });
  document.body.append(finder.element);
  const built = { finder, onChange };
  return built;
}

/** A control's accessible name: the text of the field label that holds it. */
function readControlName(control: HTMLElement): string | undefined {
  return control.closest("label")?.querySelector("span")?.textContent;
}

function listOptionTexts(select: HTMLSelectElement): string[] {
  const texts: string[] = [];
  for (const option of select.options) {
    texts.push(option.textContent);
  }
  return texts;
}

function listSources(tiles: readonly InspectedTile[] | undefined): string[] {
  const sources: string[] = [];
  for (const tile of tiles ?? []) {
    sources.push(tile.source);
  }
  return sources;
}

function chooseOption(select: HTMLSelectElement, value: string): void {
  select.value = value;
  select.dispatchEvent(new Event("change"));
}

describe("buildTileFinder", function describeBuildTileFinder(): void {
  it("names the search field, the three selects and the list region", function namesControls(): void {
    const { finder } = buildFinder();

    expect(finder.element.firstElementChild?.tagName).toBe("SEARCH");
    expect(finder.search.type).toBe("search");
    expect(readControlName(finder.search)).toBe("Search");
    expect(readControlName(finder.collection)).toBe("Collection");
    expect(readControlName(finder.place)).toBe("Place");
    expect(readControlName(finder.field)).toBe("Field");
    expect(finder.list.tagName).toBe("SECTION");
    expect(finder.list.getAttribute("aria-label")).toBe("Tiles");
    expect(finder.count.tagName).toBe("OUTPUT");
    expect(readPartStylesText()).toContain('[data-tes-part="tile-finder"]');
  });

  it("offers the listing collections, the places and the read fields", function offersOptions(): void {
    const { finder } = buildFinder();

    setFinderContent(finder, CONTENT);

    expect(listOptionTexts(finder.collection)).toEqual([
      "All",
      "Laureates",
      "Books",
      "No collection",
    ]);
    expect(listOptionTexts(finder.place)).toEqual(["All", "Browser", "Remote"]);
    expect(listOptionTexts(finder.field)).toEqual([
      "Any",
      "author",
      "cover",
      "title",
    ]);
  });

  it("calls back with every tile and counts them when given tiles", function callsBackWithAll(): void {
    const { finder, onChange } = buildFinder();

    setFinderContent(finder, CONTENT);

    expect(listSources(onChange.mock.lastCall?.[0])).toEqual([
      KALLOCAIN.source,
      HUMAN_ACTS.source,
      NOTES.source,
    ]);
    expect(finder.count.textContent).toBe("3 of 3 tiles");
  });

  it("calls back with the visible tiles as the user types", function callsBackOnSearch(): void {
    const { finder, onChange } = buildFinder();
    setFinderContent(finder, CONTENT);

    finder.search.value = "boye";
    finder.search.dispatchEvent(new Event("input"));

    expect(listSources(onChange.mock.lastCall?.[0])).toEqual([
      KALLOCAIN.source,
    ]);
    expect(finder.count.textContent).toBe("1 of 3 tiles");
  });

  it("calls back with the visible tiles as the user chooses filters", function callsBackOnFilters(): void {
    const { finder, onChange } = buildFinder();
    setFinderContent(finder, CONTENT);

    chooseOption(finder.collection, NO_COLLECTION);
    expect(listSources(onChange.mock.lastCall?.[0])).toEqual([NOTES.source]);

    chooseOption(finder.collection, "");
    chooseOption(finder.place, "remote");
    chooseOption(finder.field, "cover");
    expect(listSources(onChange.mock.lastCall?.[0])).toEqual([
      HUMAN_ACTS.source,
    ]);
    expect(finder.count.textContent).toBe("1 of 3 tiles");
  });

  it("keeps a chosen field as more tiles are read, and drops a collection no longer offered", function keepsChoices(): void {
    const { finder } = buildFinder();
    setFinderContent(finder, {
      ...CONTENT,
      tiles: [KALLOCAIN],
    });
    chooseOption(finder.field, "author");
    chooseOption(finder.collection, BOOKS_SOURCE);

    setFinderContent(finder, {
      ...CONTENT,
      membership: new Map([[HUMAN_ACTS.source, [LAUREATES_SOURCE]]]),
    });

    expect(finder.field.value).toBe("author");
    expect(finder.collection.value).toBe("");
    expect(listOptionTexts(finder.collection)).toEqual([
      "All",
      "Laureates",
      "No collection",
    ]);
  });
});
