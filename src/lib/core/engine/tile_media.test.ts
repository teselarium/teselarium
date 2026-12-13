import { describe, expect, it, vi } from "vitest";
import type { BrowserFileReader, BrowserMedia } from "../../files/index.ts";
import type { Tile } from "../../tile/index.ts";
import { deliverTileMedia } from "./tile_media.ts";

const STORED_MEDIA: ReadonlyMap<string, string> = new Map([
  ["teselarium-browser:///r1/tiles/cover.jpg", "image/jpeg"],
  ["teselarium-browser:///r1/tiles/theme.mp3", "audio/mpeg"],
]);

async function readStoredMedia(address: string): Promise<BrowserMedia | null> {
  const type = STORED_MEDIA.get(address);
  if (type === undefined) {
    return null;
  }
  const media: BrowserMedia = { bytes: new Uint8Array([1, 2]).buffer, type };
  return media;
}

async function readNoText(): Promise<null> {
  return null;
}

function buildReader(): BrowserFileReader {
  const reader: BrowserFileReader = {
    readText: readNoText,
    readBlob: vi.fn<typeof readStoredMedia>(readStoredMedia),
  };
  return reader;
}

/** A stored tile as the engine gives it: metadata already resolved against its source. */
function buildStoredTile(
  name: string,
  metadata: Tile["metadata"],
  body = "",
): Tile {
  const tile: Tile = {
    source: `teselarium-browser:///r1/tiles/${name}.md`,
    metadata,
    body,
    types: [],
  };
  return tile;
}

describe("deliverTileMedia", function describeDeliverTileMedia(): void {
  it("Two tiles, one image", async function deliversSharedImageOnce(): Promise<void> {
    const reader = buildReader();
    const tiles = [
      buildStoredTile("a", {
        cover: "teselarium-browser:///r1/tiles/cover.jpg",
      }),
      buildStoredTile("b", {}, "![Cover](./cover.jpg)"),
    ];

    const delivery = await deliverTileMedia(tiles, reader);

    expect(delivery.files).toHaveLength(1);
    expect(delivery.files[0].source).toBe(
      "teselarium-browser:///r1/tiles/cover.jpg",
    );
    expect(reader.readBlob).toHaveBeenCalledOnce();
    expect(delivery.tiles[0].media[0].source).toBe(
      delivery.tiles[1].media[0].source,
    );
  });

  it("Tile with a cover and a sound", async function listsMediaInOrder(): Promise<void> {
    const tile = buildStoredTile("a", {
      cover: "teselarium-browser:///r1/tiles/cover.jpg",
      theme: "teselarium-browser:///r1/tiles/theme.mp3",
    });

    const delivery = await deliverTileMedia([tile], buildReader());

    expect(delivery.tiles[0].media).toEqual([
      {
        url: "teselarium-browser:///r1/tiles/cover.jpg",
        source: "teselarium-browser:///r1/tiles/cover.jpg",
        type: "image/jpeg",
      },
      {
        url: "teselarium-browser:///r1/tiles/theme.mp3",
        source: "teselarium-browser:///r1/tiles/theme.mp3",
        type: "audio/mpeg",
      },
    ]);
    expect(tile).not.toHaveProperty("media");
  });

  it("Missing stored file", async function leavesMissingFileOut(): Promise<void> {
    const tile = buildStoredTile("a", {
      cover: "teselarium-browser:///r1/tiles/gone.jpg",
    });

    const delivery = await deliverTileMedia([tile], buildReader());

    expect(delivery.tiles[0].media).toEqual([]);
    expect(delivery.tiles[0].metadata.cover).toBe(
      "teselarium-browser:///r1/tiles/gone.jpg",
    );
    expect(delivery.files).toEqual([]);
  });

  it("Remote tile", async function givesRemoteTileNoMedia(): Promise<void> {
    const reader = buildReader();
    const tile: Tile = {
      source: "https://example.org/books/kallocain.md",
      metadata: { cover: "https://example.org/books/cover.jpg" },
      body: "![Cover](./cover.jpg)",
      types: [],
    };

    const delivery = await deliverTileMedia([tile], reader);

    expect(delivery.tiles[0].media).toEqual([]);
    expect(reader.readBlob).not.toHaveBeenCalled();
  });
});
