import type { ModInspection } from "../../mod_api.d.ts";
import { buildApiRangeDescription } from "../../ui/api_range.ts";
import { buildBadge } from "../../ui/badges.ts";
import { buildCardSection } from "../../ui/card_section.ts";
import { buildConfigText } from "../../ui/config_text.ts";
import { buildDataList } from "../../ui/data_list.ts";
import { buildEmptyState } from "../../ui/empty_state.ts";
import { buildPageHeader } from "../../ui/page_header.ts";
import { buildPermissionTable } from "../../ui/permission_table.ts";

/** A value of the details, or the empty state `emptyText` when the mod declares none. */
function describeOptional(value: string | null, emptyText: string): Node {
  if (value === null) {
    return buildEmptyState(emptyText);
  }
  return document.createTextNode(value);
}

/** The mod's header card: its title with its version as a secondary badge, its description, its source and the actions. */
export function buildModHeader(
  inspection: ModInspection,
  actions: HTMLElement[],
): HTMLElement {
  const header = buildPageHeader({
    title: inspection.title,
    badges: [buildBadge(inspection.version, "secondary")],
    description: inspection.description,
    source: inspection.source,
    actions,
  });
  return header;
}

/** "Details": the mod's API range, tile type, default mosaic and config, as a data list. */
export function buildDetailsSection(
  inspection: ModInspection,
  apiVersion: string,
): HTMLElement {
  const details = buildDataList([
    {
      term: "API range",
      value: buildApiRangeDescription(inspection, apiVersion),
    },
    {
      term: "Tile type",
      value: describeOptional(inspection.typeSource, "No tile type"),
    },
    {
      term: "Default mosaic",
      value: describeOptional(inspection.defaultMosaic, "No default mosaic"),
    },
    { term: "Config", value: buildConfigText(inspection.config) },
  ]);
  const section = buildCardSection("Details", [details]);
  return section;
}

/** "Permissions": the declared permissions, each with a badge saying whether it would be granted. */
export function buildPermissionsSection(
  inspection: ModInspection,
): HTMLElement {
  const section = buildCardSection("Permissions", [
    buildPermissionTable(inspection.permissions),
  ]);
  return section;
}
