import { afterEach, describe, expect, it } from "vitest";
import type { ModGrants } from "../mod_api.d.ts";
import { buildConfigText } from "./config_text.ts";
import { buildDataList } from "./data_list.ts";
import { buildPermissionTable } from "./permission_table.ts";
import { buildStackingTable, buildTableRow } from "./stacking_table.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

/** The role each part of a table must carry explicitly. */
const TABLE_PART_ROLES: Record<string, string> = {
  TABLE: "table",
  THEAD: "rowgroup",
  TBODY: "rowgroup",
  TR: "row",
  TH: "columnheader",
  TD: "cell",
};

function listWrongTableRoles(table: Element): string[] {
  const wrong: string[] = [];
  const parts = [table, ...table.querySelectorAll("thead, tbody, tr, th, td")];
  for (const part of parts) {
    const role = part.getAttribute("role");
    if (role !== TABLE_PART_ROLES[part.tagName]) {
      wrong.push(`${part.tagName.toLowerCase()}: ${role}`);
    }
  }
  return wrong;
}

function listTexts(elements: Iterable<Element>): string[] {
  const texts: string[] = [];
  for (const element of elements) {
    texts.push(element.textContent ?? "");
  }
  return texts;
}

const TWO_PERMISSIONS: ModGrants = {
  granted: [
    { category: "show", host: "https://images.example.org", reason: "Images" },
  ],
  denied: [
    { category: "show", host: "https://video.example.org", reason: "Videos" },
  ],
};

afterEach(clearDocument);

describe("buildDataList", function describeBuildDataList(): void {
  it("lists each term before its value", function listsTerms(): void {
    const code = document.createElement("code");
    code.textContent = "^0.3.0";

    const list = buildDataList([
      { term: "Version", value: "1.0.0" },
      { term: "API range", value: code },
    ]);

    expect(list.outerHTML).toBe(
      '<dl data-tes-variant="data-list"><dt>Version</dt><dd>1.0.0</dd><dt>API range</dt><dd><code>^0.3.0</code></dd></dl>',
    );
    expect(readPartStylesText()).toContain('dl[data-tes-variant="data-list"]');
  });
});

describe("buildStackingTable", function describeBuildStackingTable(): void {
  it("has its hook, its columns and its rows, with explicit roles", function buildsTable(): void {
    const table = buildStackingTable(
      ["Tile", "Address"],
      [buildTableRow(["one", "./one.md"]), buildTableRow(["two", "./two.md"])],
    );

    expect(table.dataset.tesPart).toBe("stacking-table");
    expect(listTexts(table.querySelectorAll("th"))).toEqual([
      "Tile",
      "Address",
    ]);
    expect(listTexts(table.querySelectorAll("tbody tr"))).toEqual([
      "one./one.md",
      "two./two.md",
    ]);
    expect(listWrongTableRoles(table)).toEqual([]);
    expect(readPartStylesText()).toContain("@media (max-width: 29.99rem)");
  });
});

describe("buildPermissionTable", function describeBuildPermissionTable(): void {
  it("lists granted then denied permissions with status badges", function listsPermissions(): void {
    const table = buildPermissionTable(TWO_PERMISSIONS);

    expect(table.dataset.tesPart).toBe("stacking-table");
    expect(table.dataset.tesVariant).toBe("permissions");
    expect(listTexts(table.querySelectorAll("th"))).toEqual([
      "Category",
      "Host",
      "Reason",
      "Status",
    ]);
    const badges = table.querySelectorAll("tbody td:nth-child(4) > span");
    expect(listTexts(badges)).toEqual(["granted", "not granted"]);
    expect((badges[0] as HTMLElement).dataset.tesVariant).toBe("success");
    expect((badges[1] as HTMLElement).dataset.tesVariant).toBe("outline");
    expect(listWrongTableRoles(table)).toEqual([]);
  });

  it("is the empty state without permissions", function saysNoPermissions(): void {
    const table = buildPermissionTable({ granted: [], denied: [] });

    expect(table.outerHTML).toBe('<p data-tes-part="empty">No permissions</p>');
  });
});

describe("buildConfigText", function describeBuildConfigText(): void {
  it("writes nested config as indented lines", function writesLines(): void {
    const text = buildConfigText({
      columns: 8,
      theme: { name: "dark" },
      tags: ["a"],
    });

    expect(text.tagName).toBe("PRE");
    expect(text.textContent).toBe(
      'columns: 8\ntheme:\n  name: "dark"\ntags:\n  - "a"',
    );
  });

  it("is the empty state without config", function saysNoConfig(): void {
    expect(buildConfigText({}).outerHTML).toBe(
      '<p data-tes-part="empty">No config</p>',
    );
  });
});
