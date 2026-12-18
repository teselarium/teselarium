import { ArrowDown, ArrowUp, createElement, Play, Upload } from "lucide";
import { afterEach, describe, expect, it } from "vitest";
import {
  buildActionButton,
  buildActionRow,
  buildIconButton,
  buildLinkButton,
} from "./actions.ts";
import { buildBadge } from "./badges.ts";
import { buildActionIcon, readActionWord } from "./icons.ts";
import { buildPageHeader } from "./page_header.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

/** The actions of design.md's map, each with a text that starts with it. */
const ICON_LABELS = [
  "Open",
  "Open mosaic",
  "View",
  "Edit",
  "Edit a copy",
  "Check mod",
  "Download",
  "Import…",
  "Add by URL…",
  "Remove",
];

function ignoreClick(): void {
  // The tests only read the buttons.
}

function recordClick(clicks: string[], event: MouseEvent): void {
  clicks.push(event.type);
}

function listChildTags(element: Element): string[] {
  const tags: string[] = [];
  for (const child of element.children) {
    tags.push(child.tagName.toLowerCase());
  }
  return tags;
}

afterEach(clearDocument);

describe("icons", function describeIcons(): void {
  it("reads the action from the first word, without an ellipsis", function readsActionWord(): void {
    expect(readActionWord("Import…")).toBe("Import");
    expect(readActionWord("Open default mosaic")).toBe("Open");
  });

  it("draws the map's icon, hidden from assistive technology", function drawsIcon(): void {
    const expectedIcon = createElement(Upload, { "aria-hidden": "true" });

    expect(buildActionIcon("Import…")?.outerHTML).toBe(expectedIcon.outerHTML);
  });

  it("gives an icon for every action of the map", function coversMap(): void {
    const missing: string[] = [];
    for (const label of ICON_LABELS) {
      if (buildActionIcon(label) === null) {
        missing.push(label);
      }
    }

    expect(missing).toEqual([]);
  });

  it("gives no icon to other actions", function skipsOtherActions(): void {
    expect(buildActionIcon("Export")).toBe(null);
    expect(buildActionIcon("Run without tiles")).toBe(null);
  });
});

describe("buildActionButton", function describeBuildActionButton(): void {
  it("puts the icon before the text, leaving the text the accessible name", function putsIconFirst(): void {
    const button = buildActionButton({
      label: "Open mosaic",
      handleClick: ignoreClick,
      variant: "primary",
    });

    expect(button.type).toBe("button");
    expect(button.dataset.tesVariant).toBe("primary");
    expect(button.firstChild).toBeInstanceOf(SVGElement);
    expect(button.firstElementChild?.outerHTML).toBe(
      createElement(Play, { "aria-hidden": "true" }).outerHTML,
    );
    expect(button.textContent).toBe("Open mosaic");
    expect(button.hasAttribute("aria-label")).toBe(false);
  });

  it("keeps a longer accessible name", function keepsAccessibleName(): void {
    const button = buildActionButton({
      label: "View",
      handleClick: ignoreClick,
      accessibleName: "View Book List",
    });

    expect(button.getAttribute("aria-label")).toBe("View Book List");
    expect(button.hasAttribute("data-tes-variant")).toBe(false);
  });

  it("calls its handler on click", function callsHandler(): void {
    const clicks: string[] = [];
    const button = buildActionButton({
      label: "Run",
      handleClick: recordClick.bind(undefined, clicks),
    });

    button.click();

    expect(button.querySelector("svg")).toBe(null);
    expect(clicks).toEqual(["click"]);
  });
});

describe("buildIconButton", function describeBuildIconButton(): void {
  it("shows only the action's icon, named by its accessible name", function buildsIconButton(): void {
    const button = buildIconButton({
      icon: "view",
      accessibleName: "View Kallocain",
      handleClick: ignoreClick,
    });

    expect(button.type).toBe("button");
    expect(button.dataset.tesSize).toBe("icon");
    expect(button.getAttribute("aria-label")).toBe("View Kallocain");
    expect(button.textContent).toBe("");
    expect(button.children).toHaveLength(1);
    expect(button.firstElementChild?.outerHTML).toBe(
      buildActionIcon("View")?.outerHTML,
    );
    expect(button.hasAttribute("data-tes-variant")).toBe(false);
  });

  it("keeps its variant", function keepsVariant(): void {
    const button = buildIconButton({
      icon: "edit",
      accessibleName: "Edit Kallocain",
      handleClick: ignoreClick,
      variant: "ghost",
    });

    expect(button.dataset.tesVariant).toBe("ghost");
  });

  it("calls its handler on click", function callsHandler(): void {
    const clicks: string[] = [];
    const button = buildIconButton({
      icon: "view",
      accessibleName: "View Kallocain",
      handleClick: recordClick.bind(undefined, clicks),
    });

    button.click();

    expect(clicks).toEqual(["click"]);
  });

  it("Move <label> up and Move <label> down", function buildsMoveButtons(): void {
    const up = buildIconButton({
      icon: "arrow-up",
      accessibleName: "Move Kallocain up",
      handleClick: ignoreClick,
      variant: "outline",
    });
    const down = buildIconButton({
      icon: "arrow-down",
      accessibleName: "Move Kallocain down",
      handleClick: ignoreClick,
      variant: "outline",
    });
    const expectedUp = createElement(ArrowUp, { "aria-hidden": "true" });
    const expectedDown = createElement(ArrowDown, { "aria-hidden": "true" });

    expect(up.outerHTML).toBe(
      `<button type="button" data-tes-size="icon" aria-label="Move Kallocain up" data-tes-variant="outline">${expectedUp.outerHTML}</button>`,
    );
    expect(down.outerHTML).toBe(
      `<button type="button" data-tes-size="icon" aria-label="Move Kallocain down" data-tes-variant="outline">${expectedDown.outerHTML}</button>`,
    );
  });
});

describe("buildLinkButton", function describeBuildLinkButton(): void {
  it("is a link button without an icon", function buildsLinkButton(): void {
    const button = buildLinkButton("Open Book List", ignoreClick);

    expect(button.outerHTML).toBe(
      '<button type="button" data-tes-variant="link">Open Book List</button>',
    );
  });
});

describe("buildActionRow", function describeBuildActionRow(): void {
  it("holds the buttons in order under its hook", function buildsRow(): void {
    const row = buildActionRow([
      buildActionButton({ label: "Open", handleClick: ignoreClick }),
      buildActionButton({ label: "View", handleClick: ignoreClick }),
    ]);

    expect(row.dataset.tesPart).toBe("actions");
    expect(row.textContent).toBe("OpenView");
    expect(readPartStylesText()).toContain('[data-tes-part="actions"]');
  });
});

describe("buildPageHeader", function describeBuildPageHeader(): void {
  it("holds the title as level 1 heading, badges, description, source and actions in order", function ordersHeader(): void {
    const header = buildPageHeader({
      title: "Book List",
      badges: [buildBadge("1.0.0", "secondary")],
      description: "A list of books.",
      source: "https://example.org/book_list/mod_conf.yaml",
      actions: [
        buildActionButton({ label: "Open", handleClick: ignoreClick }),
        buildActionButton({ label: "Check mod", handleClick: ignoreClick }),
      ],
    });

    expect(header.tagName).toBe("ARTICLE");
    expect(header.dataset.tesPart).toBe("page-header");
    expect(listChildTags(header)).toEqual(["header", "p", "dl", "div"]);
    expect(listChildTags(header.children[0])).toEqual(["h1", "span"]);
    expect(header.querySelector("h1")?.textContent).toBe("Book List");
    expect(header.querySelector("header > span")?.textContent).toBe("1.0.0");
    expect(header.children[1].textContent).toBe("A list of books.");
    expect(header.children[2].outerHTML).toBe(
      '<dl data-tes-variant="data-list"><dt>Source</dt><dd>https://example.org/book_list/mod_conf.yaml</dd></dl>',
    );
    expect(header.children[3].getAttribute("data-tes-part")).toBe("actions");
    expect(header.children[3].textContent).toBe("OpenCheck mod");
  });

  it("leaves out an empty description and the row without actions", function leavesOutEmptyParts(): void {
    const header = buildPageHeader({
      title: "Books",
      badges: [],
      description: "",
      source: "./books.yaml",
      actions: [],
    });

    expect(listChildTags(header)).toEqual(["header", "dl"]);
  });
});
