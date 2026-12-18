import { afterEach, describe, expect, it } from "vitest";
import * as actionBar from "./action_bar.ts";
import * as actions from "./actions.ts";
import * as alerts from "./alerts.ts";
import * as cardGrid from "./card_grid.ts";
import * as cardSection from "./card_section.ts";
import * as dataList from "./data_list.ts";
import * as editTabs from "./edit_tabs.ts";
import * as emptyState from "./empty_state.ts";
import * as field from "./field.ts";
import * as keptDraft from "./kept_draft.ts";
import * as pageHeader from "./page_header.ts";
import { addPartStyle, writeLayeredCss } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";
import * as permissionTable from "./permission_table.ts";
import * as saveBar from "./save_bar.ts";
import * as sourceTab from "./source_tab.ts";
import * as stackingTable from "./stacking_table.ts";
import * as tileFinder from "./tile_finder.ts";
import * as tileTable from "./tile_table.ts";
import * as visuallyHidden from "./visually_hidden.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

/** Every module of the shared interface that exports part styles. */
const PART_MODULES: Record<string, unknown>[] = [
  actionBar,
  actions,
  alerts,
  cardGrid,
  cardSection,
  dataList,
  editTabs,
  emptyState,
  field,
  keptDraft,
  pageHeader,
  permissionTable,
  saveBar,
  sourceTab,
  stackingTable,
  tileFinder,
  tileTable,
  visuallyHidden,
];

/**
 * The look properties: colors, including border colors, backgrounds, radii,
 * fonts and shadows. A border's width and style are not. A border shorthand
 * counts, since it would hide a literal color: a part writes its borders as
 * longhands.
 */
const LOOK_PROPERTY_PATTERN =
  /^(background|font)|^border(-(top|right|bottom|left))?$|color$|radius$|shadow$/;

/** A theme token reference, the only value a look property may have. */
const TOKEN_VALUE_PATTERN = /^var\(--tes-[a-z0-9-]+\)$/;

/** A declaration in a part's CSS: `property: value`, ending at `;` or `}`. */
const DECLARATION_PATTERN = /([a-z-]+)\s*:\s*([^;{}]+?)\s*(?:;|})/g;

const FIRST_STYLE: PartStyle = { part: "first", css: "p { margin: 0; }" };
const SECOND_STYLE: PartStyle = { part: "second", css: "ul { padding: 0; }" };

function isPartStyle(value: unknown): value is PartStyle {
  const isStyle =
    typeof value === "object" &&
    value !== null &&
    "part" in value &&
    "css" in value;
  return isStyle;
}

function listPartStyles(): PartStyle[] {
  const partStyles: PartStyle[] = [];
  for (const partModule of PART_MODULES) {
    for (const value of Object.values(partModule)) {
      if (isPartStyle(value)) {
        partStyles.push(value);
      }
    }
  }
  return partStyles;
}

interface LookDeclaration {
  part: string;
  property: string;
  value: string;
}

function listLookDeclarations(partStyles: PartStyle[]): LookDeclaration[] {
  const declarations: LookDeclaration[] = [];
  for (const partStyle of partStyles) {
    for (const match of partStyle.css.matchAll(DECLARATION_PATTERN)) {
      if (LOOK_PROPERTY_PATTERN.test(match[1])) {
        declarations.push({
          part: partStyle.part,
          property: match[1],
          value: match[2],
        });
      }
    }
  }
  return declarations;
}

function isLiteralLook(declaration: LookDeclaration): boolean {
  return !TOKEN_VALUE_PATTERN.test(declaration.value);
}

afterEach(clearDocument);

describe("addPartStyle", function describeAddPartStyle(): void {
  it("adds a part's CSS once, in the theme's layer", function addsOnce(): void {
    addPartStyle(FIRST_STYLE);
    addPartStyle(FIRST_STYLE);

    expect(readPartStylesText()).toBe(
      "@layer teselarium {\np { margin: 0; }\n}",
    );
  });

  it("adds each part to the same style element", function addsToOneElement(): void {
    addPartStyle(FIRST_STYLE);
    addPartStyle(SECOND_STYLE);

    expect(readPartStylesText()).toBe(
      writeLayeredCss([FIRST_STYLE, SECOND_STYLE]),
    );
  });

  it("starts again in a document whose style element was removed", function restartsInNewDocument(): void {
    addPartStyle(FIRST_STYLE);
    clearDocument();

    addPartStyle(SECOND_STYLE);

    expect(readPartStylesText()).toBe(writeLayeredCss([SECOND_STYLE]));
  });
});

describe("the parts' CSS", function describePartsCss(): void {
  it("names each part once", function namesPartsOnce(): void {
    const parts: string[] = [];
    for (const partStyle of listPartStyles()) {
      parts.push(partStyle.part);
    }

    expect(new Set(parts).size).toBe(parts.length);
  });

  it("takes every color, background, border color, font, radius and shadow from a token", function takesLookFromTokens(): void {
    const declarations = listLookDeclarations(listPartStyles());

    expect(declarations.length).toBeGreaterThan(0);
    expect(declarations.filter(isLiteralLook)).toEqual([]);
  });

  it("counts a border's color and shorthand, not its width and style", function countsBorderColors(): void {
    const borders: PartStyle = {
      part: "borders",
      css: "a { border-top-width: 1px; border-top-style: solid; border-top-color: red; border: 1px solid red; }",
    };

    const literals = listLookDeclarations([borders]).filter(isLiteralLook);

    expect(literals).toEqual([
      { part: "borders", property: "border-top-color", value: "red" },
      { part: "borders", property: "border", value: "1px solid red" },
    ]);
  });
});
