import { describe, expect, it } from "vitest";
import type { Tile } from "../tile/index.ts";
import {
  buildRelativeAddress,
  listMediaReferences,
  listUnreferencedMedia,
} from "./media_references.ts";

const TILE_ADDRESS = "teselarium-browser:///r1/tiles/a.md";

function buildTile(
  metadata: Tile["metadata"],
  body: string = "",
  source: string = TILE_ADDRESS,
): Tile {
  const tile: Tile = { source, metadata, body, types: [] };
  return tile;
}

describe("listMediaReferences", function describeListMediaReferences(): void {
  it("finds relative metadata strings, deep, then body media, each once", function findsReferences(): void {
    const tile = buildTile(
      {
        cover: "./cover.JPG",
        gallery: ["../shared/map.png", { sound: "./theme.mp3" }],
        notes: "./notes.pdf",
        site: "https://example.org/a.png",
        again: "./cover.JPG",
      },
      "![Map](../shared/map.png)\n\n![Still](./still%20one.webp)",
    );

    const references = listMediaReferences(tile);

    expect(references).toEqual([
      {
        written: "./cover.JPG",
        address: "teselarium-browser:///r1/tiles/cover.JPG",
        type: "image/jpeg",
      },
      {
        written: "../shared/map.png",
        address: "teselarium-browser:///r1/shared/map.png",
        type: "image/png",
      },
      {
        written: "./theme.mp3",
        address: "teselarium-browser:///r1/tiles/theme.mp3",
        type: "audio/mpeg",
      },
      {
        written: "./still one.webp",
        address: "teselarium-browser:///r1/tiles/still%20one.webp",
        type: "image/webp",
      },
    ]);
  });

  it("gives the same references for metadata the engine resolved", function readsResolvedMetadata(): void {
    const tile = buildTile({
      cover: "teselarium-browser:///r1/tiles/cover.jpg",
    });

    expect(listMediaReferences(tile)).toEqual([
      {
        written: "teselarium-browser:///r1/tiles/cover.jpg",
        address: "teselarium-browser:///r1/tiles/cover.jpg",
        type: "image/jpeg",
      },
    ]);
  });

  it("Remote tile", function findsNoneForRemoteTile(): void {
    const tile = buildTile(
      { cover: "./cover.jpg" },
      "![Cover](./cover.jpg)",
      "https://example.org/books/kallocain.md",
    );

    expect(listMediaReferences(tile)).toEqual([]);
  });

  it("uses the body media it is given", function usesGivenBodyMedia(): void {
    const tile = buildTile({}, "no media here");

    const references = listMediaReferences(tile, [
      "teselarium-browser:///r1/tiles/b.png",
    ]);

    expect(references[0].address).toBe("teselarium-browser:///r1/tiles/b.png");
  });
});

describe("buildRelativeAddress", function describeBuildRelativeAddress(): void {
  it("writes a path relative to the tile that resolves back", function buildsRelative(): void {
    const address = "teselarium-browser:///r1/covers/a%20b.jpg";

    const relative = buildRelativeAddress(address, TILE_ADDRESS);

    expect(relative).toBe("../covers/a%20b.jpg");
    expect(new URL(relative, TILE_ADDRESS).href).toBe(address);
    expect(
      buildRelativeAddress(
        "teselarium-browser:///r1/tiles/c/d.png",
        TILE_ADDRESS,
      ),
    ).toBe("./c/d.png");
  });
});

describe("listUnreferencedMedia", function describeListUnreferencedMedia(): void {
  it("lists the media no tile refers to anymore", function listsUnreferenced(): void {
    const before = new Map([
      ["a.md", ["cover.jpg", "a.png"]],
      ["b.md", ["cover.jpg"]],
    ]);
    const after = new Map([["b.md", ["cover.jpg"]]]);

    expect(listUnreferencedMedia(before, after)).toEqual(["a.png"]);
  });
});
