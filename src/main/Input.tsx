import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Input as VendoredInput } from "@/vendor/shadcn/ui/input.tsx";

/**
 * The input's overrides, so it matches the mods' text field: a card surface
 * in both color schemes, the theme's radius, and no shadow, since form
 * fields have none.
 */
export const INPUT_OVERRIDES = "rounded-lg bg-card shadow-none dark:bg-card";

/**
 * The app's text field: shadcn's Input with the overrides that make it match
 * the mods' base stylesheet. Project code uses it, never shadcn's directly;
 * the lint enforces it.
 */
export function Input({
  className,
  ...props
}: ComponentProps<typeof VendoredInput>): ReactElement {
  return (
    <VendoredInput className={cn(INPUT_OVERRIDES, className)} {...props} />
  );
}
