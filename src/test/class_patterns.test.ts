import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * One component per meaning (docs/code_conventions.md, "UI components"): a
 * pattern of classes lives in one project component or shadcn part, never
 * copied into several files. This test reads the app's components for class
 * strings that several files repeat, and for arbitrary values that have a
 * built-in Tailwind utility.
 */

const PROJECT_DIRECTORY = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

/** The app's components, relative to the project's folder. Tests are left out. */
const COMPONENT_GLOB = "src/main/**/*.tsx";

const TEST_FILE_SUFFIX = ".test.tsx";

/**
 * The fewest utilities a pattern has. Shorter patterns, such as
 * `flex items-center gap-2` or `text-xs text-muted-foreground`, are the
 * vocabulary of layout and text, not meanings. So the site line's details in
 * `SitesChip` and the message's source in `MessageItem`, which look like other
 * muted text by coincidence, need no allowance.
 */
const MIN_PATTERN_SIZE = 4;

/** A pattern several files may repeat, because they look alike by coincidence. */
interface ClassPatternAllowance {
  /** The pattern's utilities, sorted and separated by one space. */
  pattern: string;
  reason: string;
}

/**
 * The patterns that several files may repeat, each with its reason. An
 * allowance that no longer matches a copy fails the test, so the list stays
 * true.
 */
const CLASS_PATTERN_ALLOWANCES: readonly ClassPatternAllowance[] = [
  {
    pattern: "flex flex-wrap gap-2 items-center",
    reason:
      "a row of controls that wraps on a phone: a review row's file and status in ReviewList, and a permission group's checkbox, toggle and Remove all in SiteDecisionList. They share a layout, not a meaning.",
  },
];

/** An arbitrary value and the built-in utility that replaces it. */
interface BuiltInUtility {
  arbitrary: string;
  utility: string;
}

const BUILT_IN_UTILITIES: readonly BuiltInUtility[] = [
  { arbitrary: "[overflow-wrap:anywhere]", utility: "wrap-anywhere" },
];

/** A component file and its source. */
interface ComponentSource {
  file: string;
  source: string;
}

/** A pattern that several files repeat. */
interface CopiedPattern {
  pattern: string;
  files: string[];
}

/** An arbitrary value a file uses, where a built-in utility exists. */
interface ArbitraryValueUse {
  file: string;
  arbitrary: string;
  utility: string;
}

const CLASS_NAME_ATTRIBUTE = "className=";

const QUOTES = new Set(['"', "'", "`"]);

/** The `${…}` parts of a template literal, which are code, not classes. */
const TEMPLATE_EXPRESSION_PATTERN = /\$\{[^}]*\}/g;

/** Where a string literal that starts at `start` ends: the index of its closing quote. */
function findStringEnd(source: string, start: number): number {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote) {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index;
}

function readStringLiteral(source: string, start: number): string {
  const text = source
    .slice(start + 1, findStringEnd(source, start))
    .replace(TEMPLATE_EXPRESSION_PATTERN, " ");
  return text;
}

/**
 * The string literals of the expression whose `{` is at `openIndex`, such as
 * the arguments of `cn("…", …)` or the branches of a condition.
 */
function readExpressionStrings(source: string, openIndex: number): string[] {
  const strings: string[] = [];
  let depth = 0;
  let index = openIndex;
  while (index < source.length) {
    const character = source[index];
    if (QUOTES.has(character)) {
      strings.push(readStringLiteral(source, index));
      index = findStringEnd(source, index) + 1;
      continue;
    }
    if (character === "{") {
      depth += 1;
    } else if (character === "}") {
      depth -= 1;
    }
    if (depth === 0) {
      break;
    }
    index += 1;
  }
  return strings;
}

/** The class strings of the `className` attributes of `source`. */
function readClassStrings(source: string): string[] {
  const classStrings: string[] = [];
  let index = source.indexOf(CLASS_NAME_ATTRIBUTE);
  while (index !== -1) {
    const valueStart = index + CLASS_NAME_ATTRIBUTE.length;
    if (QUOTES.has(source[valueStart])) {
      classStrings.push(readStringLiteral(source, valueStart));
    } else if (source[valueStart] === "{") {
      classStrings.push(...readExpressionStrings(source, valueStart));
    }
    index = source.indexOf(CLASS_NAME_ATTRIBUTE, valueStart);
  }
  return classStrings;
}

/** A class string's utilities, deduplicated and sorted so their order hides no copy, or `null` below the minimum size. */
function readPattern(classString: string): string | null {
  const utilities = [...new Set(classString.split(/\s+/))].filter(Boolean);
  if (utilities.length < MIN_PATTERN_SIZE) {
    return null;
  }
  const pattern = utilities.sort().join(" ");
  return pattern;
}

/** Each pattern of the components, with the files that use it. */
function collectPatterns(
  components: readonly ComponentSource[],
): Map<string, Set<string>> {
  const patterns = new Map<string, Set<string>>();
  for (const component of components) {
    for (const classString of readClassStrings(component.source)) {
      const pattern = readPattern(classString);
      if (pattern === null) {
        continue;
      }
      const files = patterns.get(pattern) ?? new Set<string>();
      files.add(component.file);
      patterns.set(pattern, files);
    }
  }
  return patterns;
}

function isAllowed(
  pattern: string,
  allowances: readonly ClassPatternAllowance[],
): boolean {
  for (const allowance of allowances) {
    if (allowance.pattern === pattern) {
      return true;
    }
  }
  return false;
}

/** The patterns that more than one file repeats and no allowance names. */
function findCopiedPatterns(
  components: readonly ComponentSource[],
  allowances: readonly ClassPatternAllowance[],
): CopiedPattern[] {
  const copies: CopiedPattern[] = [];
  for (const [pattern, files] of collectPatterns(components)) {
    if (files.size > 1 && !isAllowed(pattern, allowances)) {
      copies.push({ pattern, files: [...files].sort() });
    }
  }
  return copies;
}

/** The allowances whose pattern no file repeats any more. */
function findStaleAllowances(
  components: readonly ComponentSource[],
  allowances: readonly ClassPatternAllowance[],
): string[] {
  const patterns = collectPatterns(components);
  const stale: string[] = [];
  for (const allowance of allowances) {
    if ((patterns.get(allowance.pattern)?.size ?? 0) < 2) {
      stale.push(allowance.pattern);
    }
  }
  return stale;
}

/** The arbitrary values that have a built-in utility, wherever a component writes them. */
function findArbitraryValues(
  components: readonly ComponentSource[],
): ArbitraryValueUse[] {
  const uses: ArbitraryValueUse[] = [];
  for (const component of components) {
    for (const builtIn of BUILT_IN_UTILITIES) {
      if (component.source.includes(builtIn.arbitrary)) {
        uses.push({ file: component.file, ...builtIn });
      }
    }
  }
  return uses;
}

/** What a test should say about `copies`: each pattern with its files, and what to do, or `""` when there is none. */
function describeCopiedPatterns(copies: readonly CopiedPattern[]): string {
  if (copies.length === 0) {
    return "";
  }
  const lines: string[] = [];
  for (const copy of copies) {
    lines.push(`"${copy.pattern}" in ${copy.files.join(", ")}`);
  }
  const report =
    `These class patterns are copied between files: ${lines.join("; ")}. ` +
    "Extract the meaning they share into a project component or use a " +
    'shadcn part (docs/code_conventions.md, "UI components"), or, if they ' +
    "look alike by coincidence, add the pattern to CLASS_PATTERN_ALLOWANCES " +
    "in src/test/class_patterns.test.ts with its reason.";
  return report;
}

function describeArbitraryValues(uses: readonly ArbitraryValueUse[]): string {
  if (uses.length === 0) {
    return "";
  }
  const lines: string[] = [];
  for (const use of uses) {
    lines.push(`${use.file} uses ${use.arbitrary}, write ${use.utility}`);
  }
  const report =
    `These arbitrary values have a built-in Tailwind utility: ${lines.join("; ")} ` +
    '(docs/code_conventions.md, "UI components").';
  return report;
}

function describeStaleAllowances(stale: readonly string[]): string {
  if (stale.length === 0) {
    return "";
  }
  const report =
    `These allowances match no copy any more: ${stale.join(", ")}. ` +
    "Remove them from CLASS_PATTERN_ALLOWANCES.";
  return report;
}

/** The app's components, relative to the project's folder, with `/` separators. */
function readComponents(): ComponentSource[] {
  const components: ComponentSource[] = [];
  for (const file of globSync(COMPONENT_GLOB, { cwd: PROJECT_DIRECTORY })) {
    const slashedFile = file.split("\\").join("/");
    if (slashedFile.endsWith(TEST_FILE_SUFFIX)) {
      continue;
    }
    components.push({
      file: slashedFile,
      source: readFileSync(join(PROJECT_DIRECTORY, file), "utf8"),
    });
  }
  return components;
}

describe("findCopiedPatterns", function describeFindCopiedPatterns(): void {
  it("finds a four-utility class string copied into a second file, in any order", function findsCopy(): void {
    const components: ComponentSource[] = [
      {
        file: "src/main/A.tsx",
        source:
          '<p className="m-0 text-sm text-muted-foreground wrap-anywhere" />',
      },
      {
        file: "src/main/B.tsx",
        source:
          '<p className={cn("wrap-anywhere text-muted-foreground m-0 text-sm", className)} />',
      },
    ];

    const copies = findCopiedPatterns(components, []);

    expect(copies).toEqual([
      {
        pattern: "m-0 text-muted-foreground text-sm wrap-anywhere",
        files: ["src/main/A.tsx", "src/main/B.tsx"],
      },
    ]);
    expect(describeCopiedPatterns(copies)).toContain(
      '"m-0 text-muted-foreground text-sm wrap-anywhere" in src/main/A.tsx, src/main/B.tsx',
    );
  });

  it("leaves shorter patterns, one file's repeats and allowed patterns", function leavesOthers(): void {
    const components: ComponentSource[] = [
      {
        file: "src/main/A.tsx",
        source:
          '<p className="flex items-center gap-2" /><p className="block p-2 text-xs underline" /><p className="block p-2 text-xs underline" /><p className={`rounded border p-1 text-xs ${tone}`} />',
      },
      {
        file: "src/main/B.tsx",
        source:
          '<p className="flex items-center gap-2" /><p className={isOn ? "rounded border p-1 text-xs" : ""} />',
      },
    ];
    const allowances: ClassPatternAllowance[] = [
      { pattern: "border p-1 rounded text-xs", reason: "a coincidence" },
    ];

    expect(findCopiedPatterns(components, allowances)).toEqual([]);
    expect(findStaleAllowances(components, allowances)).toEqual([]);
  });

  it("finds an allowance that matches no copy any more", function findsStale(): void {
    const components: ComponentSource[] = [
      {
        file: "src/main/A.tsx",
        source: '<p className="rounded border p-1 text-xs" />',
      },
    ];
    const allowances: ClassPatternAllowance[] = [
      { pattern: "border p-1 rounded text-xs", reason: "a coincidence" },
    ];

    expect(findStaleAllowances(components, allowances)).toEqual([
      "border p-1 rounded text-xs",
    ]);
  });
});

describe("findArbitraryValues", function describeFindArbitraryValues(): void {
  it("finds [overflow-wrap:anywhere] and names its utility", function findsArbitrary(): void {
    const components: ComponentSource[] = [
      {
        file: "src/main/A.tsx",
        source: '<code className="[overflow-wrap:anywhere]" />',
      },
    ];

    const uses = findArbitraryValues(components);

    expect(uses).toEqual([
      {
        file: "src/main/A.tsx",
        arbitrary: "[overflow-wrap:anywhere]",
        utility: "wrap-anywhere",
      },
    ]);
    expect(describeArbitraryValues(uses)).toContain(
      "src/main/A.tsx uses [overflow-wrap:anywhere], write wrap-anywhere",
    );
  });
});

describe("The app's components", function describeComponents(): void {
  it("copy no class pattern between files", function copyNoPattern(): void {
    const copies = findCopiedPatterns(
      readComponents(),
      CLASS_PATTERN_ALLOWANCES,
    );

    expect(describeCopiedPatterns(copies)).toBe("");
  });

  it("allow only patterns that are still copied", function allowOnlyCopies(): void {
    const stale = findStaleAllowances(
      readComponents(),
      CLASS_PATTERN_ALLOWANCES,
    );

    expect(describeStaleAllowances(stale)).toBe("");
  });

  it("write built-in utilities instead of arbitrary values", function useBuiltIns(): void {
    const uses = findArbitraryValues(readComponents());

    expect(describeArbitraryValues(uses)).toBe("");
  });
});
