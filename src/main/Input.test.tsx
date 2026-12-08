import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "./Input.tsx";

describe("Input", function describeInput(): void {
  it("is a card surface with the theme's radius and no shadow", function drawsField(): void {
    render(<Input aria-label="Address" />);

    const classes = [...screen.getByRole("textbox").classList];
    expect(classes).toEqual(
      expect.arrayContaining([
        "bg-card",
        "dark:bg-card",
        "rounded-lg",
        "shadow-none",
      ]),
    );
    for (const replaced of [
      "bg-transparent",
      "dark:bg-input/30",
      "rounded-md",
      "shadow-xs",
    ]) {
      expect(classes).not.toContain(replaced);
    }
  });
});
