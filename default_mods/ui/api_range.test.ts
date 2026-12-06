import { afterEach, describe, expect, it } from "vitest";
import type { ModInspection } from "../mod_api.d.ts";
import { buildApiRangeDescription } from "./api_range.ts";
import { clearDocument } from "./test_document.ts";

function buildInspection(
  api: string | null,
  apiCompatible: boolean,
): ModInspection {
  const inspection = { api, apiCompatible } as ModInspection;
  return inspection;
}

afterEach(clearDocument);

describe("buildApiRangeDescription", function describeApiRange(): void {
  it("marks a matching range with a success badge", function marksMatch(): void {
    const description = buildApiRangeDescription(
      buildInspection("^0.3.0", true),
      "0.3.1",
    );

    expect(description.innerHTML).toBe(
      '<code>^0.3.0</code> <span data-tes-variant="success">matches</span>',
    );
  });

  it("marks a range that does not match and names the app's version", function marksMismatch(): void {
    const description = buildApiRangeDescription(
      buildInspection("^0.2.0", false),
      "0.3.1",
    );

    expect(description.innerHTML).toBe(
      '<code>^0.2.0</code> <span data-tes-variant="warning">does not match</span> This app has mod API 0.3.1.',
    );
  });

  it("says when the mod declares no range", function saysNoRange(): void {
    const description = buildApiRangeDescription(
      buildInspection(null, false),
      "0.3.1",
    );

    expect(description.textContent).toBe("The mod declares no API range.");
  });
});
