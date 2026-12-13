import { describe, expect, it } from "vitest";
import {
  assignModFiles,
  buildLocalAddress,
  walkReferences,
} from "./reference_walk.ts";
import type { WalkedFile, WalkedKind } from "./reference_walk.ts";

function walked(
  path: string,
  kind: WalkedKind,
  references: string[] = [],
): WalkedFile {
  const file: WalkedFile = { path, kind, references };
  return file;
}

function listLocalAddresses(paths: readonly string[]): string[] {
  const addresses: string[] = [];
  for (const path of paths) {
    addresses.push(buildLocalAddress(path));
  }
  return addresses;
}

describe("walkReferences", function describeWalk(): void {
  it("A collection brings its tiles", function bringsTiles(): void {
    const walk = walkReferences([
      walked(
        "laureates/collection.yaml",
        "collection",
        listLocalAddresses(["laureates/tiles/a.md", "laureates/tiles/b.md"]),
      ),
      walked("laureates/tiles/b.md", "tile"),
      walked("laureates/tiles/a.md", "tile"),
    ]);

    expect(walk.collectionTiles.get("laureates/collection.yaml")).toEqual([
      "laureates/tiles/a.md",
      "laureates/tiles/b.md",
    ]);
    expect(walk.looseTiles).toEqual([]);
  });

  it("Shared tile", function plansSharedTileOnce(): void {
    const shared = buildLocalAddress("tiles/shared.md");
    const walk = walkReferences([
      walked("poets.yaml", "collection", [shared]),
      walked("laureates.yaml", "collection", [shared]),
      walked("tiles/shared.md", "tile"),
    ]);

    expect(walk.collectionTiles.get("poets.yaml")).toEqual(["tiles/shared.md"]);
    expect(walk.collectionTiles.get("laureates.yaml")).toEqual([
      "tiles/shared.md",
    ]);
    expect(walk.looseTiles).toEqual([]);
    expect(walk.rootGroups.get("laureates.yaml")).toBe("poets.yaml");
  });

  it("Folder of notes", function findsLooseTiles(): void {
    const walk = walkReferences([
      walked("a.md", "tile"),
      walked("laureates.yaml", "collection", [buildLocalAddress("b.md")]),
      walked("b.md", "tile"),
      walked("c.md", "tile"),
    ]);

    expect(walk.looseTiles).toEqual(["a.md", "c.md"]);
  });

  it("does not follow an absolute url", function skipsRemoteTiles(): void {
    const walk = walkReferences([
      walked("laureates.yaml", "collection", [
        "https://tiles.example.net/a.md",
      ]),
      walked("a.md", "tile"),
    ]);

    expect(walk.collectionTiles.get("laureates.yaml")).toEqual([]);
    expect(walk.looseTiles).toEqual(["a.md"]);
  });

  it("brings a mosaic's collection into its root", function groupsMosaicWithCollection(): void {
    const walk = walkReferences([
      walked("nobel_map.yaml", "mosaic", [buildLocalAddress("laureates.yml")]),
      walked("laureates.yml", "collection", [buildLocalAddress("a.md")]),
      walked("a.md", "tile"),
      walked("poets.yaml", "mosaic"),
    ]);

    expect(walk.rootGroups.get("nobel_map.yaml")).toBe("nobel_map.yaml");
    expect(walk.rootGroups.get("laureates.yml")).toBe("nobel_map.yaml");
    expect(walk.rootGroups.get("a.md")).toBe("nobel_map.yaml");
    expect(walk.rootGroups.get("poets.yaml")).toBe("poets.yaml");
  });

  it("follows only references to files of the expected kind", function followsKinds(): void {
    const walk = walkReferences([
      walked("laureates.yaml", "collection", [
        buildLocalAddress("nobel_map.yaml"),
      ]),
      walked("nobel_map.yaml", "mosaic"),
    ]);

    expect(walk.collectionTiles.get("laureates.yaml")).toEqual([]);
    expect(walk.rootGroups.get("nobel_map.yaml")).toBe("nobel_map.yaml");
  });
});

describe("assignModFiles", function describeModFiles(): void {
  it("Tile type file of a mod", function claimsModFolder(): void {
    const modFiles = assignModFiles(
      [
        "my_mod/mod_conf.yaml",
        "my_mod/item_type.md",
        "my_mod/README.md",
        "nobel_map.yaml",
        "my_mod_notes.md",
      ],
      ["my_mod/mod_conf.yaml"],
    );

    expect(modFiles.mods.get("my_mod/mod_conf.yaml")).toEqual([
      "my_mod/item_type.md",
      "my_mod/README.md",
    ]);
    expect([...modFiles.owned]).toEqual([
      "my_mod/mod_conf.yaml",
      "my_mod/item_type.md",
      "my_mod/README.md",
    ]);
  });

  it("gives a nested mod file to the outer mod", function claimsNestedMod(): void {
    const modFiles = assignModFiles(
      ["mods/a/mod_conf.yaml", "mods/a/b/mod_conf.yaml", "mods/a/b/main.js"],
      ["mods/a/b/mod_conf.yaml", "mods/a/mod_conf.yaml"],
    );

    expect([...modFiles.mods.keys()]).toEqual(["mods/a/mod_conf.yaml"]);
    expect(modFiles.mods.get("mods/a/mod_conf.yaml")).toEqual([
      "mods/a/b/mod_conf.yaml",
      "mods/a/b/main.js",
    ]);
  });
});
