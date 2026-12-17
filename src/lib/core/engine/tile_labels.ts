// The label of an inspected tile ("Labels of inspected tiles" in the mod
// API). The default mods' `default_mods/ui/tile_label.ts` has the same rule,
// which the engine cannot import; both are checked against the cases of
// `default_mods/ui/tile_label_cases.ts`.

import type { ParsedMarkdown } from "../../files/index.ts";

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
export function readTileLabel(
  tile: Pick<ParsedMarkdown, "source" | "metadata">,
): string {
  const title = tile.metadata.title;
  if (typeof title === "string" && title !== "") {
    return title;
  }
  return decodeSegment(readFileName(tile.source));
}
