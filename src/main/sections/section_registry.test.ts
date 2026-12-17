import { BookOpen, House, Info, Puzzle, Settings } from "lucide-react";
import { describe, expect, it } from "vitest";
import { resolveDefaultModSettings } from "../../lib/core/engine/index.ts";
import { APP_BASE_URL } from "../../test/app_files.ts";
import {
  availableSections,
  buildStageRouting,
  validateRegistry,
} from "./section_registry.ts";
import type { SectionDefinition } from "./section_registry.ts";
import { VANILLA_SECTIONS } from "./vanilla_sections.ts";
import { COMING_SOON_SECTIONS } from "../../test/registries/coming_soon_sections.ts";

const EXPLORER_LINK = { mod: "mod_explorer", collection: null, params: {} };
const TILE_EXPLORER_LINK = {
  mod: "tile_explorer",
  collection: null,
  params: {},
};
const COLLECTION_EXPLORER_LINK = {
  mod: "collection_explorer",
  collection: null,
  params: {},
};
const MOSAIC_EXPLORER_LINK = {
  mod: "mosaic_explorer",
  collection: null,
  params: {},
};

function buildPageSection(
  id: string,
  overrides: Partial<SectionDefinition> = {},
): SectionDefinition {
  const section: SectionDefinition = {
    id,
    label: id,
    icon: { lucide: BookOpen },
    target: { page: true },
    group: "main",
    optional: false,
    comingSoon: false,
    ...overrides,
  };
  return section;
}

/** The smallest valid registry: Home, Settings and About pages. */
function buildBaseRegistry(): SectionDefinition[] {
  const registry = [
    buildPageSection("home", { icon: { lucide: House } }),
    buildPageSection("settings", {
      icon: { lucide: Settings },
      group: "footer",
    }),
    buildPageSection("about", { icon: { lucide: Info }, group: "footer" }),
  ];
  return registry;
}

function resolveDefaults(
  switchedOff: string[],
): ReturnType<typeof resolveDefaultModSettings> {
  return resolveDefaultModSettings(
    { folder: "./default_mods/", switchedOff },
    APP_BASE_URL,
  );
}

function listIds(sections: readonly SectionDefinition[]): string[] {
  const ids: string[] = [];
  for (const section of sections) {
    ids.push(section.id);
  }
  return ids;
}

describe("validateRegistry", function describeValidateRegistry(): void {
  it("accepts the vanilla registry", function acceptsVanilla(): void {
    expect(validateRegistry(VANILLA_SECTIONS)).toEqual([]);
  });

  it("Reserved id", function refusesRun(): void {
    const registry = [...buildBaseRegistry(), buildPageSection("run")];

    const errors = validateRegistry(registry);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"run"');
    expect(errors[0]).toContain("reserved");
  });

  it("Duplicate id", function refusesDuplicate(): void {
    const registry = [
      ...buildBaseRegistry(),
      buildPageSection("guides"),
      buildPageSection("guides"),
    ];

    const errors = validateRegistry(registry);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"guides"');
    expect(errors[0]).toContain("duplicate");
  });

  it("Invalid id", function refusesPattern(): void {
    const registry = [...buildBaseRegistry(), buildPageSection("My Guides")];

    const errors = validateRegistry(registry);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"My Guides"');
    expect(errors[0]).toContain("[a-z][a-z0-9_-]*");
  });

  it("needs a home section", function needsHome(): void {
    const registry = buildBaseRegistry().slice(1);

    const errors = validateRegistry(registry);

    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"home"');
  });

  it("refuses an optional Home, Settings or About section", function refusesOptionalFixed(): void {
    const registry = [
      buildPageSection("home", { optional: true }),
      buildPageSection("settings", { optional: true }),
      buildPageSection("about", { optional: true }),
    ];

    const errors = validateRegistry(registry);

    expect(errors).toHaveLength(3);
    expect(errors[0]).toContain('"home"');
    expect(errors[1]).toContain('"settings"');
    expect(errors[2]).toContain('"about"');
  });

  it("lists every error", function listsEveryError(): void {
    const registry = [buildPageSection("run"), buildPageSection("A")];

    expect(validateRegistry(registry)).toHaveLength(3);
  });
});

describe("availableSections", function describeAvailableSections(): void {
  it("keeps every vanilla section with no switched-off mod", function keepsAll(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults([]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toEqual([
      "home",
      "tiles",
      "collections",
      "mods",
      "mosaics",
      "guides",
      "settings",
      "about",
    ]);
  });

  it("Explorer switched off", function dropsSwitchedOff(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["mod_explorer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).not.toContain("mods");
    expect(sections).toHaveLength(VANILLA_SECTIONS.length - 1);
  });

  it("Collection explorer switched off", function dropsCollections(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["collection_explorer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toEqual([
      "home",
      "tiles",
      "mods",
      "mosaics",
      "guides",
      "settings",
      "about",
    ]);
  });

  it("Tile explorer switched off", function dropsTiles(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["tile_explorer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toEqual([
      "home",
      "collections",
      "mods",
      "mosaics",
      "guides",
      "settings",
      "about",
    ]);
  });

  it("Mosaic explorer switched off", function dropsMosaics(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["mosaic_explorer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toEqual([
      "home",
      "tiles",
      "collections",
      "mods",
      "guides",
      "settings",
      "about",
    ]);
  });

  it("keeps Mosaics when only the mosaic viewer is switched off", function keepsMosaics(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["mosaic_viewer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toContain("mosaics");
  });

  it("keeps Collections when only the collection viewer is switched off", function keepsCollections(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["collection_viewer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toContain("collections");
  });

  it("keeps Tiles when only the tile viewer is switched off", function keepsTiles(): void {
    const sections = availableSections(
      VANILLA_SECTIONS,
      resolveDefaults(["tile_viewer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toContain("tiles");
  });

  it("finds a switched-off mod whatever reference names it", function comparesSources(): void {
    const registry = [
      ...buildBaseRegistry(),
      buildPageSection("mods", {
        target: {
          mod: {
            mod: "./default_mods/mod_explorer/",
            collection: null,
            params: {},
          },
        },
      }),
    ];

    const sections = availableSections(
      registry,
      resolveDefaults(["mod_explorer"]),
      APP_BASE_URL,
    );

    expect(listIds(sections)).toEqual(["home", "settings", "about"]);
  });
});

describe("buildStageRouting", function describeBuildStageRouting(): void {
  it("Vanilla sections", function buildsVanillaRouting(): void {
    expect(buildStageRouting(VANILLA_SECTIONS)).toEqual({
      pageSections: ["home", "guides", "settings", "about"],
      home: { kind: "page", section: "home" },
      sectionLinks: [
        { section: "tiles", link: TILE_EXPLORER_LINK },
        { section: "collections", link: COLLECTION_EXPLORER_LINK },
        { section: "mods", link: EXPLORER_LINK },
        { section: "mosaics", link: MOSAIC_EXPLORER_LINK },
      ],
    });
  });

  it("leaves a coming-soon section out", function leavesOutComingSoon(): void {
    const routing = buildStageRouting(COMING_SOON_SECTIONS);

    expect(routing.pageSections).not.toContain("example_section");
    expect(routing.sectionLinks).toEqual(
      buildStageRouting(VANILLA_SECTIONS).sectionLinks,
    );
  });

  it("No coming-soon section in the vanilla registry", function hasNoComingSoon(): void {
    const comingSoonIds: string[] = [];
    for (const section of VANILLA_SECTIONS) {
      if (section.comingSoon) {
        comingSoonIds.push(section.id);
      }
    }

    expect(comingSoonIds).toEqual([]);
  });

  it("Home as a mod", function buildsHomeMod(): void {
    const registry = [
      buildPageSection("home", {
        icon: { lucide: Puzzle },
        target: { mod: EXPLORER_LINK },
      }),
      ...buildBaseRegistry().slice(1),
    ];

    expect(buildStageRouting(registry)).toEqual({
      pageSections: ["settings", "about"],
      home: { kind: "mod", section: "home", link: EXPLORER_LINK },
      sectionLinks: [{ section: "home", link: EXPLORER_LINK }],
    });
  });
});
