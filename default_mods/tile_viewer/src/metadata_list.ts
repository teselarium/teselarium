import type {
  ModTileMedia,
  ModYamlMapping,
  ModYamlValue,
} from "../../mod_api.d.ts";
import { buildDataList } from "../../ui/data_list.ts";
import type { DataListEntry } from "../../ui/data_list.ts";
import { isWebAddress } from "./metadata_addresses.ts";
import { buildMetadataLink, buildStoredMediaValue } from "./metadata_link.ts";
import { findStoredMedia } from "./stored_media.ts";

/** A list value as a `<ul>`, each item drawn as a value of its own. */
function buildValueList(
  values: ModYamlValue[],
  media: readonly ModTileMedia[],
): HTMLElement {
  const list = document.createElement("ul");
  for (const value of values) {
    const item = document.createElement("li");
    item.append(buildMetadataValue(value, media));
    list.append(item);
  }
  return list;
}

function isMapping(value: ModYamlValue): value is ModYamlMapping {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** A string value: a stored media file by its name, a link for a web address, text otherwise. */
function buildStringValue(value: string, media: readonly ModTileMedia[]): Node {
  const entry = findStoredMedia(media, value);
  if (entry !== null) {
    return buildStoredMediaValue(entry);
  }
  if (isWebAddress(value)) {
    return buildMetadataLink(value);
  }
  return document.createTextNode(value);
}

/**
 * A value: a nested list for a mapping, a `<ul>` for a list, a stored media
 * file by its name, a link for a web address, text otherwise.
 */
function buildMetadataValue(
  value: ModYamlValue,
  media: readonly ModTileMedia[],
): Node {
  if (Array.isArray(value)) {
    return buildValueList(value, media);
  }
  if (isMapping(value)) {
    return buildMetadataList(value, media);
  }
  if (typeof value === "string") {
    return buildStringValue(value, media);
  }
  return document.createTextNode(String(value));
}

/**
 * The metadata as a data list (`<dl data-tes-variant="data-list">`) in
 * frontmatter order: each key, then its value. A value that is the `url` of
 * an entry of the tile's `media` shows the stored file. A field is hidden by
 * hiding both.
 */
export function buildMetadataList(
  metadata: ModYamlMapping,
  media: readonly ModTileMedia[] = [],
): HTMLElement {
  const entries: DataListEntry[] = [];
  for (const [key, value] of Object.entries(metadata)) {
    entries.push({ term: key, value: buildMetadataValue(value, media) });
  }
  return buildDataList(entries);
}
