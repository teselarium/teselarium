import { describe, expect, it } from "vitest";
import type { CollectionDraftFields } from "../tile/index.ts";
import { diffCollections } from "./index.ts";

const A = "https://tiles.example.net/a.md";
const B = "https://tiles.example.net/b.md";
const C = "https://tiles.example.net/c.md";
const D = "https://tiles.example.net/d.md";

function buildFields(
  title: string | null,
  sources: (string | null)[],
): CollectionDraftFields {
  const tiles: CollectionDraftFields["tiles"] = [];
  for (const source of sources) {
    tiles.push({
      entry: source === null ? null : { url: source },
      source,
      error: source === null ? "Tile entry: broken" : null,
    });
  }
  const fields: CollectionDraftFields = { title, description: null, tiles };
  return fields;
}

describe("diffCollections", function describeDiffCollections(): void {
  it("Two tiles added, and the order changed", function listsAddedTiles(): void {
    const changes = diffCollections(
      buildFields("Laureates", [A, B]),
      buildFields("Laureates", [B, A, C, D]),
    );

    expect(changes).toEqual([
      { kind: "tile", change: "added", source: C },
      { kind: "tile", change: "added", source: D },
      { kind: "order" },
    ]);
  });

  it("lists a removed tile and a new title, without an order change", function listsRemovedTile(): void {
    const changes = diffCollections(
      buildFields("Laureates", [A, B, C]),
      buildFields("My laureates", [A, C]),
    );

    expect(changes).toEqual([
      {
        kind: "field",
        field: "title",
        before: "Laureates",
        after: "My laureates",
      },
      { kind: "tile", change: "removed", source: B },
    ]);
  });

  it("lists the whole collection for a new one", function listsNewCollection(): void {
    const changes = diffCollections(null, buildFields("Mine", [A, null, B]));

    expect(changes).toEqual([
      { kind: "field", field: "title", before: null, after: "Mine" },
      { kind: "tile", change: "added", source: A },
      { kind: "tile", change: "added", source: B },
    ]);
  });

  it("finds nothing for the same tiles in the same order", function findsNothing(): void {
    expect(
      diffCollections(buildFields("L", [A, B]), buildFields("L", [A, B, A])),
    ).toEqual([]);
  });
});
