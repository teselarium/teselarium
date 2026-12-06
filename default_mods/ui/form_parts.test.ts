import { afterEach, describe, expect, it } from "vitest";
import { buildActionBar } from "./action_bar.ts";
import { buildBadge } from "./badges.ts";
import { buildField } from "./field.ts";
import { buildStackingTable, buildTableRow } from "./stacking_table.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";
import {
  buildVisuallyHidden,
  VISUALLY_HIDDEN_DECLARATIONS,
} from "./visually_hidden.ts";

function buildTextInput(name: string): HTMLInputElement {
  const input = document.createElement("input");
  input.name = name;
  return input;
}

afterEach(clearDocument);

describe("buildField", function describeBuildField(): void {
  it("is a label holding its name, then its control", function buildsField(): void {
    const field = buildField({
      name: ["Title"],
      control: buildTextInput("title"),
    });

    expect(field.outerHTML).toBe(
      '<label data-tes-part="field"><span>Title</span><input name="title"></label>',
    );
    expect(readPartStylesText()).toContain(
      '[data-tes-part="field"] { display: flex; flex-direction: column;',
    );
  });

  it("keeps a badge in its name", function keepsBadge(): void {
    const field = buildField({
      name: ["title", buildBadge("required", "outline")],
      control: buildTextInput("alias-title"),
    });

    expect(field.querySelector("span")?.textContent).toBe("titlerequired");
    expect(
      field.querySelector<HTMLElement>("span > span")?.dataset.tesVariant,
    ).toBe("outline");
  });

  it("can keep its name for assistive technology only", function hidesName(): void {
    const field = buildField({
      name: [buildVisuallyHidden("Host of site 1")],
      control: buildTextInput("host"),
    });

    expect(field.querySelector("span")?.innerHTML).toBe(
      '<span data-tes-part="visually-hidden">Host of site 1</span>',
    );
  });
});

describe("buildVisuallyHidden", function describeBuildVisuallyHidden(): void {
  it("hides its text from sight with the shared declarations", function hidesText(): void {
    const hidden = buildVisuallyHidden("Unread");

    expect(hidden.outerHTML).toBe(
      '<span data-tes-part="visually-hidden">Unread</span>',
    );
    expect(readPartStylesText()).toContain(
      `[data-tes-part="visually-hidden"] { ${VISUALLY_HIDDEN_DECLARATIONS} }`,
    );
  });

  it("is how the stacking table hides its header row", function sharesWithTable(): void {
    buildStackingTable(["Tile"], [buildTableRow(["one"])]);

    expect(readPartStylesText()).toContain(
      `> thead { ${VISUALLY_HIDDEN_DECLARATIONS} }`,
    );
  });
});

describe("buildActionBar", function describeBuildActionBar(): void {
  it("holds its content and sticks to the frame's bottom", function buildsBar(): void {
    const status = document.createElement("p");
    status.textContent = "2 of 2 tiles match";

    const bar = buildActionBar([status]);

    expect(bar.outerHTML).toBe(
      '<div data-tes-part="action-bar"><p>2 of 2 tiles match</p></div>',
    );
    const css = readPartStylesText() ?? "";
    expect(css).toContain("position: sticky; bottom: 0;");
    expect(css).toContain("border-top-color: var(--tes-border);");
    expect(css).toContain("background-color: var(--tes-background);");
  });
});
