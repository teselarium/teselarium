import { describe, expect, it } from "vitest";
import { isImportableFileName, readFileKind } from "./file_kinds.ts";

const MOSAIC_TEXT = 'mosaic:\n  title: "Nobel map"\n';
const COLLECTION_TEXT = 'collection:\n  title: "Laureates"\n  tiles: []\n';
const MOD_TEXT = 'mod:\n  title: "My mod"\n';

describe("readFileKind", function describeReadFileKind(): void {
  it("Kinds in one folder", function readsEachKind(): void {
    expect(readFileKind("nobel_map.yaml", MOSAIC_TEXT)).toBe("mosaic");
    expect(readFileKind("laureates/collection.yaml", COLLECTION_TEXT)).toBe(
      "collection",
    );
    expect(readFileKind("notes.md", "# Notes\n")).toBe("tile");
  });

  it("Collection named as anything", function readsCollectionByContent(): void {
    expect(readFileKind("laureates.yml", COLLECTION_TEXT)).toBe("collection");
  });

  it("reads a mod file by its content", function readsModFile(): void {
    expect(readFileKind("my_mod/mod_conf.yaml", MOD_TEXT)).toBe("mod");
  });

  it("reads a tile by its extension, whatever its text", function readsTileByName(): void {
    expect(readFileKind("tiles/a.MD", MOSAIC_TEXT)).toBe("tile");
  });

  it("gives no kind to a YAML file without a kind mapping", function readsNoKind(): void {
    expect(readFileKind("settings.yaml", "theme: dark\n")).toBe("unknown");
    expect(readFileKind("list.yaml", "- a\n- b\n")).toBe("unknown");
    expect(readFileKind("mosaic.yaml", 'mosaic: "not a mapping"\n')).toBe(
      "unknown",
    );
  });

  it("gives no kind to a YAML file that does not parse", function readsBrokenYaml(): void {
    expect(readFileKind("broken.yaml", "mosaic: [\n")).toBe("unknown");
  });
});

describe("isImportableFileName", function describeImportableNames(): void {
  it("reads YAML and Markdown files only", function readsYamlAndMarkdown(): void {
    expect(isImportableFileName("a.yaml")).toBe(true);
    expect(isImportableFileName("a.YML")).toBe(true);
    expect(isImportableFileName("a.md")).toBe(true);
    expect(isImportableFileName("cover.png")).toBe(false);
    expect(isImportableFileName("notes.txt")).toBe(false);
  });
});
