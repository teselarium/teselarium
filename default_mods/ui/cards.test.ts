import { afterEach, describe, expect, it } from "vitest";
import { buildActionButton } from "./actions.ts";
import { buildBadge } from "./badges.ts";
import { buildCardGrid, buildGridCard, buildGridCell } from "./card_grid.ts";
import {
  buildCardSection,
  readCardHeadingId,
  replaceCardContent,
} from "./card_section.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

function ignoreClick(): void {
  // The tests only read the cards.
}

function buildParagraph(text: string): HTMLElement {
  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  return paragraph;
}

function replaceInParagraph(): void {
  replaceCardContent(buildParagraph("text"), []);
}

afterEach(clearDocument);

describe("buildCardGrid", function describeBuildCardGrid(): void {
  it("is a list under its hook, with a cell per card", function buildsGrid(): void {
    const card = buildGridCard({
      title: "Book List",
      badges: [],
      content: [],
      actions: [buildActionButton({ label: "View", handleClick: ignoreClick })],
    });

    const grid = buildCardGrid([buildGridCell(card)]);

    expect(grid.tagName).toBe("UL");
    expect(grid.dataset.tesPart).toBe("card-grid");
    expect(grid.querySelector(":scope > li > article")).toBe(card);
    expect(readPartStylesText()).toContain("margin-top: auto");
  });
});

describe("buildGridCard", function describeBuildGridCard(): void {
  it("shows the title, badges and content, with the action row last", function ordersCard(): void {
    const card = buildGridCard({
      title: "Viewed items",
      badges: [buildBadge("Remote", "outline")],
      content: [buildParagraph("Three items."), buildParagraph("3 tiles")],
      actions: [
        buildActionButton({ label: "Open", handleClick: ignoreClick }),
        buildActionButton({ label: "View", handleClick: ignoreClick }),
      ],
    });

    expect(card.tagName).toBe("ARTICLE");
    expect(card.querySelector(":scope > header > h2")?.textContent).toBe(
      "Viewed items",
    );
    expect(card.querySelector(":scope > header > span")?.textContent).toBe(
      "Remote",
    );
    expect(card.children[1].textContent).toBe("Three items.");
    expect(card.children[2].textContent).toBe("3 tiles");
    expect(card.lastElementChild?.getAttribute("data-tes-part")).toBe(
      "actions",
    );
    expect(card.lastElementChild?.textContent).toBe("OpenView");
  });
});

describe("buildCardSection", function describeBuildCardSection(): void {
  it("is a section named by the heading of its card", function buildsSection(): void {
    const section = buildCardSection("Where it comes from", [
      buildParagraph("Imported."),
    ]);

    const heading = section.querySelector(":scope > article > h2");
    expect(heading?.textContent).toBe("Where it comes from");
    expect(heading?.id).toBe("where-it-comes-from-heading");
    expect(section.getAttribute("aria-labelledby")).toBe(heading?.id);
    expect(section.querySelector(":scope > article > p")?.textContent).toBe(
      "Imported.",
    );
  });

  it("replaces its content under its heading", function replacesContent(): void {
    const section = buildCardSection("Mod", [buildParagraph("Loading…")]);

    replaceCardContent(section, [buildParagraph("Book List")]);

    expect(section.querySelector("article")?.textContent).toBe("ModBook List");
  });

  it("refuses an element that is not a card section", function refusesOtherElement(): void {
    expect(replaceInParagraph).toThrow("is not a card section");
  });

  it("makes heading ids from titles", function makesIds(): void {
    expect(readCardHeadingId("API range")).toBe("api-range-heading");
  });
});
