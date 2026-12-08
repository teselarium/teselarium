import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  StageDialogDescription,
  StageDialogFooter,
  StageDialogStatus,
  StageDialogTitle,
} from "./StageDialogParts.tsx";

describe("StageDialogParts", function describeParts(): void {
  it("names its dialog with a level 2 heading", function namesDialog(): void {
    render(
      <dialog open aria-labelledby="dialog-title">
        <StageDialogTitle id="dialog-title">Save mosaic</StageDialogTitle>
      </dialog>,
    );

    expect(
      screen.getByRole("heading", { level: 2, name: "Save mosaic" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("dialog", { name: "Save mosaic" }),
    ).toBeInTheDocument();
  });

  it("announces a status message as a status", function announcesStatus(): void {
    render(<StageDialogStatus>Reading the files…</StageDialogStatus>);

    expect(screen.getByRole("status")).toHaveTextContent("Reading the files…");
  });

  it("shows a description and the footer's buttons", function showsContent(): void {
    render(
      <>
        <StageDialogDescription>Asked by Map</StageDialogDescription>
        <StageDialogFooter>
          <button type="button">Cancel</button>
        </StageDialogFooter>
      </>,
    );

    expect(screen.getByText("Asked by Map").tagName).toBe("P");
    expect(screen.getByRole("button", { name: "Cancel" })).toBeInTheDocument();
  });
});
