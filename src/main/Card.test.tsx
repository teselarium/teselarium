import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Card } from "./Card.tsx";

describe("Card", function describeCard(): void {
  it("uses the theme's radius and the small shadow", function setsRadius(): void {
    render(<Card data-testid="card">Settings</Card>);

    const classes = [...screen.getByTestId("card").classList];
    expect(classes).toEqual(
      expect.arrayContaining(["rounded-lg", "shadow-sm"]),
    );
    expect(classes).not.toContain("rounded-xl");
  });
});
