import type { ModYamlMapping, ModYamlValue } from "../../mod_api.d.ts";
import { buildDataList } from "../../ui/data_list.ts";
import type { DataListEntry } from "../../ui/data_list.ts";
import { isWebAddress } from "./metadata_addresses.ts";
import { buildMetadataLink } from "./metadata_link.ts";

/** A list value as a `<ul>`, each item drawn as a value of its own. */
function buildValueList(values: ModYamlValue[]): HTMLElement {
  const list = document.createElement("ul");
  for (const value of values) {
    const item = document.createElement("li");
    item.append(buildMetadataValue(value));
    list.append(item);
  }
  return list;
}

function isMapping(value: ModYamlValue): value is ModYamlMapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** A value: a nested list for a mapping, a `<ul>` for a list, a link for a web address, text otherwise. */
function buildMetadataValue(value: ModYamlValue): Node {
  if (Array.isArray(value)) {
    return buildValueList(value);
  }
  if (isMapping(value)) {
    return buildMetadataList(value);
  }
  if (typeof value === "string" && isWebAddress(value)) {
    return buildMetadataLink(value);
  }
  return document.createTextNode(String(value));
}

/**
 * The metadata as a data list (`<dl data-tes-variant="data-list">`) in
 * frontmatter order: each key, then its value. A field is hidden by hiding
 * both.
 */
export function buildMetadataList(metadata: ModYamlMapping): HTMLElement {
  const entries: DataListEntry[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    entries.push({ term: key, value: buildMetadataValue(value) });
  }
  return buildDataList(entries);
}
