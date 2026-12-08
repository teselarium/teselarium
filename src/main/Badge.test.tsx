import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Badge } from "./Badge.tsx";
import { BADGE_VARIANTS } from "./badge_variants.ts";

describe("Badge", function describeBadge(): void {
  it.each(BADGE_VARIANTS)(
    "renders the %s badge with its content",
    function rendersVariant(variant): void {
      render(<Badge variant={variant}>Label of {variant}</Badge>);

      const badge = screen.getByText(`Label of ${variant}`);
      expect(badge.tagName).toBe("SPAN");
      expect(badge).toHaveAttribute("data-variant", variant);
    },
  );

  it("is a primary badge without a variant", function defaultsToPrimary(): void {
    render(<Badge>Draft</Badge>);

    expect(screen.getByText("Draft")).toHaveAttribute(
      "data-variant",
      "primary",
    );
  });
});
