import { describe, expect, it } from "vitest";
import type { ModFile } from "../mod/index.ts";
import {
  assignModFolders,
  listModFiles,
  listModReferences,
} from "./mod_files.ts";
import { buildLocalAddress } from "./reference_walk.ts";

/** A mod file as the loader reads it at `my_mod/mod_conf.yaml`, with its references resolved. */
function buildModFile(overrides: Partial<ModFile> = {}): ModFile {
  const modFile: ModFile = {
    source: buildLocalAddress("my_mod/mod_conf.yaml"),
    title: "My mod",
    version: "1.0.0",
    api: null,
    description: "",
    entrypoint: buildLocalAddress("my_mod/main.js"),
    typeSource: null,
    defaultMosaic: null,
    testSource: null,
    config: {},
    permissions: [],
    theme: "default",
    libraries: [],
    ...overrides,
  };
  return modFile;
}

describe("assignModFolders", function describeModFolders(): void {
  it("Tile type file of a mod", function claimsModFolder(): void {
    const modFolders = assignModFolders(
      [
        "my_mod/mod_conf.yaml",
        "my_mod/item_type.md",
        "my_mod/README.md",
        "nobel_map.yaml",
        "my_mod_notes.md",
      ],
      ["my_mod/mod_conf.yaml"],
    );

    expect(modFolders.mods.get("my_mod/mod_conf.yaml")).toEqual([
      "my_mod/item_type.md",
      "my_mod/README.md",
    ]);
    expect([...modFolders.owned]).toEqual([
      "my_mod/mod_conf.yaml",
      "my_mod/item_type.md",
      "my_mod/README.md",
    ]);
  });

  it("gives a nested mod file to the outer mod", function claimsNestedMod(): void {
    const modFolders = assignModFolders(
      ["mods/a/mod_conf.yaml", "mods/a/b/mod_conf.yaml", "mods/a/b/main.js"],
      ["mods/a/b/mod_conf.yaml", "mods/a/mod_conf.yaml"],
    );

    expect([...modFolders.mods.keys()]).toEqual(["mods/a/mod_conf.yaml"]);
    expect(modFolders.mods.get("mods/a/mod_conf.yaml")).toEqual([
      "mods/a/b/mod_conf.yaml",
      "mods/a/b/main.js",
    ]);
  });

  it("leaves a default mosaic to be an entry of its own", function exemptsDefaultMosaic(): void {
    const modFolders = assignModFolders(
      ["my_mod/mod_conf.yaml", "my_mod/mosaic.yaml", "my_mod/main.js"],
      ["my_mod/mod_conf.yaml"],
      new Set(["my_mod/mosaic.yaml"]),
    );

    expect(modFolders.mods.get("my_mod/mod_conf.yaml")).toEqual([
      "my_mod/main.js",
    ]);
    expect(modFolders.owned.has("my_mod/mosaic.yaml")).toBe(false);
  });
});

describe("listModReferences", function describeModReferences(): void {
  it("lists every file a mod file refers to, in its order", function listsReferences(): void {
    const references = listModReferences(
      buildModFile({
        testSource: buildLocalAddress("my_mod/test.js"),
        typeSource: buildLocalAddress("my_mod/item_type.md"),
        defaultMosaic: buildLocalAddress("my_mod/mosaic.yaml"),
        libraries: [
          {
            name: "charts",
            package: null,
            version: null,
            files: [
              {
                path: "./lib/charts.js",
                kind: "script",
                source: buildLocalAddress("my_mod/lib/charts.js"),
              },
            ],
          },
          {
            name: "leaflet",
            package: "leaflet",
            version: "1.9.4",
            files: [
              {
                path: "dist/leaflet.js",
                kind: "script",
                source:
                  "https://cdn.example.net/npm/leaflet@1.9.4/dist/leaflet.js",
              },
            ],
          },
        ],
      }),
    );

    expect(references.map(readField)).toEqual([
      "entrypoint",
      "test_path",
      "type_path",
      "libraries",
      "default_mosaic",
    ]);
  });
});

function readField(reference: { field: string }): string {
  return reference.field;
}

describe("listModFiles", function describeListModFiles(): void {
  it("Folder with a mod", function bringsReferencedFilesAndAssets(): void {
    const picked = [
      "my_mod/mod_conf.yaml",
      "my_mod/main.js",
      "my_mod/test.js",
      "my_mod/icon.svg",
      "nobel_map.yaml",
    ];

    const list = listModFiles(
      buildModFile({ testSource: buildLocalAddress("my_mod/test.js") }),
      ["my_mod/main.js", "my_mod/test.js", "my_mod/icon.svg"],
      picked,
    );

    expect(list.brought).toEqual([
      "my_mod/main.js",
      "my_mod/test.js",
      "my_mod/icon.svg",
    ]);
    expect(list.unpicked).toEqual([]);
  });

  it("Code kept for its mod", function bringsFonts(): void {
    const list = listModFiles(
      buildModFile(),
      ["my_mod/main.js", "my_mod/fonts/title.woff2"],
      ["my_mod/mod_conf.yaml", "my_mod/main.js", "my_mod/fonts/title.woff2"],
    );

    expect(list.brought).toEqual([
      "my_mod/main.js",
      "my_mod/fonts/title.woff2",
    ]);
  });

  it("Tile type file of a mod", function leavesOtherFiles(): void {
    const list = listModFiles(
      buildModFile({ typeSource: buildLocalAddress("my_mod/item_type.md") }),
      ["my_mod/item_type.md", "my_mod/README.md", "my_mod/notes.txt"],
      ["my_mod/mod_conf.yaml", "my_mod/item_type.md", "my_mod/README.md"],
    );

    expect(list.brought).toEqual(["my_mod/item_type.md"]);
    expect(list.unpicked.map(readField)).toEqual(["entrypoint"]);
  });

  it("Missing entrypoint", function namesUnpickedReference(): void {
    const list = listModFiles(buildModFile(), [], ["my_mod/mod_conf.yaml"]);

    expect(list.unpicked).toEqual([
      { field: "entrypoint", address: buildLocalAddress("my_mod/main.js") },
    ]);
  });

  it("brings the default mosaic and names it apart", function namesDefaultMosaic(): void {
    const list = listModFiles(
      buildModFile({ defaultMosaic: buildLocalAddress("my_mod/mosaic.yaml") }),
      ["my_mod/main.js"],
      ["my_mod/mod_conf.yaml", "my_mod/main.js", "my_mod/mosaic.yaml"],
    );

    expect(list.defaultMosaic).toBe("my_mod/mosaic.yaml");
    expect(list.brought).toEqual(["my_mod/main.js", "my_mod/mosaic.yaml"]);
  });

  it("brings a relative file outside its folder", function bringsSharedFile(): void {
    const list = listModFiles(
      buildModFile({ entrypoint: buildLocalAddress("dist/main.js") }),
      [],
      ["my_mod/mod_conf.yaml", "dist/main.js"],
    );

    expect(list.brought).toEqual(["dist/main.js"]);
  });

  it("does not follow an absolute address", function skipsRemoteFiles(): void {
    const list = listModFiles(
      buildModFile({ entrypoint: "https://mods.example.net/clock/main.js" }),
      [],
      ["my_mod/mod_conf.yaml"],
    );

    expect(list.brought).toEqual([]);
    expect(list.unpicked).toEqual([]);
  });
});
