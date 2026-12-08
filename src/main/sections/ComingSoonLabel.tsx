import type { ReactElement } from "react";

/** The words that mark a section not yet available, also used in the sidebar's tooltip. */
export const COMING_SOON = "Coming soon";

/** The mark of a section not yet available, after its name in the sidebar and Settings. */
export function ComingSoonLabel(): ReactElement {
  return <span className="text-xs text-muted-foreground">{COMING_SOON}</span>;
}
