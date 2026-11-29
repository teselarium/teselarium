import type { Metadata } from "../lib/files/index.ts";
import type { Tile } from "../lib/tile/index.ts";
import { fetchAppFile } from "./app_files.ts";

/** Texts served by `fetchTestFile`, keyed by URL. Each test file clears it after each test. */
export const testTexts = new Map<string, string>();

export function readRequestedUrl(input: RequestInfo | URL): string {
  if (input instanceof Request) {
    return input.url;
  }
  return String(input);
}

/** Serves the test texts, and falls back to the fixtures and the files under `public/` (see `fetchAppFile`). */
export async function fetchTestFile(
  input: RequestInfo | URL,
): Promise<Response> {
  const requestedUrl = readRequestedUrl(input);
  const testText = testTexts.get(requestedUrl);
  if (testText === undefined) {
    const publicResponse = await fetchAppFile(requestedUrl);
    return publicResponse;
  }
  const testResponse = new Response(testText, { status: 200 });
  return testResponse;
}

/** A file read before a test fakes its clock: its status and its bytes. Frozen. */
interface MemoryFile {
  status: number;
  body: ArrayBuffer;
}

/** The files `fetchMemoryFile` serves, by URL. */
export type MemoryFiles = ReadonlyMap<string, MemoryFile>;

/**
 * Reads each of `urls` with `fetchTestFile`, so a test can fake its clock
 * afterward and do no real I/O (docs/code_principles.md, "Tests"): its
 * `fetch` is then `fetchMemoryFile` on the result.
 */
export async function readMemoryFiles(
  urls: readonly string[],
): Promise<MemoryFiles> {
  const files = new Map<string, MemoryFile>();
  for (const url of urls) {
    const response = await fetchTestFile(url);
    files.set(url, {
      status: response.status,
      body: await response.arrayBuffer(),
    });
  }
  return files;
}

/**
 * Serves the test texts and the files `readMemoryFiles` read, without I/O,
 * and throws for any other URL.
 */
export async function fetchMemoryFile(
  files: MemoryFiles,
  input: RequestInfo | URL,
): Promise<Response> {
  const requestedUrl = readRequestedUrl(input);
  const testText = testTexts.get(requestedUrl);
  if (testText !== undefined) {
    const testResponse = new Response(testText, { status: 200 });
    return testResponse;
  }
  const file = files.get(requestedUrl);
  if (file === undefined) {
    throw new Error(
      `fetchMemoryFile: ${requestedUrl} was not read before the clock was faked. Add it to the URLs the test gives readMemoryFiles.`,
    );
  }
  const response = new Response(file.body.slice(0), { status: file.status });
  return response;
}

/** Builds the text of a tile type file from its frontmatter lines. */
export function buildTypeText(frontmatterLines: string[]): string {
  const typeText = `---\n${frontmatterLines.join("\n")}\n---\n\n# Test type\n`;
  return typeText;
}

/** The `simple_event` type of `docs/teselarium_spec.md`, without `additionalProperties`. */
export const SIMPLE_EVENT_TYPE_TEXT = buildTypeText([
  "schema:",
  "  definitions:",
  "    simple_event:",
  "      properties:",
  "        title:",
  "          type: string",
  "        date:",
  "          type: string",
  "  ref: simple_event",
]);

/** A tile as `loadTile` would return it, with an empty body and no types. */
export function buildTestTile(source: string, metadata: Metadata): Tile {
  const tile: Tile = { source, metadata, body: "", types: [] };
  return tile;
}

/** Metadata with every required field of the book fixture type, and no optional one. */
export function buildBookMetadata(): Metadata {
  const bookMetadata: Metadata = {
    title: "Fahrenheit 451",
    date: "1953-10-19",
    authors: ["Ray Bradbury"],
    country: "United States",
    genres: ["Dystopian", "Science fiction"],
  };
  return bookMetadata;
}

/** A book tile without one of its required fields. */
export function buildBookTileWithout(source: string, fieldName: string): Tile {
  const metadata = buildBookMetadata();
  delete metadata[fieldName];
  return buildTestTile(source, metadata);
}
