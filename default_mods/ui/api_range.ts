import type { ModInspection } from "../mod_api.d.ts";
import { buildBadge } from "./badges.ts";

/**
 * A mod's `api` range with a badge telling whether it matches the app's mod
 * API version, which is shown too when it does not, or a sentence saying the
 * mod declares none.
 */
export function buildApiRangeDescription(
  inspection: ModInspection,
  apiVersion: string,
): HTMLElement {
  const description = document.createElement("span");
  if (inspection.api === null) {
    description.textContent = "The mod declares no API range.";
    return description;
  }
  const range = document.createElement("code");
  range.textContent = inspection.api;
  if (inspection.apiCompatible) {
    description.append(range, " ", buildBadge("matches", "success"));
    return description;
  }
  description.append(
    range,
    " ",
    buildBadge("does not match", "warning"),
    ` This app has mod API ${apiVersion}.`,
  );
  return description;
}
