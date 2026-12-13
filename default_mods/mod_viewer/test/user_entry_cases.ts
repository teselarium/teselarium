import type { CaseCatalogEntry, CaseContext } from "../../mod_api.d.ts";
import {
  FIXTURE_REFERENCES,
  findButton,
  findRequests,
  mountWithTarget,
} from "./case_helpers.ts";

/** The provenance of the shown mod as a fixture stored mod. */
const STORED_PROVENANCE = {
  folder: "listed_mod",
  path: "mod_conf.yaml",
  addedAt: "2026-11-20T10:00:00.000Z",
  updatedAt: "2026-11-21T09:30:00.000Z",
};

/** The provenance of the shown mod as a fixture remote mod. */
const REMOTE_PROVENANCE = {
  folder: null,
  path: null,
  addedAt: "2026-11-20T11:00:00.000Z",
  updatedAt: null,
};

/**
 * The shown mod's address as the viewer reads it: its mod file, resolved,
 * since a scripted catalog keeps its sources as given. A case frame's base
 * is the app's address.
 */
function readShownModSource(): string {
  const source = new URL(
    `${FIXTURE_REFERENCES.listedMod}/mod_conf.yaml`,
    document.baseURI,
  ).href;
  return source;
}

/** Answers `catalog.list` with the shown mod, marked as `entry` says, then mounts the viewer with it. */
function mountAsListedMod(
  context: CaseContext,
  entry: Omit<CaseCatalogEntry, "source">,
): Promise<void> {
  context.answer("catalog.list", {
    mods: [{ source: readShownModSource(), ...entry }],
  });
  return mountWithTarget(context, FIXTURE_REFERENCES.listedMod);
}

function findSection(context: CaseContext, name: string): HTMLElement | null {
  for (const heading of context.root.querySelectorAll("section h2")) {
    if (heading.textContent === name) {
      return heading.closest("section");
    }
  }
  return null;
}

/** The first request for `method` once it settled, or `undefined`. */
function findSettled(context: CaseContext, method: string): object | undefined {
  const [request] = findRequests(context, method);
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

/** The second `mods.inspect`, once the viewer inspected the mod anew, or `undefined`. */
function findSecondInspection(context: CaseContext): object | undefined {
  const inspections = findRequests(context, "mods.inspect");
  return inspections[1];
}

export async function showsStoredMod(context: CaseContext): Promise<void> {
  await mountAsListedMod(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });

  const section = await context.waitFor(
    findSection.bind(undefined, context, "Where it comes from"),
  );
  context.expect(section.textContent).toContain("listed_mod");
  context.expect(section.textContent).toContain("mod_conf.yaml");
  const times = section.querySelectorAll("time");
  context.expect(times[0]?.dateTime).toBe(STORED_PROVENANCE.addedAt);
  context.expect(times[1]?.dateTime).toBe(STORED_PROVENANCE.updatedAt);
  context.expect(findButton(context, "Update from folder…")).toBeTruthy();
  context.expect(findButton(context, "Update from file…")).toBe(null);
  context.expect(findButton(context, "Export")).toBeTruthy();
  context
    .expect(findButton(context, "Remove")?.getAttribute("data-tes-variant"))
    .toBe("destructive");
}

export async function showsRemoteMod(context: CaseContext): Promise<void> {
  await mountAsListedMod(context, { provenance: REMOTE_PROVENANCE });

  const section = await context.waitFor(
    findSection.bind(undefined, context, "Where it comes from"),
  );
  context.expect(section.textContent).toContain("You added it by URL on ");
  context.expect(findButton(context, "Update from folder…")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBeTruthy();
}

export async function showsNothingForInstanceMod(
  context: CaseContext,
): Promise<void> {
  await mountAsListedMod(context, {});

  context.expect(findSection(context, "Where it comes from")).toBe(null);
  context.expect(findButton(context, "Update from folder…")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Remove")).toBe(null);
}

export async function removesStoredMod(context: CaseContext): Promise<void> {
  await mountAsListedMod(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });
  context.answer("userCatalog.remove", true);

  findButton(context, "Remove")?.click();

  const removeRequest = (await context.waitFor(
    findSettled.bind(undefined, context, "userCatalog.remove"),
  )) as { params: unknown };
  context.expect(removeRequest.params).toEqual({
    kind: "mod",
    entry: readShownModSource(),
  });
  context
    .expect(await context.waitFor(readStatusText.bind(undefined, context)))
    .toBe("The mod was removed from your catalog.");
  context.expect(findButton(context, "Remove")).toBe(null);
  context.expect(findButton(context, "Export")).toBe(null);
  context.expect(findButton(context, "Update from folder…")).toBe(null);
}

export async function inspectsUpdatedMod(context: CaseContext): Promise<void> {
  await mountAsListedMod(context, {
    place: "browser",
    provenance: STORED_PROVENANCE,
  });
  context.answer("userCatalog.update", true);

  findButton(context, "Update from folder…")?.click();

  const updateRequest = (await context.waitFor(
    findSettled.bind(undefined, context, "userCatalog.update"),
  )) as { params: unknown };
  context.expect(updateRequest.params).toEqual({
    kind: "mod",
    entry: readShownModSource(),
  });
  await context.waitFor(findSecondInspection.bind(undefined, context));
  context
    .expect(context.root.querySelector("h1")?.textContent)
    .toBe("Listed Mod");
}
