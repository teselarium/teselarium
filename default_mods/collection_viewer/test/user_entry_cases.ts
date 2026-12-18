import type { CaseCatalogEntry, CaseContext } from "../../mod_api.d.ts";
import {
  FIXTURE_REFERENCES,
  findRequests,
  mountWithTarget,
} from "./case_helpers.ts";

/** The provenance of the shown collection as a fixture stored collection. */
const STORED_PROVENANCE = {
  folder: "laureates",
  path: "collection.yaml",
  addedAt: "2026-11-20T10:00:00.000Z",
  updatedAt: null,
};

/** The provenance of the shown collection as a fixture remote collection. */
const REMOTE_PROVENANCE = {
  folder: null,
  path: null,
  addedAt: "2026-11-20T11:00:00.000Z",
  updatedAt: null,
};

/**
 * The shown collection's address as the viewer reads it: resolved, since a
 * scripted catalog keeps its sources as given. A case frame's base is the
 * app's address.
 */
function readShownCollectionSource(): string {
  const source = new URL(FIXTURE_REFERENCES.shownCollection, document.baseURI)
    .href;
  return source;
}

/** Answers `catalog.list` with the shown collection, marked as `entry` says, then mounts the viewer with it. */
function mountAsListedCollection(
  context: CaseContext,
  entry: Omit<CaseCatalogEntry, "source">,
): Promise<void> {
  context.answer("catalog.list", {
    collections: [{ source: readShownCollectionSource(), ...entry }],
  });
  return mountWithTarget(context, FIXTURE_REFERENCES.shownCollection);
}

function findSection(context: CaseContext, name: string): HTMLElement | null {
  for (const heading of context.root.querySelectorAll("section h2")) {
    if (heading.textContent === name) {
      return heading.closest("section");
    }
  }
  return null;
}

function findButton(
  context: CaseContext,
  label: string,
): HTMLButtonElement | null {
  for (const button of context.root.querySelectorAll("button")) {
    if (button.textContent === label) {
      return button;
    }
  }
  return null;
}

function findSettledRemove(context: CaseContext): object | undefined {
  const [request] = findRequests(context, "userCatalog.remove");
  if (request === undefined || !("result" in request)) {
    return undefined;
  }
  return request;
}

function readStatusText(context: CaseContext): string {
  const status = context.root.querySelector('[role="status"]');
  const text = status?.textContent ?? "";
  return text;
}

export async function showsStoredCollection(
  context: CaseContext,
): Promise<void> {
  await mountAsListedCollection(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });

  const section = findSection(context, "Where it comes from");
  context.expect(section?.textContent).toContain("laureates");
  context.expect(section?.textContent).toContain("collection.yaml");
  context
    .expect(section?.querySelector("time")?.dateTime)
    .toBe(STORED_PROVENANCE.addedAt);
  context.expect(findButton(context, "Update from file…")).toBeTruthy();
  context.expect(findButton(context, "Export")).toBeTruthy();
  context.expect(findButton(context, "History…")).toBeTruthy();
  context
    .expect(findButton(context, "Remove")?.getAttribute("data-tes-variant"))
    .toBe("destructive");
}

export async function showsRemoteCollection(
  context: CaseContext,
): Promise<void> {
  await mountAsListedCollection(context, { provenance: REMOTE_PROVENANCE });

  const section = findSection(context, "Where it comes from");
  context.expect(section?.textContent).toContain("You added it by URL on ");
  context.expect(findButton(context, "Update from file…")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBeTruthy();
}

export async function showsNothingForInstanceCollection(
  context: CaseContext,
): Promise<void> {
  await mountAsListedCollection(context, {});

  context.expect(findSection(context, "Where it comes from")).toBe(null);
  context.expect(findButton(context, "Update from file…")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBe(null);
}

export async function removesStoredCollection(
  context: CaseContext,
): Promise<void> {
  await mountAsListedCollection(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });
  context.answer("userCatalog.remove", true);

  findButton(context, "Remove")?.click();

  const removeRequest = (await context.waitFor(
    findSettledRemove.bind(undefined, context),
  )) as { params: unknown };
  context.expect(removeRequest.params).toEqual({
    kind: "collection",
    entry: readShownCollectionSource(),
  });
  context
    .expect(await context.waitFor(readStatusText.bind(undefined, context)))
    .toBe("The collection was removed from your catalog.");
  context.expect(findButton(context, "Remove")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Update from file…")).toBe(null);
}
