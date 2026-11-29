import type { ReactElement } from "react";
import { HoverTooltip } from "../HoverTooltip.tsx";
import type { ExternalLinkDefinition } from "../sections/external_links.ts";
import { SectionIcon } from "./SectionIcon.tsx";
import { readSidebarRowClass } from "./sidebar_rows.ts";
import { SidebarIconCell } from "./SidebarIconCell.tsx";

interface SidebarLinkItemProps {
  link: ExternalLinkDefinition;
  /** Expanded rows show their label; in the rail the label is the tooltip and part of the accessible name. */
  isExpanded: boolean;
}

function renderLabel(label: string, isExpanded: boolean): ReactElement | null {
  if (!isExpanded) {
    return null;
  }
  return <span className="min-w-0 flex-1 truncate">{label}</span>;
}

/**
 * One external link of the sidebar: a plain link that opens its address in a
 * new tab, with no access to the app's window. It has the look of a section
 * item, but it is not a section: it adds no history entry and is never the
 * current item. In the rail a tooltip names it. Its accessible name, set
 * whole so no space splits it, says it leaves the app.
 */
export function SidebarLinkItem({
  link,
  isExpanded,
}: SidebarLinkItemProps): ReactElement {
  const anchor = (
    <a
      href={link.href}
      aria-label={`${link.label}, opens in a new tab`}
      target="_blank"
      rel="noopener noreferrer"
      className={readSidebarRowClass(isExpanded)}
    >
      <SidebarIconCell>
        <SectionIcon icon={link.icon} />
      </SidebarIconCell>
      {renderLabel(link.label, isExpanded)}
    </a>
  );
  if (isExpanded) {
    return <li>{anchor}</li>;
  }
  return (
    <li>
      <HoverTooltip content={link.label} side="right">
        {anchor}
      </HoverTooltip>
    </li>
  );
}
