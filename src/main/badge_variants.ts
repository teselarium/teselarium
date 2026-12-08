/** The badge variants, named as the mods' `data-tes-variant` names them. */
export const BADGE_VARIANTS = Object.freeze([
  "primary",
  "secondary",
  "outline",
  "destructive",
  "success",
  "warning",
  "tag",
] as const);

export type BadgeVariant = (typeof BADGE_VARIANTS)[number];
