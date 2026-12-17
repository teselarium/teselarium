import type { CaseContext, ModYamlMapping } from "../../mod_api.d.ts";
import { readTileLabel } from "../../ui/tile_label.ts";
import { TILE_LABEL_CASES } from "../../ui/tile_label_cases.ts";
import {
  isImageAddress,
  isTileAddress,
  isWebAddress,
} from "../src/metadata_addresses.ts";

// The pure modules, called directly: a tile in, its heading out, and an
// address in, what it is out.

/** Heads each tile of the shared label cases, which the engine's `tiles.inspect` answers too. */
export function headsWithTheSharedLabels(context: CaseContext): void {
  const headings: string[] = [];
  const labels: string[] = [];
  for (const labelCase of TILE_LABEL_CASES) {
    const metadata: ModYamlMapping = {};
    if (labelCase.title !== undefined) {
      metadata.title = labelCase.title;
    }
    headings.push(readTileLabel({ source: labelCase.source, metadata }));
    labels.push(labelCase.label);
  }

  context.expect(headings).toEqual(labels);
}

export function tellsWebAddresses(context: CaseContext): void {
  context
    .expect(isWebAddress("https://example.org/books/kallocain"))
    .toBe(true);
  context.expect(isWebAddress("http://example.org/")).toBe(true);
  context.expect(isWebAddress("ftp://example.org/a.md")).toBe(false);
  context.expect(isWebAddress("mailto:someone@example.org")).toBe(false);
  context.expect(isWebAddress("./kallocain.md")).toBe(false);
  context.expect(isWebAddress("Karin Boye")).toBe(false);
}

export function tellsImageAddresses(context: CaseContext): void {
  context
    .expect(
      isImageAddress("https://media.example.net/covers/Kallocain.JPG?w=200"),
    )
    .toBe(true);
  context
    .expect(isImageAddress("https://media.example.net/covers/a.webp#top"))
    .toBe(true);
  context.expect(isImageAddress("https://example.org/a.svg")).toBe(true);
  context.expect(isImageAddress("https://example.org/a.png.html")).toBe(false);
  context
    .expect(isImageAddress("https://example.org/?image=a.png"))
    .toBe(false);
  context.expect(isImageAddress("./cover.jpg")).toBe(false);
}

export function tellsTileAddresses(context: CaseContext): void {
  context.expect(isTileAddress("https://example.org/a.md?raw=1")).toBe(true);
  context.expect(isTileAddress("https://example.org/NOTES/A.MD")).toBe(true);
  context
    .expect(isTileAddress("https://example.org/readme.md.html"))
    .toBe(false);
  context.expect(isTileAddress("https://example.org/a.markdown")).toBe(false);
  context.expect(isTileAddress("./a.md")).toBe(false);
}
