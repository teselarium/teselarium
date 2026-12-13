import { afterEach, describe, expect, it, vi } from "vitest";
import type { CatalogEntry, ModEngine } from "../mod_api.d.ts";
import { clearDocument } from "./test_document.ts";
import { buildUserEntrySection, findUserEntry } from "./user_entry_section.ts";
import type {
  UserEntry,
  UserEntrySectionOptions,
} from "./user_entry_section.ts";

afterEach(clearDocument);

const STORED_COLLECTION: UserEntry = {
  source: "teselarium-browser:///r1/laureates/collection.yaml",
  place: "browser",
  provenance: {
    folder: "laureates",
    path: "collection.yaml",
    addedAt: "2026-11-20T10:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
};

const REMOTE_COLLECTION: UserEntry = {
  source: "https://tiles.example.net/laureates/collection.yaml",
  place: "remote",
  provenance: {
    folder: null,
    path: null,
    addedAt: "2026-11-20T11:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
};

function buildEngine(answer: boolean): ModEngine {
  const request = vi
    .fn<(method: string, params: object) => Promise<boolean>>()
    .mockResolvedValue(answer);
  const engine = { request, on: vi.fn<() => void>() };
  return engine as unknown as ModEngine;
}

function buildOptions(
  entry: UserEntry,
  engine: ModEngine,
  messages: HTMLElement = document.createElement("div"),
): UserEntrySectionOptions {
  const options: UserEntrySectionOptions = {
    engine,
    kind: "collection",
    entry,
    actions: ["update", "export", "remove"],
    messages,
    showError: vi.fn<(error: unknown) => void>(),
    onUpdated: vi.fn<() => void>(),
  };
  return options;
}

function readButtonTexts(section: HTMLElement): string[] {
  const texts: string[] = [];
  for (const button of section.querySelectorAll("button")) {
    texts.push(button.textContent);
  }
  return texts;
}

function findButton(section: HTMLElement, label: string): HTMLButtonElement {
  for (const button of section.querySelectorAll("button")) {
    if (button.textContent === label) {
      return button;
    }
  }
  throw new Error(`Expected a button "${label}"`);
}

describe("buildUserEntrySection", function describeSection(): void {
  it("shows a stored entry's provenance and its kind's buttons", function buildsStored(): void {
    const section = buildUserEntrySection(
      buildOptions(STORED_COLLECTION, buildEngine(true)),
    );

    expect(section.querySelector("h2")?.textContent).toBe(
      "Where it comes from",
    );
    expect(section.querySelector("dl")?.textContent).toContain("laureates");
    expect(section.textContent).toContain("kept only in this browser");
    expect(readButtonTexts(section)).toEqual([
      "Update from file…",
      "Export",
      "Remove",
    ]);
    expect(findButton(section, "Remove").dataset.tesVariant).toBe(
      "destructive",
    );
  });

  it("offers a remote entry Remove only", function buildsRemote(): void {
    const options = buildOptions(REMOTE_COLLECTION, buildEngine(true));
    options.actions = ["update", "export", "history", "exportFolder", "remove"];

    const section = buildUserEntrySection(options);

    expect(section.textContent).toContain("You added it by URL on");
    expect(readButtonTexts(section)).toEqual(["Remove"]);
  });

  it("offers Export folder only for an entry imported with a folder", function buildsExportFolder(): void {
    const options = buildOptions(STORED_COLLECTION, buildEngine(true));
    options.actions = ["exportFolder"];
    const singleFile = buildOptions(
      {
        ...STORED_COLLECTION,
        provenance: { ...STORED_COLLECTION.provenance!, folder: null },
      },
      buildEngine(true),
    );
    singleFile.actions = ["exportFolder"];

    expect(readButtonTexts(buildUserEntrySection(options))).toEqual([
      "Export folder",
    ]);
    expect(readButtonTexts(buildUserEntrySection(singleFile))).toEqual([]);
  });

  it("sends the entry's kind and source", function sendsParams(): void {
    const engine = buildEngine(false);
    const section = buildUserEntrySection(
      buildOptions(STORED_COLLECTION, engine),
    );

    findButton(section, "Export").click();

    expect(engine.request).toHaveBeenCalledWith("userCatalog.export", {
      kind: "collection",
      entry: STORED_COLLECTION.source,
    });
  });

  it("says that the entry was removed, and drops its buttons", async function showsRemoved(): Promise<void> {
    const messages = document.createElement("div");
    const section = buildUserEntrySection(
      buildOptions(STORED_COLLECTION, buildEngine(true), messages),
    );

    findButton(section, "Remove").click();

    await vi.waitFor(function expectRemoved(): void {
      expect(messages.querySelector('[role="status"]')?.textContent).toBe(
        "The collection was removed from your catalog.",
      );
    });
    expect(section.querySelectorAll("button")).toHaveLength(0);
  });

  it("asks the viewer to inspect the entry anew after an update", async function inspectsAnew(): Promise<void> {
    const options = buildOptions(STORED_COLLECTION, buildEngine(true));
    const section = buildUserEntrySection(options);

    findButton(section, "Update from file…").click();

    await vi.waitFor(function expectUpdated(): void {
      expect(options.onUpdated).toHaveBeenCalledOnce();
    });
  });
});

describe("findUserEntry", function describeFindUserEntry(): void {
  it("finds the user's entry only", function findsUserEntry(): void {
    const entries: CatalogEntry[] = [
      { source: "a", listedBy: "instance", place: "remote", provenance: null },
      { ...STORED_COLLECTION, source: "b", listedBy: "user" },
    ];

    expect(findUserEntry(entries, "a")).toBeNull();
    expect(findUserEntry(entries, "b")?.place).toBe("browser");
  });
});
