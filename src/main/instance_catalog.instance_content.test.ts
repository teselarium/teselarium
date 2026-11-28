import { describe, expect, it } from "vitest";
import {
  resolveDefaultModSettings,
  resolveInstanceCatalog,
} from "../lib/core/engine/index.ts";
import { loadModFile } from "../lib/mod/index.ts";
import { APP_BASE_URL, fetchAppFile } from "../test/sample_files.ts";
import { DEFAULT_MODS } from "./default_mods.ts";
import { INSTANCE_CATALOG } from "./instance_catalog.ts";
import { NPM_HOST } from "./library_host.ts";

const DEFAULTS = resolveDefaultModSettings(DEFAULT_MODS, APP_BASE_URL);

/** The folder of the shipped samples, as the catalog resolves it. */
const SAMPLES_FOLDER = `${APP_BASE_URL}samples/`;

const RESOLUTION = resolveInstanceCatalog(
  INSTANCE_CATALOG,
  APP_BASE_URL,
  DEFAULTS,
);

function listAllSources(lists: Record<string, string[]>): string[] {
  const sources: string[] = [];
  for (const list of Object.values(lists)) {
    sources.push(...list);
  }
  return sources;
}

/** The folder of each mod file: what a mod's own collections live under. */
function listModFolders(modSources: string[]): string[] {
  const folders: string[] = [];
  for (const source of modSources) {
    const folder = new URL("./", source).href;
    folders.push(folder);
  }
  return folders;
}

/** The default mosaic of each catalog mod that declares one. */
async function listDefaultMosaics(modSources: string[]): Promise<string[]> {
  const defaultMosaics: string[] = [];
  for (const source of modSources) {
    const modFile = await loadModFile(source, {
      baseUrl: APP_BASE_URL,
      fetch: fetchAppFile,
      npmHost: NPM_HOST,
    });
    if (modFile.defaultMosaic !== null) {
      defaultMosaics.push(modFile.defaultMosaic);
    }
  }
  return defaultMosaics;
}

describe("INSTANCE_CATALOG", function describeInstanceCatalog(): void {
  it("resolves with no errors", function resolvesCleanly(): void {
    expect(RESOLUTION.errors).toEqual([]);
  });
});

describe("Vanilla instance catalog", function describeVanillaCatalog(): void {
  it("Vanilla lists", async function listsOnlySamples(): Promise<void> {
    const modFolders = listModFolders(RESOLUTION.catalog.mods);
    const defaultMosaics = await listDefaultMosaics(RESOLUTION.catalog.mods);

    for (const source of listAllSources({ ...RESOLUTION.catalog })) {
      expect(source.startsWith(SAMPLES_FOLDER)).toBe(true);
      expect(source).not.toContain("/fixtures/");
      expect(source.startsWith(DEFAULTS.folder)).toBe(false);
    }
    for (const collection of RESOLUTION.catalog.collections) {
      for (const modFolder of modFolders) {
        expect(collection.startsWith(modFolder)).toBe(false);
      }
    }
    for (const mosaic of RESOLUTION.catalog.mosaics) {
      expect(defaultMosaics).not.toContain(mosaic);
    }
  });

  it("No default mosaic listed", async function holdsNoDefaultMosaic(): Promise<void> {
    const defaultMosaics = await listDefaultMosaics(RESOLUTION.catalog.mods);

    for (const defaultMosaic of defaultMosaics) {
      expect(RESOLUTION.catalog.mosaics).not.toContain(defaultMosaic);
    }
  });
});

describe("Samples in the vanilla catalog", function describeSamplesInCatalog(): void {
  it("Vanilla lists the samples", function listsSamples(): void {
    expect(RESOLUTION.catalog).toEqual({
      mods: [
        "https://example.org/samples/mods/book_list/mod_conf.yaml",
        "https://example.org/samples/mods/flashcards/mod_conf.yaml",
        "https://example.org/samples/mods/country_map/mod_conf.yaml",
      ],
      collections: [
        "https://example.org/samples/tiles/literature_nobel_laureates/collection.yaml",
        "https://example.org/samples/tiles/literature_nobel_laureates_books/collection.yaml",
      ],
      mosaics: [
        "https://example.org/samples/mosaics/nobel_books_list.yaml",
        "https://example.org/samples/mosaics/nobel_laureates_map.yaml",
        "https://example.org/samples/mosaics/flashcards_literature_laureates.yaml",
      ],
    });
  });

  it("No sample default mosaic", function holdsNoSampleDefaultMosaic(): void {
    const sampleDefaultMosaics = [
      "https://example.org/samples/mods/book_list/mosaic.yaml",
      "https://example.org/samples/mods/flashcards/mosaic.yaml",
      "https://example.org/samples/mods/country_map/mosaic.yaml",
    ];

    for (const defaultMosaic of sampleDefaultMosaics) {
      expect(RESOLUTION.catalog.mosaics).not.toContain(defaultMosaic);
    }
  });
});
