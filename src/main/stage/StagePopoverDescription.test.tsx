import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { StagePopoverDescription } from "./StagePopoverDescription.tsx";

describe("StagePopoverDescription", function describeDescription(): void {
  it("shows its explanation as a paragraph", function showsText(): void {
    render(
      <StagePopoverDescription>
        This combination keeps the sites of <code>map.yaml</code>.
      </StagePopoverDescription>,
    );

    const description = screen.getByText(/This combination keeps the sites of/);
    expect(description.tagName).toBe("P");
    expect(description).toHaveTextContent(
      "This combination keeps the sites of map.yaml.",
    );
  });
});
