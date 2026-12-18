import { describe, expect, it } from "vitest";
import {
  applyCollectionEdits,
  CollectionEditError,
  makeCollectionCopyDraft,
  NEW_COLLECTION_DRAFT,
  validateCollectionDraft,
} from "./index.ts";
import type { CollectionEdits } from "./index.ts";

const STORED_ADDRESS = "teselarium-browser:///r1/laureates/collection.yaml";
const A_SOURCE = "teselarium-browser:///r1/laureates/tiles/a.md";
const B_SOURCE = "https://tiles.example.net/books/b.md";
const C_SOURCE = "teselarium-browser:///r1/laureates/tiles/c.md";

/** Builds a collection file from its lines, each ending with a line break. */
function buildText(lines: string[]): string {
  const text = `${lines.join("\n")}\n`;
  return text;
}

const COMMENTED_COLLECTION = buildText([
  "# Laureates of my own.",
  "collection:",
  "  title: 'Laureates'",
  "  tiles:",
  '    - path: "./tiles/a.md"',
  '    - url: "https://tiles.example.net/books/b.md" # from a site',
  "    # The third laureate.",
  '    - path: "./tiles/c.md"',
]);

/** The lines of `after` that differ from the line at the same place in `before`. */
function listChangedLines(before: string, after: string): string[] {
  const beforeLines = before.split("\n");
  const afterLines = after.split("\n");
  const changedLines: string[] = [];
  for (const [index, line] of afterLines.entries()) {
    if (beforeLines[index] !== line) {
      changedLines.push(line);
    }
  }
  return changedLines;
}

function readEditError(
  content: string,
  address: string | null,
  edits: CollectionEdits,
): CollectionEditError {
  try {
    applyCollectionEdits(content, address, edits);
  } catch (error) {
    if (error instanceof CollectionEditError) {
      return error;
    }
    throw error;
  }
  throw new Error("Expected the edits to be refused, but they were applied");
}

describe("applyCollectionEdits", function describeApplyCollectionEdits(): void {
  it("Tile moved up", function movesTileUp(): void {
    const edited = applyCollectionEdits(COMMENTED_COLLECTION, STORED_ADDRESS, {
      tiles: [A_SOURCE, C_SOURCE, B_SOURCE],
    });

    expect(edited).toBe(
      buildText([
        "# Laureates of my own.",
        "collection:",
        "  title: 'Laureates'",
        "  tiles:",
        '    - path: "./tiles/a.md"',
        "    # The third laureate.",
        '    - path: "./tiles/c.md"',
        '    - url: "https://tiles.example.net/books/b.md" # from a site',
      ]),
    );
  });

  it("moves the comment above the first entry with that entry", function movesFirstComment(): void {
    const draft = buildText([
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      "    # The first laureate.",
      `    - url: "${B_SOURCE}"`,
      '    - path: "./tiles/a.md"',
    ]);

    const moved = applyCollectionEdits(draft, STORED_ADDRESS, {
      tiles: [A_SOURCE, B_SOURCE],
    });

    expect(moved).toBe(
      buildText([
        "collection:",
        '  title: "Laureates"',
        "  tiles:",
        '    - path: "./tiles/a.md"',
        "    # The first laureate.",
        `    - url: "${B_SOURCE}"`,
      ]),
    );
    expect(
      applyCollectionEdits(draft, STORED_ADDRESS, {
        tiles: [B_SOURCE, A_SOURCE],
      }),
    ).toBe(draft);
  });

  it("Title changed", function changesTitleLine(): void {
    const edited = applyCollectionEdits(COMMENTED_COLLECTION, STORED_ADDRESS, {
      title: "Laureates, mine",
    });

    expect(listChangedLines(COMMENTED_COLLECTION, edited)).toEqual([
      "  title: 'Laureates, mine'",
    ]);
  });

  it("adds a description at its place, and removes it with null", function editsDescription(): void {
    const described = applyCollectionEdits(
      COMMENTED_COLLECTION,
      STORED_ADDRESS,
      { description: "Nobel laureates" },
    );

    expect(described).toContain(
      "  title: 'Laureates'\n  description: \"Nobel laureates\"\n  tiles:\n",
    );
    expect(
      applyCollectionEdits(described, STORED_ADDRESS, { description: null }),
    ).toBe(COMMENTED_COLLECTION);
  });

  it("removes a tile and keeps the other entries and comments", function removesTile(): void {
    const edited = applyCollectionEdits(COMMENTED_COLLECTION, STORED_ADDRESS, {
      tiles: [A_SOURCE, C_SOURCE],
    });

    expect(edited).toBe(
      COMMENTED_COLLECTION.replace(
        '    - url: "https://tiles.example.net/books/b.md" # from a site\n',
        "",
      ),
    );
  });

  it("keeps an entry that does not resolve where its position is named, and drops one that is not", function keepsNamedEntry(): void {
    const draft = buildText([
      "collection:",
      '  title: "Mine"',
      "  tiles:",
      '    - url: "https://tiles.example.net/a.md"',
      '    - path: "./b.md"',
      '    - url: "https://tiles.example.net/c.md"',
      '    - url: "not absolute"',
    ]);

    const edited = applyCollectionEdits(draft, null, {
      tiles: [
        "https://tiles.example.net/c.md",
        { entry: 2 },
        "https://tiles.example.net/a.md",
      ],
    });

    expect(edited).toBe(
      buildText([
        "collection:",
        '  title: "Mine"',
        "  tiles:",
        '    - url: "https://tiles.example.net/c.md"',
        '    - path: "./b.md"',
        '    - url: "https://tiles.example.net/a.md"',
      ]),
    );
  });

  it("refuses a position that names an entry that resolves", function refusesResolvedPosition(): void {
    const error = readEditError(COMMENTED_COLLECTION, STORED_ADDRESS, {
      tiles: [{ entry: 1 }],
    });

    expect(error.reason).toMatch(/^"edits\.tiles\[0\]" names entry 1/);
  });

  it("writes the first tiles of a new collection as a block list", function fillsNewDraft(): void {
    const edited = applyCollectionEdits(NEW_COLLECTION_DRAFT, null, {
      title: "Favourite laureates",
      tiles: [B_SOURCE, A_SOURCE],
    });

    expect(edited).toBe(
      buildText([
        "collection:",
        '  title: "Favourite laureates"',
        "  tiles:",
        `    - url: "${B_SOURCE}"`,
        `    - url: "${A_SOURCE}"`,
      ]),
    );
    expect(validateCollectionDraft(edited, null).errors).toEqual([]);
  });

  it("refuses an unknown edit, naming it", function refusesUnknownEdit(): void {
    const error = readEditError(COMMENTED_COLLECTION, STORED_ADDRESS, {
      colour: "red",
    } as CollectionEdits);

    expect(error.reason).toBe('"edits.colour" is not a draft edit');
  });

  it("refuses an edit that makes the collection invalid", function refusesEmptyTitle(): void {
    const error = readEditError(COMMENTED_COLLECTION, STORED_ADDRESS, {
      title: "",
    });

    expect(error.reason).toMatch(/^the edits make the collection invalid: /);
  });

  it("refuses a draft that does not parse", function refusesBrokenDraft(): void {
    const error = readEditError("collection:\n\ttitle: x\n", STORED_ADDRESS, {
      title: "y",
    });

    expect(error.reason).toMatch(/^the draft cannot be read: /);
  });
});

describe("Tile references written by the editor", function describeTileReferences(): void {
  const LAUREATES = buildText([
    "collection:",
    '  title: "Laureates"',
    "  tiles:",
    '    - path: "./tiles/a.md"',
  ]);

  function addTile(tile: string): string {
    const edited = applyCollectionEdits(LAUREATES, STORED_ADDRESS, {
      tiles: [A_SOURCE, tile],
    });
    return edited;
  }

  it("Stored tile next to the collection", function writesPath(): void {
    expect(addTile(C_SOURCE)).toBe(`${LAUREATES}    - path: "./tiles/c.md"\n`);
  });

  it("Tile from a site", function writesSiteUrl(): void {
    expect(addTile("https://tiles.example.net/books/kallocain.md")).toBe(
      `${LAUREATES}    - url: "https://tiles.example.net/books/kallocain.md"\n`,
    );
  });

  it("Stored tile of another root", function writesOtherRootUrl(): void {
    expect(addTile("teselarium-browser:///r2/notes/a.md")).toBe(
      `${LAUREATES}    - url: "teselarium-browser:///r2/notes/a.md"\n`,
    );
  });

  it("changes nothing when the tile is already listed", function addsOnce(): void {
    expect(
      applyCollectionEdits(LAUREATES, STORED_ADDRESS, {
        tiles: [A_SOURCE, A_SOURCE],
      }),
    ).toBe(LAUREATES);
  });
});

describe("makeCollectionCopyDraft", function describeMakeCollectionCopyDraft(): void {
  it("Copy of an instance collection", function copiesWithAbsolutePaths(): void {
    const original = "https://example.org/tiles/laureates/collection.yaml";
    const content = buildText([
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      "    # The first one.",
      '    - path: "./a.md"',
      '    - url: "https://tiles.example.net/b.md"',
    ]);

    expect(makeCollectionCopyDraft(content, original)).toBe(
      buildText([
        "collection:",
        '  title: "Laureates"',
        "  tiles:",
        "    # The first one.",
        '    - url: "https://example.org/tiles/laureates/a.md"',
        '    - url: "https://tiles.example.net/b.md"',
      ]),
    );
  });
});
