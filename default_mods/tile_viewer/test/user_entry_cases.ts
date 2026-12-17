import type { CaseCatalogEntry, CaseContext } from "../../mod_api.d.ts";
import {
  FIXTURE_TILE_NAMES,
  findRequests,
  mountWithFixtureTile,
  readFixtureTile,
} from "./case_helpers.ts";

/** The provenance of the shown tile as a fixture stored tile. */
const STORED_PROVENANCE = {
  folder: "books",
  path: "tiles/kallocain.md",
  addedAt: "2026-11-20T10:00:00.000Z",
};

/** The provenance of the shown tile as a fixture tile added by URL. */
const REMOTE_PROVENANCE = { addedAt: "2026-11-20T11:00:00.000Z" };

/** The shown tile: the first fixture tile. */
const SHOWN_TILE_NAME = FIXTURE_TILE_NAMES[0];

/** Answers `catalog.list` with the shown tile, marked as `entry` says, then mounts the viewer with it, without a collection. */
function mountAsListedTile(
  context: CaseContext,
  entry: Omit<CaseCatalogEntry, "source">,
): Promise<void> {
  const source = readFixtureTile(context, SHOWN_TILE_NAME).source;
  context.answer("catalog.list", { tiles: [{ source, ...entry }] });
  return mountWithFixtureTile(context, SHOWN_TILE_NAME, null);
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

function findSettledRequest(
  context: CaseContext,
  method: string,
): object | undefined {
  const [request] = findRequests(context, method);
  if (request === undefined || !("result" in request)) {
    return undefined;
  }
  return request;
}

/** The text of the first non-empty status region: the messages come before the error region. */
function readStatusText(context: CaseContext): string {
  for (const status of context.root.querySelectorAll('[role="status"]')) {
    if (status.textContent !== "") {
      return status.textContent;
    }
  }
  return "";
}

export async function showsStoredTile(context: CaseContext): Promise<void> {
  await mountAsListedTile(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });

  const section = findSection(context, "Where it comes from");
  context.expect(section?.textContent).toContain("tiles/kallocain.md");
  context.expect(findButton(context, "Export")).toBeTruthy();
  context
    .expect(findButton(context, "Remove")?.getAttribute("data-tes-variant"))
    .toBe("destructive");
  context.expect(findButton(context, "Update from file…")).toBe(null);
}

export async function showsRemoteUserTile(context: CaseContext): Promise<void> {
  await mountAsListedTile(context, { provenance: REMOTE_PROVENANCE });

  const section = findSection(context, "Where it comes from");
  context.expect(section?.textContent).toContain("You added it by URL on ");
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBeTruthy();
}

export async function showsNothingForInstanceTile(
  context: CaseContext,
): Promise<void> {
  await mountAsListedTile(context, {});

  context.expect(findSection(context, "Where it comes from")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBe(null);
}

export async function exportsStoredTile(context: CaseContext): Promise<void> {
  await mountAsListedTile(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });
  context.answer("userCatalog.export", true);

  findButton(context, "Export")?.click();

  const exportRequest = (await context.waitFor(
    findSettledRequest.bind(undefined, context, "userCatalog.export"),
  )) as { params: unknown };
  context.expect(exportRequest.params).toEqual({
    kind: "tile",
    entry: readFixtureTile(context, SHOWN_TILE_NAME).source,
  });
}

export async function removesStoredTile(context: CaseContext): Promise<void> {
  await mountAsListedTile(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });
  context.answer("userCatalog.remove", true);

  findButton(context, "Remove")?.click();

  const removeRequest = (await context.waitFor(
    findSettledRequest.bind(undefined, context, "userCatalog.remove"),
  )) as { params: unknown };
  context.expect(removeRequest.params).toEqual({
    kind: "tile",
    entry: readFixtureTile(context, SHOWN_TILE_NAME).source,
  });
  context
    .expect(await context.waitFor(readStatusText.bind(undefined, context)))
    .toBe("The tile was removed from your catalog.");
  context.expect(findButton(context, "Remove")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
}
