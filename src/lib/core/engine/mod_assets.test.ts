import { describe, expect, it } from "vitest";
import type { UserCatalogEntry } from "../../user_catalog/index.ts";
import { createMemoryBrowserDatabase } from "../storage/index.ts";
import { deliverModAssets } from "./mod_assets.ts";

const MOD_ADDRESS = "teselarium-browser:///r1/my_mod/mod_conf.yaml";
const MAIN_ADDRESS = "teselarium-browser:///r1/my_mod/main.js";
const ICON_ADDRESS = "teselarium-browser:///r1/my_mod/icon.svg";
const STYLE_ADDRESS = "teselarium-browser:///r1/my_mod/styles/card.css";
const GONE_ADDRESS = "teselarium-browser:///r1/my_mod/gone.png";

const MOD_ENTRY: UserCatalogEntry = {
  kind: "mod",
  address: MOD_ADDRESS,
  place: "browser",
  root: "r1",
  provenance: {
    folder: "mods",
    path: "my_mod/mod_conf.yaml",
    addedAt: "2026-11-20T10:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: "2026-11-20T10:00:00.000Z",
  files: [MAIN_ADDRESS, ICON_ADDRESS, STYLE_ADDRESS, GONE_ADDRESS],
};

async function buildStore(): Promise<
  ReturnType<typeof createMemoryBrowserDatabase<UserCatalogEntry>>
> {
  const database = createMemoryBrowserDatabase<UserCatalogEntry>();
  await database.apply({
    putFiles: [
      { address: MOD_ADDRESS, text: "mod: {}\n" },
      { address: MAIN_ADDRESS, text: "export function mount() {}\n" },
      {
        address: ICON_ADDRESS,
        bytes: new TextEncoder().encode("<svg></svg>").buffer,
        type: "image/svg+xml",
      },
      { address: STYLE_ADDRESS, text: "p { color: red; }" },
    ],
    putEntries: [MOD_ENTRY],
    deleteAddresses: [],
  });
  return database;
}

function readText(bytes: ArrayBuffer): string {
  return new TextDecoder().decode(bytes);
}

describe("deliverModAssets", function describeDeliverModAssets(): void {
  it("delivers a stored mod's assets, its code left out", async function deliversAssets(): Promise<void> {
    const database = await buildStore();

    const assets = await deliverModAssets(MOD_ADDRESS, [MOD_ENTRY], database);

    expect(assets.map(readSourceAndType)).toEqual([
      `${ICON_ADDRESS} image/svg+xml`,
      `${STYLE_ADDRESS} text/css`,
    ]);
    expect(readText(assets[0].bytes)).toBe("<svg></svg>");
    expect(readText(assets[1].bytes)).toBe("p { color: red; }");
  });

  it("delivers none for a mod from a site", async function deliversNoneRemote(): Promise<void> {
    const database = await buildStore();

    const assets = await deliverModAssets(
      "https://mods.example.net/clock/mod_conf.yaml",
      [MOD_ENTRY],
      database,
    );

    expect(assets).toEqual([]);
  });

  it("delivers none without stored files", async function deliversNoneWithoutStore(): Promise<void> {
    const assets = await deliverModAssets(MOD_ADDRESS, [MOD_ENTRY], undefined);

    expect(assets).toEqual([]);
  });
});

function readSourceAndType(asset: { source: string; type: string }): string {
  return `${asset.source} ${asset.type}`;
}
