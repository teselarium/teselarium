import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Button as VendoredButton } from "@/vendor/shadcn/ui/button.tsx";
import { readButtonOverrides } from "./button_variants.ts";

/**
 * The app's button: shadcn's Button with the overrides that make it match
 * the mods' base stylesheet (see `BUTTON_VARIANT_OVERRIDES`). Project code
 * uses it, never shadcn's directly; the lint enforces it.
 */
export function Button({
  className,
  variant = "default",
  ...props
}: ComponentProps<typeof VendoredButton>): ReactElement {
  return (
    <VendoredButton
      variant={variant}
      className={cn(readButtonOverrides(variant), className)}
      {...props}
    />
  );
}
