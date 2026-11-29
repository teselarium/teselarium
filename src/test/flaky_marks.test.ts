import { globSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * A flaky test is skipped with its cause (docs/code_conventions.md, "Tests"):
 * the line before its `test.fixme`, `it.skip`, `test.skip`, `describe.skip`
 * or `describe.fixme` is `// Flaky: <cause>`. A conditional skip that gives
 * its reason in the call, such as `test.skip(browserName === "webkit",
 * "<reason>")`, is a platform limit, not a flake. This test reads the test
 * files for skips that are neither.
 */

const PROJECT_DIRECTORY = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

/** The test files, relative to the project's folder. */
const TEST_FILE_GLOBS = [
  "src/**/*.test.{ts,tsx}",
  "build/**/*.test.ts",
  "e2e/**/*.{ts,js,mjs}",
];

/** The files the globs match that hold no tests: the libraries the e2e tests serve. */
const SERVED_LIBRARIES_FOLDER = "e2e/npm_files/";

/** This file, whose cases write skips in their sources. */
const THIS_FILE = "src/test/flaky_marks.test.ts";

/** A call that skips a test or a group: `it.skip(`, `test.fixme(`, `test.describe.skip(`… */
const SKIP_CALL_PATTERN =
  /\b(?:test|it|describe)(?:\.describe)?\.(?:skip|fixme)\(/g;

/** The comment that marks a flaky test, with its cause. */
const FLAKY_COMMENT_PATTERN = /^\s*\/\/ Flaky: \S/;

/** The characters that open a string literal. */
const QUOTES = new Set(['"', "'", "`"]);

const OPENING_BRACKETS = new Set(["(", "[", "{"]);

const CLOSING_BRACKETS = new Set([")", "]", "}"]);

/** Where a string literal that starts at `start` ends: the index after its closing quote. */
function skipStringLiteral(source: string, start: number): number {
  const quote = source[start];
  let index = start + 1;
  while (index < source.length && source[index] !== quote) {
    index += source[index] === "\\" ? 2 : 1;
  }
  return index + 1;
}

/**
 * The top-level arguments of the call whose `(` is at `openIndex`, trimmed.
 * It follows brackets and string literals, enough for the calls of tests.
 */
function readCallArguments(source: string, openIndex: number): string[] {
  const callArguments: string[] = [];
  let depth = 0;
  let argumentStart = openIndex + 1;
  let index = openIndex + 1;
  while (index < source.length) {
    const character = source[index];
    if (QUOTES.has(character)) {
      index = skipStringLiteral(source, index);
      continue;
    }
    if (OPENING_BRACKETS.has(character)) {
      depth += 1;
    } else if (CLOSING_BRACKETS.has(character) && depth > 0) {
      depth -= 1;
    } else if (depth === 0 && (character === "," || character === ")")) {
      callArguments.push(source.slice(argumentStart, index).trim());
      argumentStart = index + 1;
      if (character === ")") {
        break;
      }
    }
    index += 1;
  }
  return callArguments;
}

function isStringLiteral(text: string): boolean {
  return text.length > 1 && QUOTES.has(text[0]) && text.at(-1) === text[0];
}

/** Whether the call skips on a condition and says why: a first argument that is not a title, then a non-empty reason. */
function hasReasonInCall(callArguments: readonly string[]): boolean {
  const condition = callArguments[0] ?? "";
  const reason = callArguments[1] ?? "";
  return (
    condition !== "" &&
    !isStringLiteral(condition) &&
    isStringLiteral(reason) &&
    reason.length > 2
  );
}

/** The 1-based number of the line that holds `index`. */
function readLineNumber(source: string, index: number): number {
  let lineNumber = 1;
  for (let position = 0; position < index; position += 1) {
    if (source[position] === "\n") {
      lineNumber += 1;
    }
  }
  return lineNumber;
}

/**
 * The lines, 1-based, of the skips in `source` that are not marked: no
 * `// Flaky: <cause>` on the line before, and no reason in the call.
 */
function findUnmarkedSkips(source: string): number[] {
  const lines = source.split("\n");
  const unmarked: number[] = [];
  for (const match of source.matchAll(SKIP_CALL_PATTERN)) {
    const openIndex = match.index + match[0].length - 1;
    const lineNumber = readLineNumber(source, match.index);
    const lineBefore = lines[lineNumber - 2] ?? "";
    const isMarked =
      FLAKY_COMMENT_PATTERN.test(lineBefore) ||
      hasReasonInCall(readCallArguments(source, openIndex));
    if (!isMarked) {
      unmarked.push(lineNumber);
    }
  }
  return unmarked;
}

/** The test files, relative to the project's folder, with `/` separators. */
function listTestFiles(): string[] {
  const files = new Set<string>();
  for (const testFileGlob of TEST_FILE_GLOBS) {
    for (const file of globSync(testFileGlob, { cwd: PROJECT_DIRECTORY })) {
      const slashedFile = file.split("\\").join("/");
      if (
        !slashedFile.startsWith(SERVED_LIBRARIES_FOLDER) &&
        slashedFile !== THIS_FILE
      ) {
        files.add(slashedFile);
      }
    }
  }
  const sortedFiles = [...files].sort();
  return sortedFiles;
}

/** Every unmarked skip of the test files, as `file:line`. */
function listUnmarkedSkips(): string[] {
  const unmarked: string[] = [];
  for (const file of listTestFiles()) {
    const source = readFileSync(join(PROJECT_DIRECTORY, file), "utf8");
    for (const lineNumber of findUnmarkedSkips(source)) {
      unmarked.push(`${file}:${lineNumber}`);
    }
  }
  return unmarked;
}

/** What a test should say about `unmarked`: the skips, and the convention they break, or `""` when there is none. */
function describeUnmarkedSkips(unmarked: readonly string[]): string {
  if (unmarked.length === 0) {
    return "";
  }
  const report =
    `These skips give no cause: ${unmarked.join(", ")}. ` +
    "A flaky test is skipped with `// Flaky: <cause>` on the line before " +
    'its skip (docs/code_conventions.md, "Tests"), and a skip for a ' +
    "platform limit gives its reason in the call.";
  return report;
}

describe("findUnmarkedSkips", function describeFindUnmarkedSkips(): void {
  it("allows a test.fixme and an it.skip with their cause on the line before", function allowsMarkedSkips(): void {
    const source = [
      "// Flaky: the export races the folder's write in WebKit",
      'test.fixme("Exported folder", async function exports(): Promise<void> {});',
      "// Flaky: the timer fires before the fetch resolves",
      'it.skip("loads once", function loadsOnce(): void {});',
    ].join("\n");

    expect(findUnmarkedSkips(source)).toEqual([]);
  });

  it("refuses the same skips without the comment", function refusesUnmarkedSkips(): void {
    const source = [
      'test.fixme("Exported folder", async function exports(): Promise<void> {});',
      "",
      'it.skip("loads once", function loadsOnce(): void {});',
    ].join("\n");

    expect(findUnmarkedSkips(source)).toEqual([1, 3]);
  });

  it("refuses a Flaky comment that gives no cause", function refusesEmptyCause(): void {
    const source = [
      "// Flaky:",
      'it.skip("loads once", function loadsOnce(): void {});',
    ].join("\n");

    expect(findUnmarkedSkips(source)).toEqual([2]);
  });

  it("allows a conditional skip with its reason, as a platform limit", function allowsPlatformLimit(): void {
    const source = [
      "test.skip(",
      '  browserName === "webkit",',
      '  "Playwright cannot fulfill a route with a 302 in WebKit",',
      ");",
    ].join("\n");

    expect(findUnmarkedSkips(source)).toEqual([]);
  });

  it("refuses a conditional skip without its reason", function refusesConditionOnly(): void {
    expect(findUnmarkedSkips('test.skip(browserName === "webkit");')).toEqual([
      1,
    ]);
  });

  it("refuses a skipped group without the comment", function refusesGroup(): void {
    const source =
      'test.describe.skip("Stored mosaics", function describeStored(): void {});';

    expect(findUnmarkedSkips(source)).toEqual([1]);
  });
});

describe("Skipped tests", function describeSkippedTests(): void {
  it("lists the test files of each kind", function listsTestFiles(): void {
    const files = listTestFiles();

    expect(files).toContain("src/main/stage/StageView.test.tsx");
    expect(files).toContain("e2e/mod_sandbox.spec.ts");
    expect(files).toContain("build/default_mod_build.test.ts");
  });

  it("Every skipped test gives its cause", function marksEverySkip(): void {
    expect(describeUnmarkedSkips(listUnmarkedSkips())).toBe("");
  });
});
