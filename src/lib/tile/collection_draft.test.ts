import { afterEach, describe, expect, it, vi } from "vitest";
import { validateCollectionDraft } from "./index.ts";

const STORED_ADDRESS = "teselarium-browser:///r1/laureates/collection.yaml";

/** Builds a collection file from its lines, each ending with a line break. */
function buildText(lines: string[]): string {
  const text = `${lines.join("\n")}\n`;
  return text;
}

const LAUREATES_TEXT = buildText([
  "collection:",
  '  title: "Laureates"',
  '  description: "Nobel laureates in literature"',
  "  tiles:",
  '    - path: "./a.md"',
  "    # The second laureate.",
  '    - url: "https://tiles.example.net/b.md"',
  '    - path: "./c.md"',
]);

afterEach(function restoreFetch(): void {
  vi.unstubAllGlobals();
});

function stubNoFetch(): ReturnType<typeof vi.fn<typeof fetch>> {
  const fetchSpy = vi.fn<typeof fetch>();
  vi.stubGlobal("fetch", fetchSpy);
  return fetchSpy;
}

describe("validateCollectionDraft", function describeValidateCollectionDraft(): void {
  it("Relative tile in a new collection", function refusesRelativePath(): void {
    const validation = validateCollectionDraft(
      buildText([
        "collection:",
        '  title: "Mine"',
        "  tiles:",
        '    - path: "./tiles/a.md"',
      ]),
      null,
    );

    expect(validation.errors).toHaveLength(1);
    expect(validation.errors[0].message).toMatch(/new collection/);
    expect(validation.errors[0].message).toMatch(/absolute "url"/);
    expect(validation.errors[0].line).toBe(4);
    expect(validation.draft?.tiles).toEqual([
      {
        entry: { path: "./tiles/a.md" },
        source: null,
        error: validation.errors[0].message,
      },
    ]);
  });

  it("Entry with both path and url", function reportsEntryLine(): void {
    const fetchSpy = stubNoFetch();
    const content = buildText([
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      '    - path: "./a.md"',
      "    # Both locations,",
      "    # by mistake.",
      '    - path: "./b.md"',
      '      url: "https://tiles.example.net/b.md"',
    ]);

    const validation = validateCollectionDraft(content, STORED_ADDRESS);

    expect(validation.errors).toHaveLength(1);
    expect(validation.errors[0].message).toMatch(/Tile entry 2/);
    expect(validation.errors[0].line).toBe(7);
    expect(validation.draft?.tiles[1]).toEqual({
      entry: null,
      source: null,
      error: validation.errors[0].message,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("YAML that does not parse", function reportsParseLine(): void {
    const content = 'collection:\n  title: "Laureates"\n\ttiles: []\n';

    const validation = validateCollectionDraft(content, STORED_ADDRESS);

    expect(validation.errors).toHaveLength(1);
    expect(validation.errors[0].line).toBe(3);
    expect(validation.errors[0].message).toMatch(/^YAML: /);
    expect(validation.warnings).toEqual([]);
    expect(validation.draft).toBeNull();
  });

  it("Fields after a YAML edit", function readsFields(): void {
    const withoutB = LAUREATES_TEXT.replace(
      '    # The second laureate.\n    - url: "https://tiles.example.net/b.md"\n',
      "",
    );

    const validation = validateCollectionDraft(withoutB, STORED_ADDRESS);

    expect(validation.errors).toEqual([]);
    expect(validation.draft).toEqual({
      title: "Laureates",
      description: "Nobel laureates in literature",
      tiles: [
        {
          entry: { path: "./a.md" },
          source: "teselarium-browser:///r1/laureates/a.md",
          error: null,
        },
        {
          entry: { path: "./c.md" },
          source: "teselarium-browser:///r1/laureates/c.md",
          error: null,
        },
      ],
    });
  });

  it("reports a missing title and still reads the other fields", function readsUntitled(): void {
    const validation = validateCollectionDraft(
      LAUREATES_TEXT.replace('  title: "Laureates"\n', ""),
      STORED_ADDRESS,
    );

    expect(validation.errors).toHaveLength(1);
    expect(validation.errors[0]).toEqual({
      message: expect.stringMatching(/"title" must be a non-empty string/),
      line: null,
    });
    expect(validation.draft?.title).toBeNull();
    expect(validation.draft?.tiles).toHaveLength(3);
  });

  it("warns about a repeated tile at its line, which still resolves", function warnsRepeat(): void {
    const validation = validateCollectionDraft(
      `${LAUREATES_TEXT}    - path: "./a.md"\n`,
      STORED_ADDRESS,
    );

    expect(validation.errors).toEqual([]);
    expect(validation.warnings).toEqual([
      { message: expect.stringMatching(/Tile entry 4/), line: 9 },
    ]);
    expect(validation.draft?.tiles[3].source).toBe(
      "teselarium-browser:///r1/laureates/a.md",
    );
  });

  it("cannot read a text without a collection mapping", function refusesNoMapping(): void {
    const validation = validateCollectionDraft("mosaic:\n  title: x\n", null);

    expect(validation.errors[0].message).toMatch(/"collection" mapping/);
    expect(validation.draft).toBeNull();
  });
});
