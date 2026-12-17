import { describe, expect, it } from "vitest";
import type { ModYamlMapping } from "../mod_api.d.ts";
import { readTileLabel } from "./tile_label.ts";
import { TILE_LABEL_CASES } from "./tile_label_cases.ts";
import type { TileLabelCase } from "./tile_label_cases.ts";

function buildMetadata(labelCase: TileLabelCase): ModYamlMapping {
  const metadata: ModYamlMapping = {};
  if (labelCase.title !== undefined) {
    metadata.title = labelCase.title;
  }
  return metadata;
}

describe("readTileLabel", function describeReadTileLabel(): void {
  for (const labelCase of TILE_LABEL_CASES) {
    it(`labels a tile with ${labelCase.name}`, function labelsCase(): void {
      const label = readTileLabel({
        source: labelCase.source,
        metadata: buildMetadata(labelCase),
      });

      expect(label).toBe(labelCase.label);
    });
  }
});
