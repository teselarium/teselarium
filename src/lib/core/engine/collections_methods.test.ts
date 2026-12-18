import { afterEach, describe, expect, it, vi } from "vitest";
import type { Mock } from "vitest";
import {
  buildMethodContext,
  buildOpenPermission,
  catchMethodError,
} from "../../../test/method_contexts.ts";
import {
  APP_BASE_URL,
  FIXTURES_BASE_URL,
  readFixtureText,
} from "../../../test/app_files.ts";
import {
  fetchTestFile,
  readRequestedUrl,
  testTexts,
} from "../../../test/test_files.ts";
import type { BrowserFileReader } from "../../files/index.ts";
import { COLLECTIONS_METHODS } from "./collections_methods.ts";
import {
  INVALID_PARAMS,
  LOAD_FAILED,
  PERMISSION_DENIED,
} from "./mod_messages.ts";
import type { ModMethodContext, OpenLinkOutcome } from "./mod_methods.ts";

const BOOKS_COLLECTION_REFERENCE = "./fixtures/tiles/books_collection.yaml";
const BOOKS_COLLECTION_SOURCE = `${FIXTURES_BASE_URL}tiles/books_collection.yaml`;
const BOOKS_URL = `${FIXTURES_BASE_URL}tiles/books/`;
const MISSING_COLLECTION_SOURCE = `${FIXTURES_BASE_URL}tiles/missing.yaml`;
const REMOTE_COLLECTION_SOURCE = "https://tiles.example.net/books.yaml";

const REMOTE_COLLECTION_TEXT =
  'collection:\n  title: "Remote books"\n  tiles:\n    - path: "./kallocain.md"\n';

afterEach(function clearTestTexts(): void {
  testTexts.clear();
});

function inspectCollection(
  context: ModMethodContext,
  params: object,
): Promise<unknown> {
  return COLLECTIONS_METHODS["collections.inspect"](context, params as never);
}

/** A context granted `open` for `hosts`, whose fetch is a spy. */
function buildSpiedContext(hosts: string[]): {
  context: ModMethodContext;
  fetchSpy: Mock<typeof fetch>;
} {
  const permissions = [];
  for (const host of hosts) {
    permissions.push(buildOpenPermission(host));
  }
  const context = buildMethodContext(permissions);
  const fetchSpy = vi.fn<typeof fetch>(fetchTestFile);
  context.fetchOptions = { baseUrl: APP_BASE_URL, fetch: fetchSpy };
  const spiedContext = { context, fetchSpy };
  return spiedContext;
}

function readRequestedUrls(fetchSpy: Mock<typeof fetch>): string[] {
  const requestedUrls: string[] = [];
  for (const call of fetchSpy.mock.calls) {
    requestedUrls.push(readRequestedUrl(call[0]));
  }
  return requestedUrls;
}

async function readStoredText(
  texts: ReadonlyMap<string, string>,
  address: string,
): Promise<string | null> {
  return texts.get(address) ?? null;
}

async function readNoStoredBlob(): Promise<null> {
  return null;
}

/** Stored files that answer `texts` by address, and no media. */
function buildStoredFiles(
  texts: ReadonlyMap<string, string>,
): BrowserFileReader {
  const storedFiles: BrowserFileReader = {
    readText: readStoredText.bind(undefined, texts),
    readBlob: readNoStoredBlob,
  };
  return storedFiles;
}

function returnNotVisible(): null {
  return null;
}

function refuseOpenLink(): OpenLinkOutcome {
  return "not-visible";
}

describe("collections.inspect", function describeCollectionsInspect(): void {
  describe("index", function describeIndex(): void {
    it("Inspect the books fixture collection", async function inspectsSample(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext([
        APP_BASE_URL.slice(0, -1),
      ]);

      const inspection = await inspectCollection(context, {
        collection: BOOKS_COLLECTION_REFERENCE,
      });

      expect(inspection).toStrictEqual({
        source: BOOKS_COLLECTION_SOURCE,
        title: "Science fiction books",
        description: "A sample book list for demonstration purposes.",
        tiles: [
          `${BOOKS_URL}farenheit_451.md`,
          `${BOOKS_URL}kallocain.md`,
          `${BOOKS_URL}fictions.md`,
        ],
        issues: [],
        content: readFixtureText("tiles/books_collection.yaml"),
      });
      expect(readRequestedUrls(fetchSpy)).toEqual([BOOKS_COLLECTION_SOURCE]);
    });

    it("Text of the collection file", async function answersContent(): Promise<void> {
      const storedSource = "teselarium-browser:///r1/laureates/collection.yaml";
      const storedText =
        'collection:\n  title: "Laureates"\n  # The laureates, oldest first.\n  tiles:\n    - path: "./a.md"\n';
      const { context, fetchSpy } = buildSpiedContext(["*"]);
      context.fetchOptions = {
        ...context.fetchOptions,
        browserFiles: buildStoredFiles(new Map([[storedSource, storedText]])),
      };

      const inspection = (await inspectCollection(context, {
        collection: storedSource,
      })) as { content: string; tiles: string[] };

      expect(inspection.content).toBe(storedText);
      expect(inspection.tiles).toEqual([
        "teselarium-browser:///r1/laureates/a.md",
      ]);
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("Collection folder", async function inspectsFolder(): Promise<void> {
      const folderSource = `${FIXTURES_BASE_URL}tiles/books/collection.yaml`;
      testTexts.set(
        folderSource,
        'collection:\n  title: "Folder books"\n  tiles:\n    - path: "./kallocain.md"\n',
      );
      const { context } = buildSpiedContext([APP_BASE_URL.slice(0, -1)]);

      const collectionIndex = await inspectCollection(context, {
        collection: "./fixtures/tiles/books",
      });

      expect(collectionIndex).toMatchObject({ source: folderSource });
    });

    it("Entry issues are returned", async function returnsEntryIssues(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);
      testTexts.set(
        BOOKS_COLLECTION_SOURCE,
        'collection:\n  title: "A"\n  tiles:\n    - path: "./books/kallocain.md"\n    - { path: "./a.md", url: "https://example.org/a.md" }\n',
      );

      const inspection = (await inspectCollection(context, {
        collection: BOOKS_COLLECTION_REFERENCE,
      })) as { tiles: string[]; issues: { level: string; message: string }[] };

      expect(inspection.tiles).toEqual([`${BOOKS_URL}kallocain.md`]);
      expect(inspection.issues).toHaveLength(1);
      expect(inspection.issues[0].level).toBe("error");
      expect(inspection.issues[0].message).toContain("entry 2");
    });

    it("Structured clone of a collection inspection", async function clonesInspection(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);

      const inspection = await inspectCollection(context, {
        collection: BOOKS_COLLECTION_REFERENCE,
      });

      expect(structuredClone(inspection)).toStrictEqual(inspection);
    });

    it("Same collection from two mods", async function resolvesAgainstApp(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);
      context.mod = {
        ...context.mod,
        source: `${APP_BASE_URL}default_mods/collection_viewer/mod_conf.yaml`,
      };

      const inspection = await inspectCollection(context, {
        collection: BOOKS_COLLECTION_REFERENCE,
      });

      expect(inspection).toMatchObject({ source: BOOKS_COLLECTION_SOURCE });
    });

    it("Hidden mod inspects", async function answersHiddenMod(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);
      context.onOpenLink = refuseOpenLink;
      context.onRequestAction = returnNotVisible;
      context.onCheckMod = returnNotVisible;

      const inspection = await inspectCollection(context, {
        collection: BOOKS_COLLECTION_REFERENCE,
      });

      expect(inspection).toMatchObject({ source: BOOKS_COLLECTION_SOURCE });
    });
  });

  describe("failures", function describeFailures(): void {
    it("Missing collection file", async function reportsMissingFile(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, {
          collection: "./fixtures/tiles/missing.yaml",
        });
      });

      expect(error.code).toBe(LOAD_FAILED);
      expect(error.message).toContain(MISSING_COLLECTION_SOURCE);
      expect(error.message).toContain("404");
    });

    it("Collection without a tiles list", async function reportsMissingTiles(): Promise<void> {
      const { context } = buildSpiedContext(["*"]);
      testTexts.set(BOOKS_COLLECTION_SOURCE, 'collection:\n  title: "A"\n');

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, {
          collection: BOOKS_COLLECTION_REFERENCE,
        });
      });

      expect(error.code).toBe(LOAD_FAILED);
      expect(error.message).toContain('"tiles" must be a list');
    });

    it("Missing collection param", async function rejectsMissingParam(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext(["*"]);

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, {});
      });

      expect(error.code).toBe(INVALID_PARAMS);
      expect(error.message).toBe(
        'collections.inspect: "collection" must be a non-empty string',
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("rejects a location that cannot be resolved", async function rejectsUnresolvable(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext(["*"]);

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, { collection: "https://" });
      });

      expect(error.code).toBe(INVALID_PARAMS);
      expect(error.message).toContain("collections.inspect");
      expect(error.message).toContain('"https://"');
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });

  describe("open permission", function describeOpenPermission(): void {
    it("Mod without the open permission", async function refusesWithoutGrant(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext([]);

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, {
          collection: REMOTE_COLLECTION_SOURCE,
        });
      });

      expect(error.code).toBe(PERMISSION_DENIED);
      expect(error.message).toBe(
        "Inspecting collections from https://tiles.example.net is not allowed. Add it to permissions.open in mod_conf.yaml.",
      );
      expect(fetchSpy).not.toHaveBeenCalled();
    });

    it("Foreign mod declares open", async function refusesDeniedGrant(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext([]);
      context.grants = { granted: [], denied: [buildOpenPermission("*")] };
      const requestActionSpy = vi.fn<ModMethodContext["onRequestAction"]>();
      context.onRequestAction = requestActionSpy;

      const error = await catchMethodError(function sendInspect(): unknown {
        return inspectCollection(context, {
          collection: REMOTE_COLLECTION_SOURCE,
        });
      });

      expect(error.code).toBe(PERMISSION_DENIED);
      expect(error.message).toContain("the permission was not granted");
      expect(fetchSpy).not.toHaveBeenCalled();
      expect(requestActionSpy).not.toHaveBeenCalled();
    });

    it("Any site", async function inspectsAnySite(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext(["*"]);
      testTexts.set(REMOTE_COLLECTION_SOURCE, REMOTE_COLLECTION_TEXT);

      const inspection = await inspectCollection(context, {
        collection: REMOTE_COLLECTION_SOURCE,
      });

      expect(inspection).toMatchObject({
        source: REMOTE_COLLECTION_SOURCE,
        title: "Remote books",
        tiles: ["https://tiles.example.net/kallocain.md"],
      });
      expect(readRequestedUrls(fetchSpy)).toEqual([REMOTE_COLLECTION_SOURCE]);
    });

    it("Declared open covers collections", async function inspectsDeclaredOrigin(): Promise<void> {
      const { context, fetchSpy } = buildSpiedContext([
        "https://tiles.example.net",
      ]);
      testTexts.set(REMOTE_COLLECTION_SOURCE, REMOTE_COLLECTION_TEXT);

      const inspection = await inspectCollection(context, {
        collection: REMOTE_COLLECTION_SOURCE,
      });

      expect(inspection).toMatchObject({ source: REMOTE_COLLECTION_SOURCE });
      expect(readRequestedUrls(fetchSpy)).toEqual([REMOTE_COLLECTION_SOURCE]);
    });
  });
});

describe("collections.draft", function describeCollectionsDraft(): void {
  const STORED_SOURCE = "teselarium-browser:///r1/laureates/collection.yaml";
  const STORED_TEXT =
    'collection:\n  title: "Laureates"\n  tiles:\n    # The first one.\n    - path: "./a.md"\n';

  function startDraft(
    context: ModMethodContext,
    params: object,
  ): Promise<unknown> {
    return COLLECTIONS_METHODS["collections.draft"](context, params as never);
  }

  it("New collection draft", async function startsNew(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext([]);

    const start = await startDraft(context, { mode: "new" });

    expect(start).toEqual({
      content: 'collection:\n  title: "Untitled collection"\n  tiles: []\n',
      entry: null,
      copiedFrom: null,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Copy of a collection", async function startsCopy(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext([
      APP_BASE_URL.slice(0, -1),
    ]);

    const start = (await startDraft(context, {
      mode: "copy",
      collection: BOOKS_COLLECTION_REFERENCE,
    })) as { content: string; entry: unknown; copiedFrom: unknown };

    expect(start.content).toContain(`- url: "${BOOKS_URL}kallocain.md"`);
    expect(start.content).not.toContain("path:");
    expect(start.entry).toBeNull();
    expect(start.copiedFrom).toBe(BOOKS_COLLECTION_SOURCE);
    expect(readRequestedUrls(fetchSpy)).toEqual([BOOKS_COLLECTION_SOURCE]);
  });

  it("starts the edit of a stored collection from its text", async function startsEdit(): Promise<void> {
    const { context } = buildSpiedContext(["*"]);
    context.fetchOptions = {
      ...context.fetchOptions,
      browserFiles: buildStoredFiles(new Map([[STORED_SOURCE, STORED_TEXT]])),
    };

    const start = await startDraft(context, {
      mode: "edit",
      collection: STORED_SOURCE,
    });

    expect(start).toEqual({
      content: STORED_TEXT,
      entry: STORED_SOURCE,
      copiedFrom: null,
    });
  });

  it("Edit of a remote collection", async function refusesRemoteEdit(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext(["*"]);

    const error = await catchMethodError(
      startDraft.bind(undefined, context, {
        mode: "edit",
        collection: BOOKS_COLLECTION_REFERENCE,
      }),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toMatch(
      /^collections\.draft: only collections stored in this browser can be edited/,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("refuses a copy without the open permission", async function refusesWithoutGrant(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext([]);

    const error = await catchMethodError(
      startDraft.bind(undefined, context, {
        mode: "copy",
        collection: REMOTE_COLLECTION_SOURCE,
      }),
    );

    expect(error.code).toBe(PERMISSION_DENIED);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("refuses a missing collection for edit and copy", async function refusesMissingCollection(): Promise<void> {
    const { context } = buildSpiedContext(["*"]);

    const error = await catchMethodError(
      startDraft.bind(undefined, context, { mode: "copy" }),
    );

    expect(error.message).toBe(
      'collections.draft: "collection" must be a non-empty string',
    );
  });
});

describe("collections.validate and collections.edit", function describeDraftRequests(): void {
  const LAUREATES_ADDRESS =
    "teselarium-browser:///r1/laureates/collection.yaml";
  const A = "https://tiles.example.net/a.md";
  const B = "https://tiles.example.net/b.md";
  const C = "https://tiles.example.net/c.md";
  const ABC_DRAFT = `collection:\n  title: "Letters"\n  tiles:\n    - url: "${A}"\n    # Bee.\n    - url: "${B}"\n    - url: "${C}"\n`;

  function sendDraftRequest(
    method: "collections.validate" | "collections.edit",
    context: ModMethodContext,
    params: object,
  ): Promise<unknown> {
    return COLLECTIONS_METHODS[method](context, params as never);
  }

  it("Valid draft", async function validatesDraft(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext([]);

    const validation = (await sendDraftRequest(
      "collections.validate",
      context,
      { content: ABC_DRAFT, collection: LAUREATES_ADDRESS },
    )) as { errors: unknown[] };

    expect(validation.errors).toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Draft fields", async function answersFields(): Promise<void> {
    const { context } = buildSpiedContext([]);

    const validation = await sendDraftRequest("collections.validate", context, {
      content:
        'collection:\n  title: "Laureates"\n  tiles:\n    - path: "./a.md"\n',
      collection: LAUREATES_ADDRESS,
    });

    expect(validation).toEqual({
      errors: [],
      warnings: [],
      draft: {
        title: "Laureates",
        description: null,
        tiles: [
          {
            entry: { path: "./a.md" },
            source: "teselarium-browser:///r1/laureates/a.md",
            error: null,
          },
        ],
      },
    });
  });

  it("refuses a validation without content", async function refusesNoContent(): Promise<void> {
    const { context } = buildSpiedContext([]);

    const error = await catchMethodError(
      sendDraftRequest.bind(undefined, "collections.validate", context, {}),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toBe(
      'collections.validate: "content" must be a non-empty string',
    );
  });

  it("Tiles reordered", async function reordersTiles(): Promise<void> {
    const { context, fetchSpy } = buildSpiedContext([]);

    const result = await sendDraftRequest("collections.edit", context, {
      content: ABC_DRAFT,
      edits: { tiles: [B, A, C] },
    });

    expect(result).toEqual({
      content: `collection:\n  title: "Letters"\n  tiles:\n    # Bee.\n    - url: "${B}"\n    - url: "${A}"\n    - url: "${C}"\n`,
    });
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("Entry that does not resolve kept in place", async function keepsEntry(): Promise<void> {
    const { context } = buildSpiedContext([]);
    const content = `collection:\n  title: "Letters"\n  tiles:\n    - url: "${A}"\n    - path: "./b.md"\n    - url: "${C}"\n`;

    const result = await sendDraftRequest("collections.edit", context, {
      content,
      edits: { tiles: [C, { entry: 2 }, A] },
    });

    expect(result).toEqual({
      content: `collection:\n  title: "Letters"\n  tiles:\n    - url: "${C}"\n    - path: "./b.md"\n    - url: "${A}"\n`,
    });
  });

  it("Unknown edit", async function refusesUnknownEdit(): Promise<void> {
    const { context } = buildSpiedContext([]);

    const error = await catchMethodError(
      sendDraftRequest.bind(undefined, "collections.edit", context, {
        content: ABC_DRAFT,
        edits: { colour: "red" },
      }),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toBe(
      'collections.edit: "edits.colour" is not a draft edit',
    );
  });

  it("refuses a draft that does not parse", async function refusesBrokenDraft(): Promise<void> {
    const { context } = buildSpiedContext([]);

    const error = await catchMethodError(
      sendDraftRequest.bind(undefined, "collections.edit", context, {
        content: "collection:\n\ttitle: x\n",
        edits: { title: "y" },
      }),
    );

    expect(error.code).toBe(INVALID_PARAMS);
    expect(error.message).toMatch(
      /^collections\.edit: the draft cannot be read: /,
    );
  });

  it("writes a tile stored beside the collection as a path", async function writesPath(): Promise<void> {
    const { context } = buildSpiedContext([]);

    const result = (await sendDraftRequest("collections.edit", context, {
      content: 'collection:\n  title: "Laureates"\n  tiles: []\n',
      collection: LAUREATES_ADDRESS,
      edits: { tiles: ["teselarium-browser:///r1/laureates/tiles/c.md"] },
    })) as { content: string };

    expect(result.content).toContain('    - path: "./tiles/c.md"\n');
  });
});
