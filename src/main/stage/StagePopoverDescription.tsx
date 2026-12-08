import type { ReactElement, ReactNode } from "react";

interface StagePopoverDescriptionProps {
  children: ReactNode;
}

/** An explanation in a stage bar popover, under its title or its list. */
export function StagePopoverDescription({
  children,
}: StagePopoverDescriptionProps): ReactElement {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}
