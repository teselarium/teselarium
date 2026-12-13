// Cases of stored media: a stored tile's metadata names its stored files by
// the frame's `blob:` URLs, and its `media` lists them. The case makes its
// own `blob:` URLs, as the frame loader does, from files it writes itself.

import type { CaseContext, ModTile, ModTileMedia } from "../../mod_api.d.ts";
import { countValueLines } from "../src/metadata_lines.ts";
import { buildCaseTile, findMetadataValue } from "./case_helpers.ts";

/** A small square SVG, so the case's thumbnail loads without a request. */
const COVER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><rect width="20" height="20" fill="gray"/></svg>';

const STORED_TILES = "teselarium-browser:///r1/tiles/";

/** A stored file of the tile, with a `blob:` URL of this frame. */
function buildStoredMedia(
  fileName: string,
  type: string,
  content: string,
): ModTileMedia {
  const blob = new Blob([content], { type });
  const entry: ModTileMedia = {
    url: URL.createObjectURL(blob),
    source: `${STORED_TILES}${fileName}`,
    type,
  };
  return entry;
}

/** A stored tile whose `key` is the stored file of `entry`. */
function buildStoredTile(
  context: CaseContext,
  key: string,
  entry: ModTileMedia,
): ModTile {
  const tile: ModTile = {
    ...buildCaseTile(context, "stored.md", { [key]: entry.url }),
    media: [entry],
  };
  return tile;
}

function isLoaded(image: HTMLImageElement): boolean {
  return image.complete && image.naturalHeight > 0;
}

export async function showsStoredCover(context: CaseContext): Promise<void> {
  const cover = buildStoredMedia("cover.jpg", "image/svg+xml", COVER_SVG);
  await context.mount({
    tiles: [buildStoredTile(context, "cover", cover)],
    collection: null,
  });

  const value = findMetadataValue(context, "cover");
  const thumbnail = value.querySelector("img");
  if (thumbnail === null) {
    throw new Error("The viewer draws no thumbnail for a stored image.");
  }
  context.expect(value.textContent).toBe("cover.jpg");
  context.expect(value.querySelector("a")).toBe(null);
  context.expect(thumbnail.getAttribute("src")).toBe(cover.url);
  context.expect(thumbnail.getAttribute("alt")).toBe("");
  // A check's frame is transparent but laid out: load the image now.
  thumbnail.loading = "eager";
  await context.waitFor(isLoaded.bind(undefined, thumbnail));
  const lineHeight = parseFloat(getComputedStyle(value).lineHeight);
  const height = thumbnail.getBoundingClientRect().height;
  context.expect(Math.abs(height - 2 * lineHeight) < 1).toBe(true);
}

export async function showsStoredSound(context: CaseContext): Promise<void> {
  const theme = buildStoredMedia("theme.mp3", "audio/mpeg", "ID3");
  await context.mount({
    tiles: [buildStoredTile(context, "theme", theme)],
    collection: null,
  });

  const value = findMetadataValue(context, "theme");
  context.expect(value.textContent).toBe("theme.mp3");
  context.expect(value.querySelector("img")).toBe(null);
  context.expect(value.querySelector("a")).toBe(null);
}

export function countsStoredMediaLines(context: CaseContext): void {
  const media: ModTileMedia[] = [
    { url: "blob:null/1", source: `${STORED_TILES}a.jpg`, type: "image/jpeg" },
    { url: "blob:null/2", source: `${STORED_TILES}a.mp3`, type: "audio/mpeg" },
  ];

  context.expect(countValueLines("blob:null/1", media)).toBe(2);
  context.expect(countValueLines("blob:null/2", media)).toBe(1);
  context.expect(countValueLines(["blob:null/1", "x"], media)).toBe(3);
  context.expect(countValueLines("blob:null/1")).toBe(1);
}
