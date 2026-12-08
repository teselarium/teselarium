import { cn } from "cn";
import type { ComponentProps, ReactElement } from "react";
import { Item as VendoredItem } from "@/vendor/shadcn/ui/item.tsx";

export {
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemMedia,
  ItemTitle,
} from "@/vendor/shadcn/ui/item.tsx";

/**
 * The item's override: no side padding, so a row's content lines up with the
 * title and text around it, as in the Settings cards. Rows are separated by
 * their top and bottom padding.
 */
export const ITEM_OVERRIDES = "px-0";

/**
 * The app's item, a row of a list or a card: shadcn's Item with the override
 * that aligns it. Project code uses it, never shadcn's directly; the lint
 * enforces it. The item's parts need no override and are shadcn's.
 */
export function Item({
  className,
  ...props
}: ComponentProps<typeof VendoredItem>): ReactElement {
  return <VendoredItem className={cn(ITEM_OVERRIDES, className)} {...props} />;
}
