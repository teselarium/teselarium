import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

/** A term of a data list and its value. */
export interface DataListEntry {
  term: string;
  value: string | Node;
}

/** The base stylesheet draws the data list. Here, a long value breaks anywhere, and preformatted text keeps no margin. */
export const DATA_LIST_STYLE: PartStyle = {
  part: "data-list",
  css: `
    dl[data-tes-variant="data-list"] { margin: 0; }
    dl[data-tes-variant="data-list"] dd { min-width: 0; overflow-wrap: anywhere; }
    dl[data-tes-variant="data-list"] dd > pre { margin: 0; }
  `,
};

function buildTerm(entry: DataListEntry): HTMLElement {
  const term = document.createElement("dt");
  term.textContent = entry.term;
  return term;
}

function buildValue(entry: DataListEntry): HTMLElement {
  const value = document.createElement("dd");
  value.append(entry.value);
  return value;
}

/** A data list: `<dl data-tes-variant="data-list">`, each term followed by its value. */
export function buildDataList(entries: DataListEntry[]): HTMLElement {
  addPartStyle(DATA_LIST_STYLE);
  const list = document.createElement("dl");
  list.dataset.tesVariant = "data-list";
  for (const entry of entries) {
    list.append(buildTerm(entry), buildValue(entry));
  }
  return list;
}
