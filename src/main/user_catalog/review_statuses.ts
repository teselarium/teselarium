import type {
  CollectionTileSummary,
  ImportStatus,
} from "../../lib/user_catalog/index.ts";
import type { BadgeVariant } from "../badge_variants.ts";

/** How the review shows a status: its label and its badge variant. */
export interface StatusView {
  label: string;
  variant: BadgeVariant;
}

/** The badge of each status (`user-catalog`, "User catalog dialog colors"). */
export const STATUS_VIEWS: Record<ImportStatus, StatusView> = {
  new: { label: "New", variant: "success" },
  changed: { label: "Changed", variant: "warning" },
  unchanged: { label: "Unchanged", variant: "outline" },
  "changed-here": { label: "Changed here only", variant: "outline" },
  conflict: { label: "Changed here and in the file", variant: "warning" },
  invalid: { label: "Not a mosaic", variant: "destructive" },
  "not-collection": { label: "Not a collection", variant: "destructive" },
  "not-tile": { label: "Not a tile", variant: "destructive" },
  "not-importable": { label: "Not importable yet", variant: "outline" },
  missing: { label: "Not in the folder", variant: "outline" },
};

/** The statuses a collection's summary counts, in its order, with how a count names each. */
const SUMMARY_STATUSES: readonly [ImportStatus, string][] = [
  ["new", "new"],
  ["changed", "changed"],
  ["unchanged", "unchanged"],
  ["changed-here", "changed here only"],
  ["conflict", "changed here and in the file"],
  ["not-tile", "not a tile"],
];

/** `1 media file` or `2 media files`. */
export function describeMediaCount(count: number): string {
  const mediaCount = `${count} ${count === 1 ? "media file" : "media files"}`;
  return mediaCount;
}

/**
 * What a collection's row says of its tiles: how many it lists, and the
 * media files they bring, then how many are new, changed, unchanged, in
 * conflict, not tiles, or not in this browser. `Lists 2 tiles: 2 new.`,
 * `Lists 2 tiles and 2 media files: 2 new.`, or `Lists no tile.`.
 */
export function describeTileSummary(summary: CollectionTileSummary): string {
  if (summary.listed === 0) {
    return "Lists no tile.";
  }
  const counts: string[] = [];
  for (const [status, name] of SUMMARY_STATUSES) {
    const count = summary.statuses[status] ?? 0;
    if (count > 0) {
      counts.push(`${count} ${name}`);
    }
  }
  if (summary.missing > 0) {
    counts.push(`${summary.missing} not in this browser`);
  }
  const tiles = `${summary.listed} ${summary.listed === 1 ? "tile" : "tiles"}`;
  const media =
    summary.media > 0 ? ` and ${describeMediaCount(summary.media)}` : "";
  const listed = `Lists ${tiles}${media}`;
  if (counts.length === 0) {
    const listedOnly = `${listed}.`;
    return listedOnly;
  }
  const description = `${listed}: ${counts.join(", ")}.`;
  return description;
}
