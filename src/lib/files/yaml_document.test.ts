import { isMap } from "yaml";
import type { Document, YAMLMap } from "yaml";
import { describe, expect, it } from "vitest";
import { YamlParseError } from "./file_errors.ts";
import {
  createQuotedNode,
  insertKeyInOrder,
  readYamlDocument,
  removePath,
  setQuotedText,
  writeYamlDocument,
} from "./yaml_document.ts";

const TEST_SOURCE = "https://example.org/test.yaml";
const KEY_ORDER = ["title", "description", "items"];

/** Builds a YAML text from its lines, each ending with a line break. */
function buildText(lines: string[]): string {
  const text = `${lines.join("\n")}\n`;
  return text;
}

const COMMENTED_TEXT = buildText([
  "entry:",
  "  # The name people see.",
  "  title: 'Laureates'",
  "  items:",
  '    - "a" # first',
  "other: 3",
]);

function readTestDocument(content: string): Document {
  const document = readYamlDocument({ source: TEST_SOURCE, content });
  return document;
}

function readEntryMapping(document: Document): YAMLMap {
  const entry = document.get("entry", true);
  if (!isMap(entry)) {
    throw new Error('Expected the test document to have an "entry" mapping');
  }
  return entry;
}

function readParseError(content: string): YamlParseError {
  try {
    readTestDocument(content);
  } catch (error) {
    if (error instanceof YamlParseError) {
      return error;
    }
    throw error;
  }
  throw new Error("Expected the text to be refused, but it was read");
}

describe("readYamlDocument and writeYamlDocument", function describeReadWrite(): void {
  it("writes back an untouched document as it was written", function keepsText(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    expect(writeYamlDocument(document)).toBe(COMMENTED_TEXT);
  });

  it("refuses a text the loaders refuse, with its line", function refusesTab(): void {
    const error = readParseError("entry:\n  title: a\n\tdescription: b\n");

    expect(error.source).toBe(TEST_SOURCE);
    expect(error.message).toMatch(/\(3:1\)/);
  });

  it("refuses a top level that is not a mapping", function refusesList(): void {
    const error = readParseError("- a\n- b\n");

    expect(error.message).toMatch(/must be a mapping/);
  });
});

describe("setQuotedText", function describeSetQuotedText(): void {
  it("replaces a value and keeps its quoting and comments", function replacesValue(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    setQuotedText(document, ["entry", "title"], "Writers", KEY_ORDER);

    expect(writeYamlDocument(document)).toBe(
      COMMENTED_TEXT.replace("'Laureates'", "'Writers'"),
    );
  });

  it("adds a missing key, double-quoted, at its place in the key order", function insertsKey(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    setQuotedText(
      document,
      ["entry", "description"],
      "Prize winners",
      KEY_ORDER,
    );

    expect(writeYamlDocument(document)).toBe(
      COMMENTED_TEXT.replace(
        "  items:\n",
        '  description: "Prize winners"\n  items:\n',
      ),
    );
  });

  it("removes the key for null", function removesKey(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    setQuotedText(document, ["other"], null, KEY_ORDER);

    expect(writeYamlDocument(document)).not.toMatch(/other/);
  });

  it("refuses a path whose parent is not a mapping", function refusesParent(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    expect(function setUnderScalar(): void {
      setQuotedText(document, ["other", "title"], "x", KEY_ORDER);
    }).toThrow(/"other.title"/);
  });
});

describe("removePath", function describeRemovePath(): void {
  it("removes a nested key and keeps the rest", function removesNestedKey(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    removePath(document, ["entry", "items"]);

    expect(writeYamlDocument(document)).toBe(
      buildText([
        "entry:",
        "  # The name people see.",
        "  title: 'Laureates'",
        "other: 3",
      ]),
    );
  });

  it("changes nothing for a path that is not there", function ignoresMissingPath(): void {
    const document = readTestDocument(COMMENTED_TEXT);

    removePath(document, ["missing", "deeper", "key"]);

    expect(writeYamlDocument(document)).toBe(COMMENTED_TEXT);
  });
});

describe("insertKeyInOrder and createQuotedNode", function describeInsert(): void {
  it("puts a key the order does not list after the listed keys", function appendsUnlistedKey(): void {
    const document = readTestDocument("entry:\n  title: a\n");
    const entry = readEntryMapping(document);
    const node = createQuotedNode(document, ["x", "y"], true);

    insertKeyInOrder(document, entry, "tags", node, KEY_ORDER);
    insertKeyInOrder(
      document,
      entry,
      "description",
      createQuotedNode(document, "b", false),
      KEY_ORDER,
    );

    expect(writeYamlDocument(document)).toBe(
      buildText([
        "entry:",
        "  title: a",
        '  description: "b"',
        '  tags: ["x", "y"]',
      ]),
    );
  });
});
