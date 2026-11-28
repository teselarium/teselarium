import { Link } from "lucide-react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { TooltipProvider } from "@/vendor/shadcn/ui/tooltip.tsx";
import { readTooltipOnFocus } from "../../test/tooltip_texts.ts";
import type { ExternalLinkDefinition } from "../sections/external_links.ts";
import { SidebarLinkItem } from "./SidebarLinkItem.tsx";

const LINK: ExternalLinkDefinition = {
  id: "github",
  label: "GitHub",
  href: "https://github.com/teselarium/teselarium",
  icon: { lucide: Link },
};

function renderLink(isExpanded: boolean): HTMLElement {
  render(
    <TooltipProvider>
      <ul>
        <SidebarLinkItem link={LINK} isExpanded={isExpanded} />
      </ul>
    </TooltipProvider>,
  );
  return screen.getByRole("link");
}

describe("SidebarLinkItem", function describeSidebarLinkItem(): void {
  it("opens the address in a new tab, without access to the app", function opensInNewTab(): void {
    const link = renderLink(true);

    expect(link).toHaveAttribute("href", LINK.href);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.getAttribute("rel")?.split(" ")).toEqual(
      expect.arrayContaining(["noopener", "noreferrer"]),
    );
  });

  it("names itself with its label and that it opens in a new tab", function namesItself(): void {
    renderLink(true);

    expect(
      screen.getByRole("link", { name: "GitHub, opens in a new tab" }),
    ).toBeInTheDocument();
  });

  it("keeps the same name in the rail", function keepsNameInRail(): void {
    renderLink(false);

    expect(
      screen.getByRole("link", { name: "GitHub, opens in a new tab" }),
    ).toBeInTheDocument();
  });

  it("is never the current item", function isNeverCurrent(): void {
    const link = renderLink(true);

    expect(link).not.toHaveAttribute("aria-current");
  });

  it("does not take over a click: no default prevented, no history entry", function leavesClickToBrowser(): void {
    const link = renderLink(true);
    const historyLength = window.history.length;

    const wasNotCancelled = link.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true }),
    );

    expect(wasNotCancelled).toBe(true);
    expect(window.history.length).toBe(historyLength);
  });

  it("shows its label when expanded, with no tooltip", function showsLabelExpanded(): void {
    const link = renderLink(true);

    expect(link).toHaveTextContent("GitHub");
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("shows a tooltip with its label on focus in the rail", async function showsRailTooltip(): Promise<void> {
    const link = renderLink(false);

    const text = await readTooltipOnFocus(link);

    expect(text).toBe("GitHub");
  });
});
