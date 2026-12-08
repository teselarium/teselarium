import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button } from "./Button.tsx";
import { buttonVariants } from "./button_variants.ts";

/** The class list of the button named `name`. */
function readButtonClasses(name: string): string[] {
  const classes = [...screen.getByRole("button", { name }).classList];
  return classes;
}

describe("Button", function describeButton(): void {
  it("uses the theme's radius in every variant", function setsRadius(): void {
    render(
      <>
        <Button>Save</Button>
        <Button variant="ghost" size="icon-xs">
          Close
        </Button>
      </>,
    );

    for (const name of ["Save", "Close"]) {
      const classes = readButtonClasses(name);
      expect(classes).toContain("rounded-lg");
      expect(classes).not.toContain("rounded-md");
    }
  });

  it("fills the outline button with the muted color in both color schemes", function fillsOutline(): void {
    render(<Button variant="outline">Cancel</Button>);

    const classes = readButtonClasses("Cancel");
    expect(classes).toEqual(
      expect.arrayContaining(["bg-muted", "dark:bg-muted", "shadow-xs"]),
    );
    expect(classes).not.toContain("bg-background");
    expect(classes).not.toContain("dark:bg-input/30");
  });

  it("gives the filled variants a border and the small shadow", function raisesFilled(): void {
    render(
      <>
        <Button>Run</Button>
        <Button variant="secondary">Later</Button>
      </>,
    );

    expect(readButtonClasses("Run")).toEqual(
      expect.arrayContaining(["border", "border-primary", "shadow-xs"]),
    );
    expect(readButtonClasses("Later")).toEqual(
      expect.arrayContaining(["border", "border-secondary", "shadow-xs"]),
    );
  });

  it("draws the destructive button in its role's foreground and full fill", function drawsDestructive(): void {
    render(<Button variant="destructive">Delete</Button>);

    const classes = readButtonClasses("Delete");
    expect(classes).toEqual(
      expect.arrayContaining([
        "text-destructive-foreground",
        "dark:bg-destructive",
      ]),
    );
    expect(classes).not.toContain("text-white");
    expect(classes).not.toContain("dark:bg-destructive/60");
  });

  it("draws the link button in the link color, underlined", function drawsLink(): void {
    render(<Button variant="link">Details</Button>);

    const classes = readButtonClasses("Details");
    expect(classes).toEqual(expect.arrayContaining(["text-link", "underline"]));
    expect(classes).not.toContain("text-primary");
  });

  it("lets a call site's classes win", function keepsCallSiteClasses(): void {
    render(<Button className="rounded-full">Round</Button>);

    const classes = readButtonClasses("Round");
    expect(classes).toContain("rounded-full");
    expect(classes).not.toContain("rounded-lg");
  });
});

describe("buttonVariants", function describeButtonVariants(): void {
  it("gives a link the same classes as the button", function matchesButton(): void {
    render(
      <Button variant="ghost" size="icon-sm">
        Open
      </Button>,
    );

    const linkClasses = buttonVariants({ variant: "ghost", size: "icon-sm" });
    expect(linkClasses.split(" ").toSorted()).toEqual(
      readButtonClasses("Open").toSorted(),
    );
  });
});
