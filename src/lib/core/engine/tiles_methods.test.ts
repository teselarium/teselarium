import { afterEach, describe, expect, it, vi } from "vitest";
import { TILE_LABEL_CASES } from "../../../../default_mods/ui/tile_label_cases.ts";
import type { TileLabelCase } from "../../../../default_mods/ui/tile_label_cases.ts";
import {
  buildMethodContext,
  buildOpenPermission,
  catchMethodError,
} from "../../../test/method_contexts.ts";
import { APP_BASE_URL } from "../../../test/app_files.ts";
import { fetchTestFile, testTexts } from "../../../test/test_files.ts";
import type { BrowserFileReader } from "../../files/index.ts";
import {
  BOOKS_COLLECTION_REFERENCE,
  BOOK_LIST_MOD_REFERENCE,
} from "../../../test/fixture_mods.ts";
import { launchTestMod } from "../../../test/test_launches.ts";
import type { Tile } from "../../tile/index.ts";
import { renderTileBody } from "../tile_bodies/index.ts";
import type { TileBodyRenderer } from "../tile_bodies/index.ts";
import { INVALID_PARAMS, PERMISSION_DENIED } from "./mod_messages.ts";
import type { ModMethodContext } from "./mod_methods.ts";
import { buildTileBodies } from "./mod_tile_bodies.ts";
import { readTileLabel } from "./tile_labels.ts";
import { TILES_METHODS } from "./tiles_methods.ts";
import type { TileInspection } from "./tiles_methods.ts";

vi.mock(
  "../tile_bodies/index.ts",
  async function spyOnRenderer(importOriginal): Promise<object> {
    const original =
      await importOriginal<typeof import("../tile_bodies/index.ts")>();
    const spiedModule = {
      ...original,
      renderTileBody: vi.fn<TileBodyRenderer>(original.renderTileBody),
    };
    return spiedModule;
  },
);

const TILE_SOURCE = "https://tiles.example.net/books/notes.md";

function buildNotesTile(body: string): Tile {
  const tile: Tile = {
    source: TILE_SOURCE,
    metadata: { title: "Notes" },
    body,
    types: [],
  };
  return tile;
}

function buildTilesContext(tiles: Tile[]): ModMethodContext {
  const context = buildMethodContext([]);
  context.tileBodies = buildTileBodies(tiles);
  return context;
}

function findTileSource(tiles: Tile[], ending: string): string {
  for (const tile of tiles) {
    if (tile.source.endsWith(ending)) {
      return tile.source;
    }
  }
  throw new Error(`No tile of the launch ends with ${ending}`);
}

function renderBody(
  context: ModMethodContext,
  params: object,
): Promise<unknown> {
  return TILES_METHODS["tiles.renderBody"](context, params as never);
}

describe("tiles.renderBody", function describeRenderBody(): void {
  it("Body of a tile", async function rendersSampleTile(): Promise<void> {
    const launch = await launchTestMod({
      mod: BOOK_LIST_MOD_REFERENCE,
      collection: BOOKS_COLLECTION_REFERENCE,
      params: {},
    });
    const context = buildMethodContext([]);
    context.tileBodies = launch.tileBodies;
    const source = findTileSource(launch.context.tiles, "/kallocain.md");

    const result = await renderBody(context, { source });

    expect(result).toEqual({ html: expect.stringMatching(/^<p>Kallocain is/) });
  });

  it("renders emphasis as <em>", async function rendersEmphasis(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("A *calm* state.")]);

    const result = await renderBody(context, { source: TILE_SOURCE });

    expect(result).toEqual({ html: "<p>A <em>calm</em> state.</p>" });
  });

  it("Not a tile of the mod", async function rejectsOtherTile(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Text.")]);

    const error = await catchMethodError(
      renderBody.bind(undefined, context, {
        source: "https://example.org/other.md",
      }),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toBe(
      "tiles.renderBody: the source https://example.org/other.md is not one of the mod's tiles",
    );
  });

  it("rejects a source that is not a string", async function rejectsNonStringSource(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Text.")]);

    for (const params of [{}, { source: 7 }, { source: null }]) {
      const error = await catchMethodError(
        renderBody.bind(undefined, context, params),
      );

      expect(error.code).toBe(INVALID_PARAMS);
      expect(error.message).toBe('tiles.renderBody: "source" must be a string');
    }
  });

  it("renders an empty body as an empty string", async function rendersEmptyBody(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("")]);

    const result = await renderBody(context, { source: TILE_SOURCE });

    expect(result).toEqual({ html: "" });
  });

  it("After reloading the tiles", async function rendersReloadedTile(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Old text.")]);
    await renderBody(context, { source: TILE_SOURCE });

    context.tileBodies = buildTileBodies([buildNotesTile("New text.")]);
    const result = await renderBody(context, { source: TILE_SOURCE });

    expect(result).toEqual({ html: "<p>New text.</p>" });
  });

  it("renders a body once for two requests at once", async function rendersOnce(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Inline $x^2$.")]);
    vi.mocked(renderTileBody).mockClear();

    const results = await Promise.all([
      renderBody(context, { source: TILE_SOURCE }),
      renderBody(context, { source: TILE_SOURCE }),
    ]);

    expect(renderTileBody).toHaveBeenCalledTimes(1);
    expect(results[1]).toEqual(results[0]);
  });

  it("Formula beside an image", async function rendersFormulaBesideImage(): Promise<void> {
    const context = buildTilesContext([
      buildNotesTile("![Cover](./cover.jpg) and $\\frac{a}{b}$"),
    ]);

    const result = (await renderBody(context, { source: TILE_SOURCE })) as {
      html: string;
    };

    expect(result.html).toContain(
      '<img src="https://tiles.example.net/books/cover.jpg" alt="Cover"',
    );
    expect(result.html).toContain("<mfrac><mi>a</mi><mi>b</mi></mfrac>");
    expect(context.tileBodies.mediaByTile.get(TILE_SOURCE)).toEqual([
      "https://tiles.example.net/books/cover.jpg",
    ]);
  });

  it("forgets a body that fails to render", async function forgetsFailedBody(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Text.")]);
    vi.mocked(renderTileBody).mockRejectedValueOnce(
      new Error("the math chunk could not be fetched"),
    );

    const failedRender = renderBody(context, { source: TILE_SOURCE });

    await expect(failedRender).rejects.toThrow(
      "the math chunk could not be fetched",
    );
    expect(context.tileBodies.renderedBodies.size).toBe(0);
    const result = await renderBody(context, { source: TILE_SOURCE });
    expect(result).toEqual({ html: "<p>Text.</p>" });
  });

  it("keeps a rendered body for later requests", async function keepsRenderedBody(): Promise<void> {
    const context = buildTilesContext([buildNotesTile("Text.")]);

    await renderBody(context, { source: TILE_SOURCE });

    expect([...context.tileBodies.renderedBodies.keys()]).toEqual([
      TILE_SOURCE,
    ]);
  });
});

const BOOKS_URL = "https://tiles.example.net/books/";
const KALLOCAIN_SOURCE = `${BOOKS_URL}kallocain.md`;
const FAHRENHEIT_SOURCE = `${BOOKS_URL}fahrenheit_451.md`;
const MISSING_SOURCE = `${BOOKS_URL}missing.md`;
const STORED_SOURCE = "teselarium-browser:///r1/books/we.md";

const KALLOCAIN_TEXT =
  '---\ntitle: "Kallocain"\nauthors: ["Karin Boye"]\ncover: "./covers/kallocain.jpg"\n---\nA dystopia.\n';
const FAHRENHEIT_TEXT = "---\nyear: 1953\n---\nBooks burn.\n";
const STORED_TEXT = '---\ntitle: "We"\n---\nThe One State.\n';

afterEach(function clearInspectTexts(): void {
  testTexts.clear();
});

function inspectTiles(
  context: ModMethodContext,
  params: object,
): Promise<TileInspection> {
  const inspection = TILES_METHODS["tiles.inspect"](context, params as never);
  return inspection as Promise<TileInspection>;
}

/** Answers the stored tile's text, and no stored file else. */
async function readStoredText(address: string): Promise<string | null> {
  const text = address === STORED_SOURCE ? STORED_TEXT : null;
  return text;
}

async function readNoStoredBlob(): Promise<null> {
  return null;
}

/** A context granted `open` for `hosts`, whose fetch serves the test texts and stored files the stored tile. */
function buildInspectContext(hosts: string[]): ModMethodContext {
  const permissions = [];
  for (const host of hosts) {
    permissions.push(buildOpenPermission(host));
  }
  const context = buildMethodContext(permissions);
  const browserFiles: BrowserFileReader = {
    readText: readStoredText,
    readBlob: readNoStoredBlob,
  };
  context.fetchOptions = {
    baseUrl: APP_BASE_URL,
    fetch: vi.fn<typeof fetch>(fetchTestFile),
    browserFiles,
  };
  testTexts.set(KALLOCAIN_SOURCE, KALLOCAIN_TEXT);
  testTexts.set(FAHRENHEIT_SOURCE, FAHRENHEIT_TEXT);
  return context;
}

function listTileLocations(count: number): string[] {
  const locations: string[] = [];
  for (let index = 1; index <= count; index += 1) {
    locations.push(`${BOOKS_URL}tile_${index}.md`);
  }
  return locations;
}

function buildLabeledTile(labelCase: TileLabelCase): {
  source: string;
  metadata: Record<string, string | number | null>;
} {
  const metadata: Record<string, string | number | null> = {};
  if (labelCase.title !== undefined) {
    metadata.title = labelCase.title;
  }
  const tile = { source: labelCase.source, metadata };
  return tile;
}

describe("tiles.inspect", function describeTilesInspect(): void {
  it("Two tiles", async function inspectsTwoTiles(): Promise<void> {
    const context = buildInspectContext(["https://tiles.example.net"]);

    const result = await inspectTiles(context, {
      tiles: [KALLOCAIN_SOURCE, FAHRENHEIT_SOURCE],
    });

    expect(result).toEqual({
      tiles: [
        {
          source: KALLOCAIN_SOURCE,
          label: "Kallocain",
          metadata: {
            title: "Kallocain",
            authors: ["Karin Boye"],
            cover: `${BOOKS_URL}covers/kallocain.jpg`,
          },
          body: "A dystopia.\n",
          error: null,
        },
        {
          source: FAHRENHEIT_SOURCE,
          label: "fahrenheit_451.md",
          metadata: { year: 1953 },
          body: "Books burn.\n",
          error: null,
        },
      ],
    });
  });

  it("resolves a location against the app's address", async function resolvesLocation(): Promise<void> {
    const context = buildInspectContext(["*"]);
    const relativeSource = `${APP_BASE_URL}notes/kallocain.md`;
    testTexts.set(relativeSource, KALLOCAIN_TEXT);

    const result = await inspectTiles(context, {
      tiles: ["./notes/kallocain.md"],
    });

    expect(result.tiles[0]?.source).toBe(relativeSource);
    expect(result.tiles[0]?.label).toBe("Kallocain");
  });

  it("Missing tile", async function reportsMissingTile(): Promise<void> {
    const context = buildInspectContext(["https://tiles.example.net"]);

    const result = await inspectTiles(context, {
      tiles: [MISSING_SOURCE, KALLOCAIN_SOURCE],
    });

    expect(result.tiles[0]).toEqual({
      source: MISSING_SOURCE,
      label: null,
      metadata: null,
      body: null,
      error: expect.stringMatching(/missing\.md.*404/),
    });
    expect(result.tiles[1]?.label).toBe("Kallocain");
  });

  it("Tile without a title", async function labelsWithFileName(): Promise<void> {
    const context = buildInspectContext(["*"]);
    const source = "https://example.org/books/caf%C3%A9.md";
    testTexts.set(source, "---\nyear: 1940\n---\n");

    const result = await inspectTiles(context, { tiles: [source] });

    expect(result.tiles[0]?.label).toBe("café.md");
  });

  it("reads a stored tile without a permission", async function readsStoredTile(): Promise<void> {
    const context = buildInspectContext([]);

    const result = await inspectTiles(context, { tiles: [STORED_SOURCE] });

    expect(result.tiles[0]).toEqual({
      source: STORED_SOURCE,
      label: "We",
      metadata: { title: "We" },
      body: "The One State.\n",
      error: null,
    });
  });

  it("Tile on a site not allowed", async function refusesWithoutGrant(): Promise<void> {
    const context = buildInspectContext([]);

    const error = await catchMethodError(
      inspectTiles.bind(undefined, context, {
        tiles: [STORED_SOURCE, KALLOCAIN_SOURCE],
      }),
    );

    expect(error.code).toBe(PERMISSION_DENIED);
    expect(error.message).toBe(
      "Inspecting tiles from https://tiles.example.net is not allowed. Add it to permissions.open in mod_conf.yaml.",
    );
    expect(context.fetchOptions.fetch).not.toHaveBeenCalled();
  });

  it("Too many tiles", async function rejectsTooManyTiles(): Promise<void> {
    const context = buildInspectContext(["*"]);

    const error = await catchMethodError(
      inspectTiles.bind(undefined, context, { tiles: listTileLocations(51) }),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toBe(
      'tiles.inspect: "tiles" holds at most 50 locations, and it holds 51',
    );
  });

  it("reads 50 tiles", async function readsFiftyTiles(): Promise<void> {
    const context = buildInspectContext(["*"]);

    const result = await inspectTiles(context, {
      tiles: listTileLocations(50),
    });

    expect(result.tiles).toHaveLength(50);
    expect(result.tiles[49]?.source).toBe(`${BOOKS_URL}tile_50.md`);
  });

  it("rejects tiles that are not a list of non-empty strings", async function rejectsBadParams(): Promise<void> {
    const context = buildInspectContext(["*"]);
    const listMessage =
      'tiles.inspect: "tiles" must be a list of 1 to 50 tile locations';

    for (const [params, message] of [
      [{}, listMessage],
      [{ tiles: KALLOCAIN_SOURCE }, listMessage],
      [{ tiles: [] }, listMessage],
      [
        { tiles: [KALLOCAIN_SOURCE, ""] },
        'tiles.inspect: "tiles" must hold non-empty strings, and item 2 is not one',
      ],
      [
        { tiles: [7] },
        'tiles.inspect: "tiles" must hold non-empty strings, and item 1 is not one',
      ],
    ] as const) {
      const error = await catchMethodError(
        inspectTiles.bind(undefined, context, params),
      );

      expect(error.code).toBe(INVALID_PARAMS);
      expect(error.message).toBe(message);
    }
  });
});

describe("labels of inspected tiles", function describeTileLabels(): void {
  for (const labelCase of TILE_LABEL_CASES) {
    it(`labels a tile with ${labelCase.name}`, function labelsCase(): void {
      expect(readTileLabel(buildLabeledTile(labelCase))).toBe(labelCase.label);
    });
  }
});
