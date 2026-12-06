import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Card as VendoredCard } from "@/vendor/shadcn/ui/card.tsx";

export {
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/vendor/shadcn/ui/card.tsx";

/**
 * The card's override, so it matches the mods' `<article>`: the theme's
 * radius in place of shadcn's `rounded-xl`, 4px more.
 */
export const CARD_OVERRIDES = "rounded-lg";

/**
 * The app's card: shadcn's Card with the override that makes it match the
 * mods' base stylesheet. Project code uses it, never shadcn's directly; the
 * lint enforces it. The card's parts need no override and are shadcn's.
 */
export function Card({
  className,
  ...props
}: ComponentProps<typeof VendoredCard>): ReactElement {
  return <VendoredCard className={cn(CARD_OVERRIDES, className)} {...props} />;
}
