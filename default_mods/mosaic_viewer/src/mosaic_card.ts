import type { MosaicInspection } from "../../mod_api.d.ts";
import { buildCardSection } from "../../ui/card_section.ts";
import { buildConfigText } from "../../ui/config_text.ts";
import { buildDataList } from "../../ui/data_list.ts";
import { buildEmptyState } from "../../ui/empty_state.ts";
import { buildPageHeader } from "../../ui/page_header.ts";
import { buildPermissionTable } from "../../ui/permission_table.ts";

/** The mosaic's header card: its title, description and source, and the viewer's actions. */
export function buildMosaicHeader(
  inspection: MosaicInspection,
  actions: HTMLElement[],
): HTMLElement {
  const header = buildPageHeader({
    title: inspection.title,
    badges: [],
    description: inspection.description,
    source: inspection.source,
    actions,
  });
  return header;
}

/** The aliases: a `field ← name, name` line for each field they rename, or the empty state "No aliases". */
function buildAliasList(inspection: MosaicInspection): HTMLElement {
  const entries = Object.entries(inspection.aliases);
  if (entries.length === 0) {
    return buildEmptyState("No aliases");
  }
  const list = document.createElement("ul");
  for (const [field, names] of entries) {
    const item = document.createElement("li");
    item.textContent = `${field} ← ${names.join(", ")}`;
    list.append(item);
  }
  return list;
}

/** "Details": the mosaic's own config overrides and its aliases, as a data list. */
export function buildDetailsSection(inspection: MosaicInspection): HTMLElement {
  const details = buildDataList([
    { term: "Config", value: buildConfigText(inspection.config) },
    { term: "Aliases", value: buildAliasList(inspection) },
  ]);
  const section = buildCardSection("Details", [details]);
  return section;
}

/** "Permissions": the mosaic's `show` lines, each with a badge saying whether it would be granted, as the mod viewer draws permissions. */
export function buildPermissionsSection(
  inspection: MosaicInspection,
): HTMLElement {
  const section = buildCardSection("Permissions", [
    buildPermissionTable(inspection.permissions),
  ]);
  return section;
}
