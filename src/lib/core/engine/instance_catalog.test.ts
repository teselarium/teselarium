import { describe, expect, it } from "vitest";
import { resolveInstanceCatalog } from "./instance_catalog.ts";
import type { InstanceCatalog } from "./instance_catalog.ts";
import { resolveDefaultModSettings } from "./default_mod_settings.ts";
import type { ResolvedDefaultModSettings } from "./default_mod_settings.ts";

const APP_URL = "https://example.org/";

function buildDefaults(switchedOff: string[]): ResolvedDefaultModSettings {
  const defaults = resolveDefaultModSettings(
    { folder: "./default_mods/", switchedOff },
    APP_URL,
  );
  return defaults;
}

function buildInstanceCatalog(
  lists: Partial<InstanceCatalog>,
): InstanceCatalog {
  const catalog: InstanceCatalog = {
    mods: [],
    collections: [],
    mosaics: [],
    ...lists,
  };
  return catalog;
}

describe("resolveInstanceCatalog", function describeResolveInstanceCatalog(): void {
  it("Entries are resolved by kind", function resolvesByKind(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({
        mods: ["./mods/notes"],
        collections: ["./tiles/notes"],
        mosaics: ["./mosaics/notes.yaml"],
      }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.errors).toEqual([]);
    expect(resolution.catalog).toEqual({
      mods: ["https://example.org/mods/notes/mod_conf.yaml"],
      collections: ["https://example.org/tiles/notes/collection.yaml"],
      mosaics: ["https://example.org/mosaics/notes.yaml"],
    });
  });

  it("Default mod name", function resolvesDefaultModName(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({ mods: ["tile_viewer"] }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.catalog.mods).toEqual([
      "https://example.org/default_mods/tile_viewer/mod_conf.yaml",
    ]);
  });

  it("Two references to one mod", function reportsRepeat(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({
        mods: ["./mods/notes", "./mods/notes/mod_conf.yaml"],
      }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.errors).toEqual([
      'Instance catalog mods: "./mods/notes/mod_conf.yaml" repeats an earlier entry (https://example.org/mods/notes/mod_conf.yaml).',
    ]);
  });

  it("Empty entry", function reportsEmptyEntry(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({ collections: [""] }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.errors).toEqual([
      'Instance catalog collections: "" is empty: an entry must be a non-empty string.',
    ]);
  });

  it("reports an entry that cannot be resolved", function reportsUnresolved(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({ mosaics: ["https://[broken"] }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.errors).toHaveLength(1);
    expect(resolution.errors[0]).toMatch(
      /^Instance catalog mosaics: "https:\/\/\[broken" cannot be resolved: /,
    );
  });

  it("compares repeats within a list only", function keepsListsApart(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({
        mosaics: ["./mods/notes/mosaic.yaml"],
        collections: ["./mods/notes/mosaic.yaml"],
      }),
      APP_URL,
      buildDefaults([]),
    );

    expect(resolution.errors).toEqual([]);
  });

  it("Switched-off tile viewer", function leavesOutSwitchedOff(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({
        mods: ["tile_viewer", "./mods/notes"],
      }),
      APP_URL,
      buildDefaults(["tile_viewer"]),
    );

    expect(resolution.errors).toEqual([]);
    expect(resolution.catalog.mods).toEqual([
      "https://example.org/mods/notes/mod_conf.yaml",
    ]);
  });

  it("leaves out a switched-off mod whatever reference names it", function leavesOutByPath(): void {
    const resolution = resolveInstanceCatalog(
      buildInstanceCatalog({ mods: ["./default_mods/tile_viewer"] }),
      APP_URL,
      buildDefaults(["tile_viewer"]),
    );

    expect(resolution.catalog.mods).toEqual([]);
  });
});
