import { afterEach, describe, expect, it, vi } from "vitest";
import type { ModEngine } from "../mod_api.d.ts";
import {
  ADDED_BY_YOU,
  buildListedByMark,
  buildPlaceBadge,
} from "./catalog_marks.ts";
import { buildCatalogToolbar } from "./catalog_toolbar.ts";
import { clearDocument, readPartStylesText } from "./test_document.ts";

afterEach(clearDocument);

function describeTestError(error: unknown): string {
  return `Refused: ${String(error)}`;
}

/** An engine whose requests resolve with `true`, or reject with `refusal`. */
function buildEngine(refusal: string | null): ModEngine {
  const request = vi.fn<(method: string) => Promise<boolean>>();
  if (refusal === null) {
    request.mockResolvedValue(true);
  } else {
    request.mockRejectedValue(refusal);
  }
  const engine = { request, on: vi.fn<() => void>() };
  return engine as unknown as ModEngine;
}

function readButtonTexts(toolbar: HTMLElement): string[] {
  const texts: string[] = [];
  for (const button of toolbar.querySelectorAll("button")) {
    texts.push(button.textContent);
  }
  return texts;
}

function findButton(toolbar: HTMLElement, label: string): HTMLButtonElement {
  for (const button of toolbar.querySelectorAll("button")) {
    if (button.textContent === label) {
      return button;
    }
  }
  throw new Error(`Expected a button "${label}"`);
}

describe("buildCatalogToolbar", function describeToolbar(): void {
  it("has Import… and Add by URL…, outline buttons in an action row", function buildsToolbar(): void {
    const toolbar = buildCatalogToolbar({
      engine: buildEngine(null),
      status: document.createElement("p"),
      describeError: describeTestError,
    });

    expect(toolbar.dataset.tesPart).toBe("catalog-toolbar");
    expect(readButtonTexts(toolbar)).toEqual(["Import…", "Add by URL…"]);
    for (const button of toolbar.querySelectorAll("button")) {
      expect(button.dataset.tesVariant).toBe("outline");
    }
    expect(
      toolbar.querySelector(':scope > [data-tes-part="actions"]'),
    ).not.toBeNull();
    expect(readPartStylesText()).toContain("margin-bottom");
  });

  it("sends each request with no params", function sendsRequests(): void {
    const engine = buildEngine(null);
    const toolbar = buildCatalogToolbar({
      engine,
      status: document.createElement("p"),
      describeError: describeTestError,
    });

    findButton(toolbar, "Import…").click();
    findButton(toolbar, "Add by URL…").click();

    expect(engine.request).toHaveBeenNthCalledWith(1, "userCatalog.import", {});
    expect(engine.request).toHaveBeenNthCalledWith(2, "userCatalog.add", {});
  });

  it("shows a refusal in the status region", async function showsRefusal(): Promise<void> {
    const status = document.createElement("p");
    status.textContent = "Earlier message";
    const toolbar = buildCatalogToolbar({
      engine: buildEngine("hidden"),
      status,
      describeError: describeTestError,
    });

    findButton(toolbar, "Import…").click();

    expect(status.textContent).toBe("");
    await vi.waitFor(function expectRefusal(): void {
      expect(status.textContent).toBe("Refused: hidden");
    });
  });
});

describe("catalog marks", function describeMarks(): void {
  it("marks a stored file Browser and any other Remote", function buildsPlaceBadges(): void {
    const stored = buildPlaceBadge("browser");
    const remote = buildPlaceBadge("remote");

    expect(stored.textContent).toBe("Browser");
    expect(stored.dataset.tesVariant).toBe("secondary");
    expect(remote.textContent).toBe("Remote");
    expect(remote.dataset.tesVariant).toBe("outline");
  });

  it("puts who listed an entry on a line of its own", function buildsListedBy(): void {
    const mark = buildListedByMark(ADDED_BY_YOU);

    expect(mark.tagName).toBe("SMALL");
    expect(mark.textContent).toBe("Added by you");
    expect(readPartStylesText()).toContain("flex-basis: 100%");
  });
});
