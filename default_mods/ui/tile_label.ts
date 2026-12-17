// Pure: a tile in, its label out. The rule is "Labels of inspected tiles"
// of the mod API, which the engine's `tiles.inspect` mirrors; both are
// checked against the cases of `tile_label_cases.ts`.

import type { ModYamlMapping } from "../mod_api.d.ts";

/** What the label of a tile is read from: its address and its metadata. */
export interface LabeledTile {
  source: string;
  metadata: ModYamlMapping;
}

/** The last non-empty path segment of an address, still encoded, or the address without one. */
function readFileName(address: string): string {
  const path = URL.canParse(address) ? new URL(address).pathname : address;
  let fileName = address;
  for (const segment of path.split("/")) {
    if (segment !== "") {
      fileName = segment;
    }
  }
  return fileName;
}

/** A path segment decoded, or as it is when it is not valid percent-encoding. */
function decodeSegment(segment: string): string {
  try {
    const decoded = decodeURIComponent(segment);
    return decoded;
  } catch {
    return segment;
  }
}

/** The tile's label: its `title` when it is a non-empty string, or the decoded file name of its source. */
export function readTileLabel(tile: LabeledTile): string {
  const title = tile.metadata.title;
  if (typeof title === "string" && title !== "") {
    return title;
  }
  return decodeSegment(readFileName(tile.source));
}
