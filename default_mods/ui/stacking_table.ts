import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";
import { VISUALLY_HIDDEN_DECLARATIONS } from "./visually_hidden.ts";

/** The hook of the stacking table, on its `<table>`. */
const STACKING_TABLE_SELECTOR = 'table[data-tes-part="stacking-table"]';

/**
 * A narrow frame, such as a phone's, below the data list's breakpoint: each
 * row is a block, its cells one under the other. The header row is hidden
 * visually, with the visually hidden part's declarations, but stays for
 * screen readers, and the explicit roles of the table's parts keep its
 * semantics. A hidden row stays hidden: the rule that sets `display` skips
 * it.
 */
export const STACKING_TABLE_STYLE: PartStyle = {
  part: "stacking-table",
  css: `
    ${STACKING_TABLE_SELECTOR} { margin: 0; }
    ${STACKING_TABLE_SELECTOR} td { overflow-wrap: anywhere; }
    @media (max-width: 29.99rem) {
      ${STACKING_TABLE_SELECTOR}, ${STACKING_TABLE_SELECTOR} > tbody { display: block; }
      ${STACKING_TABLE_SELECTOR} > thead { ${VISUALLY_HIDDEN_DECLARATIONS} }
      ${STACKING_TABLE_SELECTOR} > tbody > tr:not([hidden]) { display: block; }
      ${STACKING_TABLE_SELECTOR} > tbody > tr > td { display: block; }
    }
  `,
};

/**
 * The explicit role of each cell. A table that stacks its rows changes its
 * parts' `display`, and some browsers then drop the implicit table
 * semantics. Explicit roles keep them.
 */
const CELL_ROLES: Record<"td" | "th", string> = {
  td: "cell",
  th: "columnheader",
};

function buildCell(tagName: "td" | "th", content: string | Node): HTMLElement {
  const cell = document.createElement(tagName);
  cell.setAttribute("role", CELL_ROLES[tagName]);
  cell.append(content);
  return cell;
}

/** A row of the stacking table: a `<tr>` with a cell for each content, all with their explicit roles. */
export function buildTableRow(cells: (string | Node)[]): HTMLElement {
  const row = document.createElement("tr");
  row.setAttribute("role", "row");
  for (const content of cells) {
    row.append(buildCell("td", content));
  }
  return row;
}

function buildHeaderGroup(columns: (string | Node)[]): HTMLElement {
  const header = document.createElement("tr");
  header.setAttribute("role", "row");
  for (const column of columns) {
    header.append(buildCell("th", column));
  }
  const head = document.createElement("thead");
  head.setAttribute("role", "rowgroup");
  head.append(header);
  return head;
}

/**
 * A table that stacks its rows below 30rem: `<table data-tes-part="stacking-table">`
 * with a header row of `columns` and the given rows, every part with its
 * explicit table role. A column heading may be a node, such as a visually
 * hidden one for a column whose cells need no caption.
 */
export function buildStackingTable(
  columns: (string | Node)[],
  rows: HTMLElement[],
): HTMLElement {
  addPartStyle(STACKING_TABLE_STYLE);
  const body = document.createElement("tbody");
  body.setAttribute("role", "rowgroup");
  body.append(...rows);
  const table = document.createElement("table");
  table.setAttribute("role", "table");
  table.dataset.tesPart = "stacking-table";
  table.append(buildHeaderGroup(columns), body);
  return table;
}
