/** Prefixes that mark a tile's metadata string as a path relative to its tile. */
const RELATIVE_PATH_MARKERS = ["./", "../"];

/** Whether a tile's metadata string is a path relative to the tile: it starts with `./` or `../`. */
export function isRelativeTilePath(value: string): boolean {
  for (const marker of RELATIVE_PATH_MARKERS) {
    if (value.startsWith(marker)) {
      return true;
    }
  }
  return false;
}
