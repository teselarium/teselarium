/** The badge variants of the base stylesheet (docs/modules/lib/core/theme/README.md). */
export type BadgeVariant =
  | "primary"
  | "secondary"
  | "tag"
  | "outline"
  | "destructive"
  | "success"
  | "warning";

/** A badge: a `<span>` with `data-tes-variant`, which the base stylesheet draws. */
export function buildBadge(text: string, variant: BadgeVariant): HTMLElement {
  const badge = document.createElement("span");
  badge.dataset.tesVariant = variant;
  badge.textContent = text;
  return badge;
}
