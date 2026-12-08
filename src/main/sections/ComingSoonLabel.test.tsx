import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ComingSoonLabel } from "./ComingSoonLabel.tsx";

describe("ComingSoonLabel", function describeLabel(): void {
  it("says the section is coming soon", function showsText(): void {
    render(<ComingSoonLabel />);

    expect(screen.getByText("Coming soon")).toBeInTheDocument();
  });
});
