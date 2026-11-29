import { globSync, readFileSync } from "node:fs";
import { dirname, join, matchesGlob } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/*
 * The disk guard of the default test runs (docs/code_conventions.md,
 * "Tests"): no test file or test helper outside the instance-content tests
 * reads instance content from disk. The request guards (`fetchAppFile`, and
 * e2e/instance_content_guard.ts) cannot see a read of `public/`, so this
 * test reads the test files for paths to it.
 */

const PROJECT_DIRECTORY = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

/** The test files and test helpers, relative to the project's folder. */
const TEST_FILE_GLOBS = [
  "src/**/*.test.{ts,tsx}",
  "src/test/**/*.{ts,tsx,js,mjs}",
  "build/**/*.test.ts",
  "e2e/**/*.{ts,js,mjs}",
];

/** The files that may read instance content from disk. */
const ALLOWED_FILE_GLOBS = [
  // The instance-content tests.
  "**/*.instance_content.test.{ts,tsx}",
  "e2e/sample_*.spec.ts",
  // Their helpers.
  "e2e/sample_mod.ts",
  "e2e/vanilla_catalog.ts",
  // The file helper of the unit tests, which serves `public/` and holds the request guard.
  "src/test/app_files.ts",
  // The guards' own tests, this one among them.
  "src/test/app_files.test.ts",
  "e2e/instance_content_guard.spec.ts",
  "src/test/instance_content_reads.test.ts",
];

/** A line that is only a comment, or a line of a block comment. */
const COMMENT_LINE_PATTERN = /^\s*(?:\/\/|\/\*|\*)/;

/** `public/samples` or `public/pages`, written as one path. */
const PUBLIC_PATH_PATTERN = /public[\\/]+(?:samples|pages)\b/;

/** A `join` or `resolve` call with `"samples"` or `"pages"` as a path segment, e.g. `join(PUBLIC, "samples")`. */
const PATH_SEGMENTS_PATTERN =
  /\b(?:join|resolve)\((?:[^()]|\([^()]*\))*?["'`](?:samples|pages)(?:[\\/][^"'`]*)?["'`]/;

/** The vanilla catalog's file, `src/main/instance_catalog.ts`. */
const VANILLA_CATALOG_PATTERN = /(?<![\w-])main[\\/]instance_catalog\.ts\b/;

const INSTANCE_CONTENT_PATTERNS = [
  PUBLIC_PATH_PATTERN,
  PATH_SEGMENTS_PATTERN,
  VANILLA_CATALOG_PATTERN,
];

/** `source` without its comment lines, which may name a path without reading it. */
function removeCommentLines(source: string): string {
  const codeLines: string[] = [];
  for (const line of source.split("\n")) {
    if (!COMMENT_LINE_PATTERN.test(line)) {
      codeLines.push(line);
    }
  }
  const code = codeLines.join("\n");
  return code;
}

/**
 * Whether `source` names a path to instance content on disk: `public/`
 * followed by `samples` or `pages`, as one path or as path segments, or the
 * vanilla catalog's file. A URL path such as `/samples/` is not a path on
 * disk.
 */
function namesInstanceContentPath(source: string): boolean {
  const code = removeCommentLines(source);
  for (const pattern of INSTANCE_CONTENT_PATTERNS) {
    if (pattern.test(code)) {
      return true;
    }
  }
  return false;
}

function isAllowedFile(file: string): boolean {
  for (const allowedGlob of ALLOWED_FILE_GLOBS) {
    if (matchesGlob(file, allowedGlob)) {
      return true;
    }
  }
  return false;
}

/** The test files and test helpers, relative to the project's folder, with `/` separators. */
function listTestFiles(): string[] {
  const files = new Set<string>();
  for (const testFileGlob of TEST_FILE_GLOBS) {
    for (const file of globSync(testFileGlob, { cwd: PROJECT_DIRECTORY })) {
      files.add(file.split("\\").join("/"));
    }
  }
  const sortedFiles = [...files].sort();
  return sortedFiles;
}

/** The test files outside the allowed ones that name a path to instance content on disk. */
function listFilesReadingInstanceContent(): string[] {
  const readingFiles: string[] = [];
  for (const file of listTestFiles()) {
    const source = readFileSync(join(PROJECT_DIRECTORY, file), "utf8");
    if (!isAllowedFile(file) && namesInstanceContentPath(source)) {
      readingFiles.push(file);
    }
  }
  return readingFiles;
}

/** What a test should say about `readingFiles`: the files, and the convention they break, or `""` when there is none. */
function describeInstanceContentReads(readingFiles: string[]): string {
  if (readingFiles.length === 0) {
    return "";
  }
  const report =
    `These test files read instance content from disk: ${readingFiles.join(", ")}. ` +
    "The default test runs never read instance content " +
    '(docs/code_conventions.md, "Tests"): serve the test\'s own files, ' +
    "or move the test to an instance-content test.";
  return report;
}

describe("namesInstanceContentPath", function describeNamesInstanceContentPath(): void {
  it("matches a path under public/samples", function matchesPublicPath(): void {
    expect(namesInstanceContentPath('read("public/samples/mods")')).toBe(true);
  });

  it("matches samples joined to public", function matchesJoinedSegment(): void {
    expect(namesInstanceContentPath('join(PUBLIC, "samples")')).toBe(true);
  });

  it("matches pages resolved under public", function matchesResolvedSegments(): void {
    expect(
      namesInstanceContentPath('path.resolve(dir, "../public", "pages")'),
    ).toBe(true);
  });

  it("matches the vanilla catalog's file", function matchesVanillaCatalog(): void {
    expect(namesInstanceContentPath('"../src/main/instance_catalog.ts"')).toBe(
      true,
    );
  });

  it("ignores the engine's catalog module", function ignoresEngineCatalog(): void {
    expect(
      namesInstanceContentPath('"lib/core/engine/instance_catalog.ts"'),
    ).toBe(false);
  });

  it("ignores the test catalog", function ignoresTestCatalog(): void {
    expect(
      namesInstanceContentPath(
        '"src/test/registries/test_instance_catalog.ts"',
      ),
    ).toBe(false);
  });

  it("ignores a URL path in a request", function ignoresUrlPath(): void {
    expect(namesInstanceContentPath('page.route("**/samples/**")')).toBe(false);
    expect(namesInstanceContentPath('fetch(new URL("/samples/", base))')).toBe(
      false,
    );
  });

  it("ignores a comment that names a path", function ignoresComment(): void {
    expect(
      namesInstanceContentPath(" * in place of `src/main/instance_catalog.ts`"),
    ).toBe(false);
  });
});

describe("Test files and instance content", function describeTestFiles(): void {
  it("lists the test files of each kind", function listsTestFiles(): void {
    const files = listTestFiles();

    expect(files).toContain("src/test/app_files.ts");
    expect(files).toContain("e2e/default_mods.spec.ts");
    expect(files).toContain("build/default_mod_build.test.ts");
  });

  it("No test file outside the instance-content tests reads instance content from disk", function readsNoInstanceContent(): void {
    const readingFiles = listFilesReadingInstanceContent();

    expect(describeInstanceContentReads(readingFiles)).toBe("");
  });
});
