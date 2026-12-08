import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Badge as VendoredBadge } from "@/vendor/shadcn/ui/badge.tsx";
import type { BadgeVariant } from "./badge_variants.ts";

type VendoredBadgeVariant = NonNullable<
  ComponentProps<typeof VendoredBadge>["variant"]
>;

interface BadgeLook {
  vendoredVariant: VendoredBadgeVariant;
  overrides: string;
}

/**
 * Each variant's shadcn variant and the classes it adds, so it matches the
 * base stylesheet's badge of that variant (the theme README, "Parity with the
 * app"). Borders are set explicitly: the parity check compares computed border
 * colors, and shadcn's `border-transparent` differs from the base stylesheet's
 * border in the badge's fill. Status badges keep their role's color as text
 * and border, with no fill, so their text has the contrast the theme gives
 * each text role.
 */
const BADGE_LOOKS: Readonly<Record<BadgeVariant, BadgeLook>> = Object.freeze({
  primary: { vendoredVariant: "default", overrides: "border-primary" },
  secondary: { vendoredVariant: "secondary", overrides: "border-secondary" },
  outline: { vendoredVariant: "outline", overrides: "" },
  destructive: {
    vendoredVariant: "outline",
    overrides: "border-destructive text-destructive",
  },
  success: {
    vendoredVariant: "outline",
    overrides: "border-success text-success",
  },
  warning: {
    vendoredVariant: "outline",
    overrides: "border-warning text-warning",
  },
  tag: {
    vendoredVariant: "outline",
    overrides: "border-highlight bg-highlight text-highlight-foreground",
  },
});

type BadgeProps = Omit<ComponentProps<typeof VendoredBadge>, "variant"> & {
  variant?: BadgeVariant;
};

/**
 * The app's badge: shadcn's Badge with the mods' variants. Project code uses
 * it, never shadcn's directly; the lint enforces it. `data-variant` names the
 * app's variant.
 */
export function Badge({
  className,
  variant = "primary",
  ...props
}: BadgeProps): ReactElement {
  const look = BADGE_LOOKS[variant];
  return (
    <VendoredBadge
      variant={look.vendoredVariant}
      className={cn(look.overrides, className)}
      {...props}
      data-variant={variant}
    />
  );
}
