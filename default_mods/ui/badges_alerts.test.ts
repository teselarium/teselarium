import { afterEach, describe, expect, it } from "vitest";
import {
  buildFailureAlert,
  buildErrorAlert,
  buildMessageRegion,
  buildStatusMessage,
} from "./alerts.ts";
import { buildBadge } from "./badges.ts";
import { buildEmptyState } from "./empty_state.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

afterEach(clearDocument);

describe("buildBadge", function describeBuildBadge(): void {
  it("is a span with its variant and text", function buildsBadge(): void {
    const badge = buildBadge("granted", "success");

    expect(badge.outerHTML).toBe(
      '<span data-tes-variant="success">granted</span>',
    );
  });
});

describe("alerts", function describeAlerts(): void {
  it("draws an error as a paragraph with role alert", function buildsErrorAlert(): void {
    expect(buildErrorAlert("Not found").outerHTML).toBe(
      '<p role="alert">Not found</p>',
    );
  });

  it("draws a notice as a paragraph with role status", function buildsStatus(): void {
    expect(buildStatusMessage("Saved.").outerHTML).toBe(
      '<p role="status">Saved.</p>',
    );
  });

  it("gives an empty status region", function buildsMessageRegion(): void {
    expect(buildMessageRegion().outerHTML).toBe('<p role="status"></p>');
  });

  it("draws a failure as an alert with the address and the message", function buildsFailureAlert(): void {
    const alert = buildFailureAlert("./mods/missing", "HTTP 404");

    expect(alert.outerHTML).toBe(
      '<div role="alert"><code>./mods/missing</code><p>HTTP 404</p></div>',
    );
    expect(readPartStylesText()).toContain('[role="alert"] > code');
  });
});

describe("buildEmptyState", function describeBuildEmptyState(): void {
  it("is a paragraph with the empty part and its sentence", function buildsEmptyState(): void {
    const emptyState = buildEmptyState("No aliases");

    expect(emptyState.outerHTML).toBe(
      '<p data-tes-part="empty">No aliases</p>',
    );
    expect(readPartStylesText()).toContain(
      "color: var(--tes-muted-foreground)",
    );
  });
});
