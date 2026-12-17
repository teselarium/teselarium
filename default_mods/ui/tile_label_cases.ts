// The cases of a tile's label rule (`tile_label.ts`): a source and a title
// in, a label out. The engine's `tiles.inspect` cannot import the default
// mods' code, so it mirrors the rule, and both suites read this table to
// answer the same labels (src/lib/core/engine/tiles_methods.test.ts and
// ui/tile_label.test.ts). Plain data: it imports nothing.

/** One case of the label rule: the tile's source and `title`, and the label it gets. */
export interface TileLabelCase {
  name: string;
  source: string;
  /** The metadata's `title`, or `undefined` for a tile without one. */
  title: string | number | null | undefined;
  label: string;
}

export const TILE_LABEL_CASES: readonly TileLabelCase[] = [
  {
    name: "a non-empty title",
    source: "https://example.org/books/kallocain.md",
    title: "Kallocain",
    label: "Kallocain",
  },
  {
    name: "no title",
    source: "https://example.org/notes/reading_list.md",
    title: undefined,
    label: "reading_list.md",
  },
  {
    name: "an empty title",
    source: "https://example.org/notes/reading_list.md",
    title: "",
    label: "reading_list.md",
  },
  {
    name: "a title that is not a string",
    source: "https://example.org/notes/reading_list.md",
    title: 1984,
    label: "reading_list.md",
  },
  {
    name: "a null title",
    source: "https://example.org/notes/reading_list.md",
    title: null,
    label: "reading_list.md",
  },
  {
    name: "an encoded file name",
    source: "https://example.org/books/caf%C3%A9.md",
    title: undefined,
    label: "café.md",
  },
  {
    name: "a file name that is not valid percent-encoding",
    source: "https://example.org/books/100%25%zz.md",
    title: undefined,
    label: "100%25%zz.md",
  },
  {
    name: "a folder address with a trailing slash",
    source: "https://example.org/books/kallocain/",
    title: undefined,
    label: "kallocain",
  },
  {
    name: "a stored tile",
    source: "teselarium-browser:///r1/books/fahrenheit_451.md",
    title: undefined,
    label: "fahrenheit_451.md",
  },
];
