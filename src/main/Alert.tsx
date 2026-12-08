import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Alert as VendoredAlert } from "@/vendor/shadcn/ui/alert.tsx";

export { AlertDescription, AlertTitle } from "@/vendor/shadcn/ui/alert.tsx";

type AlertVariant = "default" | "destructive";

/**
 * Each variant's role and the classes it adds to shadcn's, so it matches the
 * mods' `role="alert"` and `role="status"` (the theme README, "Parity with the
 * app"): both get the small shadow, and the destructive alert its role's
 * border. shadcn's alert is always `role="alert"`; a notice is `role="status"`,
 * so screen readers don't interrupt the user for it (`docs/code_conventions.md`,
 * "Semantics and accessibility").
 */
const ALERT_LOOKS: Readonly<
  Record<AlertVariant, { role: string; overrides: string }>
> = Object.freeze({
  default: { role: "status", overrides: "shadow-sm" },
  destructive: { role: "alert", overrides: "border-destructive shadow-sm" },
});

type AlertProps = Omit<ComponentProps<typeof VendoredAlert>, "variant"> & {
  variant?: AlertVariant;
};

/**
 * The app's alert: shadcn's Alert with the role of its urgency and the
 * overrides that make it match the mods' base stylesheet. Project code uses
 * it, never shadcn's directly; the lint enforces it. The alert's parts need no
 * override and are shadcn's.
 */
export function Alert({
  className,
  variant = "default",
  ...props
}: AlertProps): ReactElement {
  const look = ALERT_LOOKS[variant];
  return (
    <VendoredAlert
      variant={variant}
      role={look.role}
      className={cn(look.overrides, className)}
      {...props}
    />
  );
}
