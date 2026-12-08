import { cn } from "cn";
import { buttonVariants as vendoredButtonVariants } from "@/vendor/shadcn/ui/button.tsx";

/** The options of shadcn's button classes: a variant, a size and extra classes. */
export type ButtonVariantOptions = NonNullable<
  Parameters<typeof vendoredButtonVariants>[0]
>;

export type ButtonVariant = NonNullable<ButtonVariantOptions["variant"]>;

/**
 * The classes every button variant adds to shadcn's, so it matches the base
 * stylesheet's button (the theme README, "Parity with the app"): the theme's
 * radius in place of shadcn's `rounded-md`, 2px less.
 */
export const SHARED_BUTTON_OVERRIDES = "rounded-lg";

/**
 * The classes each variant adds to shadcn's, so it matches the base
 * stylesheet's button of that variant. Filled variants get a border in their
 * fill and the small shadow, as the mods' buttons have. The outline button is
 * filled with the muted color in both color schemes, the destructive button
 * uses its role's foreground and full fill, and the link button is teal and
 * underlined like every other link.
 */
export const BUTTON_VARIANT_OVERRIDES: Readonly<Record<ButtonVariant, string>> =
  Object.freeze({
    default: "border border-primary shadow-xs",
    destructive:
      "border border-destructive text-destructive-foreground shadow-xs dark:bg-destructive",
    outline: "bg-muted dark:border-border dark:bg-muted",
    secondary: "border border-secondary shadow-xs",
    ghost: "",
    link: "text-link underline",
  });

/** The overrides of a variant, shared ones first. */
export function readButtonOverrides(
  variant: ButtonVariant | null | undefined,
): string {
  const overrides = cn(
    SHARED_BUTTON_OVERRIDES,
    BUTTON_VARIANT_OVERRIDES[variant ?? "default"],
  );
  return overrides;
}

/**
 * The classes of the app's button, for an element that looks like one but is
 * not a `Button`, such as a link: shadcn's classes with the app's overrides.
 */
export function buttonVariants(options: ButtonVariantOptions = {}): string {
  const classes = cn(
    vendoredButtonVariants({ ...options, className: undefined }),
    readButtonOverrides(options.variant),
    options.className,
  );
  return classes;
}
