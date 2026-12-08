import type { ModGrants, ModPermission } from "../mod_api.d.ts";
import { buildBadge } from "./badges.ts";
import { buildEmptyState } from "./empty_state.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";
import { buildStackingTable, buildTableRow } from "./stacking_table.ts";

/** The column headings of the permission table. */
const PERMISSION_COLUMNS = ["Category", "Host", "Reason", "Status"];

/** The permission table: a stacking table with this variant. */
const PERMISSION_TABLE_SELECTOR =
  'table[data-tes-part="stacking-table"][data-tes-variant="permissions"]';

/**
 * A narrow frame: each permission is a small grid, its category and, at the
 * end, its status on the first line, then its host, then its reason. It
 * refines the stacking table's rows, so its selectors are more specific.
 */
export const PERMISSION_TABLE_STYLE: PartStyle = {
  part: "permission-table",
  css: `
    @media (max-width: 29.99rem) {
      ${PERMISSION_TABLE_SELECTOR} > tbody > tr:not([hidden]) { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "category status" "host host" "reason reason"; }
      ${PERMISSION_TABLE_SELECTOR} > tbody > tr > td:nth-child(1) { grid-area: category; }
      ${PERMISSION_TABLE_SELECTOR} > tbody > tr > td:nth-child(2) { grid-area: host; }
      ${PERMISSION_TABLE_SELECTOR} > tbody > tr > td:nth-child(3) { grid-area: reason; }
      ${PERMISSION_TABLE_SELECTOR} > tbody > tr > td:nth-child(4) { grid-area: status; }
    }
  `,
};

function buildPermissionRow(
  permission: ModPermission,
  isGranted: boolean,
): HTMLElement {
  const status = isGranted
    ? buildBadge("granted", "success")
    : buildBadge("not granted", "outline");
  const row = buildTableRow([
    permission.category,
    permission.host,
    permission.reason,
    status,
  ]);
  return row;
}

function buildPermissionRows(permissions: ModGrants): HTMLElement[] {
  const rows: HTMLElement[] = [];
  for (const permission of permissions.granted) {
    rows.push(buildPermissionRow(permission, true));
  }
  for (const permission of permissions.denied) {
    rows.push(buildPermissionRow(permission, false));
  }
  return rows;
}

/**
 * The declared permissions as a stacking table, each with a badge saying
 * whether it would be granted, or the empty state "No permissions".
 */
export function buildPermissionTable(permissions: ModGrants): HTMLElement {
  const rows = buildPermissionRows(permissions);
  if (rows.length === 0) {
    return buildEmptyState("No permissions");
  }
  addPartStyle(PERMISSION_TABLE_STYLE);
  const table = buildStackingTable(PERMISSION_COLUMNS, rows);
  table.dataset.tesVariant = "permissions";
  return table;
}
