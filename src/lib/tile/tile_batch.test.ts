import { describe, expect, it, vi } from "vitest";
import { loadTileBatch, MAX_PARALLEL_TILE_LOADS } from "./tile_batch.ts";
import type { TileLoadResult } from "./tile_batch.ts";

const TILES_URL = "https://tiles.example.net/books/";

/** A fetch whose answers wait for `openGate`, counting the requests in progress. Mutable. */
interface GatedFetch {
  fetch: typeof fetch;
  gate: Promise<void>;
  openGate: () => void;
  started: string[];
  inProgress: number;
  maxInProgress: number;
}

function buildTileText(title: string): string {
  const text = `---\ntitle: "${title}"\n---\n${title} body.\n`;
  return text;
}

async function answerAfterGate(
  gated: GatedFetch,
  input: RequestInfo | URL,
): Promise<Response> {
  const url = String(input);
  gated.started.push(url);
  gated.inProgress += 1;
  gated.maxInProgress = Math.max(gated.maxInProgress, gated.inProgress);
  await gated.gate;
  gated.inProgress -= 1;
  if (url.endsWith("missing.md")) {
    const notFound = new Response("", { status: 404 });
    return notFound;
  }
  const response = new Response(buildTileText(url.slice(TILES_URL.length)));
  return response;
}

function holdGate(gated: GatedFetch, resolve: () => void): void {
  gated.openGate = resolve;
}

function leaveGateClosed(): void {}

function buildGatedFetch(): GatedFetch {
  const gated: GatedFetch = {
    fetch: fetch,
    gate: Promise.resolve(),
    openGate: leaveGateClosed,
    started: [],
    inProgress: 0,
    maxInProgress: 0,
  };
  gated.gate = new Promise<void>(holdGate.bind(undefined, gated));
  gated.fetch = vi.fn<typeof fetch>(answerAfterGate.bind(undefined, gated));
  return gated;
}

function listTileHrefs(count: number): string[] {
  const hrefs: string[] = [];
  for (let index = 1; index <= count; index += 1) {
    hrefs.push(`${TILES_URL}tile_${index}.md`);
  }
  return hrefs;
}

function readResultTitle(result: TileLoadResult): unknown {
  if (result.kind === "failed") {
    return result.message;
  }
  return result.tile.metadata.title;
}

describe("loadTileBatch", function describeLoadTileBatch(): void {
  it("loads at most 6 tiles at a time, in order", async function limitsLoads(): Promise<void> {
    const gated = buildGatedFetch();
    const hrefs = listTileHrefs(10);

    const loading = loadTileBatch(hrefs, { fetch: gated.fetch });
    await vi.waitFor(function waitForFirstLoads(): void {
      expect(gated.started).toHaveLength(MAX_PARALLEL_TILE_LOADS);
    });
    gated.openGate();
    const results = await loading;

    expect(gated.maxInProgress).toBe(6);
    expect(gated.started).toEqual(hrefs);
    const titles: unknown[] = [];
    for (const result of results) {
      titles.push(readResultTitle(result));
    }
    expect(titles).toEqual([
      "tile_1.md",
      "tile_2.md",
      "tile_3.md",
      "tile_4.md",
      "tile_5.md",
      "tile_6.md",
      "tile_7.md",
      "tile_8.md",
      "tile_9.md",
      "tile_10.md",
    ]);
  });

  it("answers a tile that cannot be read as failed, and reads the others", async function reportsFailure(): Promise<void> {
    const gated = buildGatedFetch();
    gated.openGate();
    const missing = `${TILES_URL}missing.md`;

    const results = await loadTileBatch([missing, `${TILES_URL}a.md`], {
      fetch: gated.fetch,
    });

    expect(results[0]).toEqual({
      kind: "failed",
      source: missing,
      message: expect.stringContaining("404"),
    });
    expect(results[1].kind).toBe("tile");
  });

  it("answers an empty batch with no request", async function loadsNothing(): Promise<void> {
    const gated = buildGatedFetch();

    const results = await loadTileBatch([], { fetch: gated.fetch });

    expect(results).toEqual([]);
    expect(gated.fetch).not.toHaveBeenCalled();
  });
});
