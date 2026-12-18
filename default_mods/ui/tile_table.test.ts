import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogEntry, InspectedTile } from "../mod_api.d.ts";
import { buildIconButton } from "./actions.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";
import { buildTileTable } from "./tile_table.ts";
import type { TileTableOptions, TileTableSelection } from "./tile_table.ts";

afterEach(clearDocument);

const BOOKS_SOURCE = "https://tiles.example.net/books.yaml";

function buildTile(source: string, label: string): InspectedTile {
  const tile: InspectedTile = {
    source,
    label,
    metadata: { title: label },
    body: "",
    error: null,
  };
  return tile;
}

const KALLOCAIN = buildTile(
  "https://tiles.example.net/kallocain.md",
  "Kallocain",
);
const NOTES = buildTile("teselarium-browser:///r1/notes.md", "Notes");
const BROKEN: InspectedTile = {
  source: "https://tiles.example.net/broken.md",
  label: null,
  metadata: null,
  body: null,
  error: "Cannot load file",
};

function findNoUserTile(): CatalogEntry | null {
  return null;
}

function buildOptions(overrides: Partial<TileTableOptions>): TileTableOptions {
  const options: TileTableOptions = {
    tiles: [KALLOCAIN, NOTES, BROKEN],
    collections: null,
    findUserTile: findNoUserTile,
    selection: null,
    buildActions: null,
    emptyText: "No tiles.",
    ...overrides,
  };
  return options;
}

function readHeadings(table: HTMLElement): string[] {
  const headings: string[] = [];
  for (const heading of table.querySelectorAll("th")) {
    const checkbox = heading.querySelector("input");
    headings.push(checkbox?.getAttribute("aria-label") ?? heading.textContent);
  }
  return headings;
}

function readCheckbox(table: HTMLElement, name: string): HTMLInputElement {
  const checkbox = table.querySelector<HTMLInputElement>(
    `input[aria-label="${name}"]`,
  );
  if (checkbox === null) {
    throw new Error(`Expected a checkbox named "${name}"`);
  }
  return checkbox;
}

function buildSelection(
  checked: string[],
  disabled: string[],
): TileTableSelection {
  function isChecked(source: string): boolean {
    return checked.includes(source);
  }
  function isDisabled(source: string): boolean {
    return disabled.includes(source);
  }
  const selection: TileTableSelection = {
    isChecked,
    isDisabled,
    onChange: vi.fn<TileTableSelection["onChange"]>(),
  };
  return selection;
}

describe("buildTileTable", function describeTileTable(): void {
  it("has only Tile and Place without options, and an alert row for a tile that cannot be read", function drawsPlainTable(): void {
    const table = buildTileTable(buildOptions({}));

    expect(table.dataset.tesPart).toBe("tile-table");
    expect(readHeadings(table)).toEqual(["Tile", "Place"]);
    const rows = table.querySelectorAll("tbody > tr");
    expect(rows[0].textContent).toBe("KallocainRemote");
    expect(rows[1].textContent).toBe("NotesBrowser");
    expect(rows[2].querySelector('[role="alert"] code')?.textContent).toBe(
      BROKEN.source,
    );
    expect(readPartStylesText()).toContain('[data-tes-part="tile-check"]');
  });

  it("names the collections of each tile in the Collections column", function drawsCollections(): void {
    const table = buildTileTable(
      buildOptions({
        tiles: [KALLOCAIN, NOTES],
        collections: {
          membership: new Map([[KALLOCAIN.source, [BOOKS_SOURCE]]]),
          collections: [{ source: BOOKS_SOURCE, title: "Books" }],
        },
      }),
    );

    expect(readHeadings(table)).toEqual(["Tile", "Collections", "Place"]);
    const cells = table.querySelectorAll("tbody > tr > td:nth-child(2)");
    expect(cells[0].textContent).toBe("Books");
    expect(cells[1].textContent).toBe("No collection");
  });

  it("puts the icon buttons its user builds in the Actions column", function drawsActions(): void {
    function buildActions(tile: InspectedTile): HTMLElement[] {
      const buttons: HTMLElement[] = [];
      if (tile.error === null) {
        buttons.push(
          buildIconButton({
            icon: "view",
            accessibleName: `View ${tile.label}`,
            handleClick: vi.fn<(event: MouseEvent) => void>(),
          }),
        );
      }
      return buttons;
    }

    const table = buildTileTable(buildOptions({ buildActions }));

    expect(readHeadings(table)).toEqual(["Tile", "Place", "Actions"]);
    const actionCells = table.querySelectorAll("tbody > tr > td:last-child");
    expect(
      actionCells[0].querySelector("button")?.getAttribute("aria-label"),
    ).toBe("View Kallocain");
    expect(actionCells[2].childElementCount).toBe(0);
  });

  it("puts the selection column first, with checked and disabled tiles and a row mark", function drawsSelection(): void {
    const selection = buildSelection([NOTES.source], [NOTES.source]);

    const table = buildTileTable(buildOptions({ selection }));
    document.body.append(table);

    expect(readHeadings(table)).toEqual(["Select all shown", "Tile", "Place"]);
    const kallocain = readCheckbox(table, "Select Kallocain");
    const notes = readCheckbox(table, "Select Notes");
    expect(kallocain.checked).toBe(false);
    expect(notes.checked).toBe(true);
    expect(notes.disabled).toBe(true);
    const rows = table.querySelectorAll<HTMLElement>("tbody > tr");
    expect(rows[0].dataset.selected).toBeUndefined();
    expect(rows[1].dataset.selected).toBe("");
    expect(rows[2].querySelector("input")).toBeNull();

    kallocain.click();
    expect(selection.onChange).toHaveBeenCalledWith([KALLOCAIN.source], true);
  });

  it("checks every shown tile that can change from the header", function checksAllShown(): void {
    const selection = buildSelection([], [NOTES.source]);
    const table = buildTileTable(buildOptions({ selection }));
    document.body.append(table);
    const header = readCheckbox(table, "Select all shown");

    expect(header.checked).toBe(false);
    expect(header.indeterminate).toBe(false);
    header.click();

    expect(selection.onChange).toHaveBeenCalledWith([KALLOCAIN.source], true);
  });

  it("marks the header mixed while some shown tiles are checked", function marksMixed(): void {
    const third = buildTile("https://tiles.example.net/third.md", "Third");
    const selection = buildSelection([KALLOCAIN.source], []);

    const table = buildTileTable(
      buildOptions({ tiles: [KALLOCAIN, third], selection }),
    );

    expect(readCheckbox(table, "Select all shown").indeterminate).toBe(true);
  });

  it("is an empty state without tiles", function drawsEmptyState(): void {
    const empty = buildTileTable(buildOptions({ tiles: [] }));

    expect(empty.dataset.tesPart).toBe("empty");
    expect(empty.textContent).toBe("No tiles.");
  });
});
