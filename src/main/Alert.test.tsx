import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Alert, AlertDescription } from "./Alert.tsx";

describe("Alert", function describeAlert(): void {
  it("announces the default alert as a status, without interrupting", function rendersStatus(): void {
    render(
      <Alert>
        <AlertDescription>The mosaic is saved.</AlertDescription>
      </Alert>,
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "The mosaic is saved.",
    );
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("announces the destructive alert as an alert", function rendersAlert(): void {
    render(
      <Alert variant="destructive">
        <AlertDescription>The mod could not be loaded.</AlertDescription>
      </Alert>,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The mod could not be loaded.",
    );
  });
});
