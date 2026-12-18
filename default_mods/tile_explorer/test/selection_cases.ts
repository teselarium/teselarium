import type { CaseContext, CaseRequest } from "../../mod_api.d.ts";
import {
  ADDED_PROVENANCE,
  BOOKS_LOCATION,
  COLUMNS,
  findButtonByText,
  findRow,
  LAUREATES_LOCATION,
  listRequests,
  mountWithBooks,
  mountWithCatalog,
  NOTES_LOCATION,
  readCell,
  readTilePath,
  typeSearch,
} from "./case_helpers.ts";

/** The address a case answers `userCatalog.save` with: a fixture, which nothing opens. */
const SAVED_FIXTURE_ADDRESS =
  "teselarium-browser:///fixture/favourite_laureates.yaml";

/** A fixture's address, resolved against the app's address, as the explorer reads it. */
function resolveFixture(reference: string): string {
  return new URL(reference, document.baseURI).href;
}

/** The checkbox of the row labeled `label`, in the selection column. */
function findCheckbox(context: CaseContext, label: string): HTMLInputElement {
  const checkbox = readCell(
    findRow(context, label),
    COLUMNS.selection,
  ).querySelector<HTMLInputElement>('input[type="checkbox"]');
  if (checkbox === null) {
    throw new Error(`The row "${label}" has no checkbox.`);
  }
  return checkbox;
}

function findHeaderCheckbox(context: CaseContext): HTMLInputElement {
  const checkbox = context.root.querySelector<HTMLInputElement>(
    'thead input[aria-label="Select all shown"]',
  );
  if (checkbox === null) {
    throw new Error('The table has no "Select all shown" checkbox.');
  }
  return checkbox;
}

/** The action bar's count, or `null` while no tile is selected. */
function readSelectionCount(context: CaseContext): string | null {
  const count = context.root.querySelector(
    '[data-tes-part="action-bar"] > output',
  );
  return count?.textContent ?? null;
}

function findSettledRequest(
  context: CaseContext,
  method: string,
): CaseRequest | undefined {
  const [request] = listRequests(context, method);
  if (request === undefined || !("result" in request || "error" in request)) {
    return undefined;
  }
  return request;
}

export async function keepsSelectionAcrossSearches(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);
  context
    .expect(findCheckbox(context, "Kallocain").getAttribute("aria-label"))
    .toBe("Select Kallocain");

  findCheckbox(context, "Kallocain").click();
  typeSearch(context, "We");
  findCheckbox(context, "We").click();

  context.expect(readSelectionCount(context)).toBe("2 tiles selected");
  typeSearch(context, "");
  context.expect(findCheckbox(context, "Kallocain").checked).toBe(true);
  context
    .expect(findRow(context, "Kallocain").hasAttribute("data-selected"))
    .toBe(true);
}

export async function selectsAllShown(context: CaseContext): Promise<void> {
  await mountWithBooks(context);
  typeSearch(context, "Kallocain");

  findHeaderCheckbox(context).click();

  context.expect(readSelectionCount(context)).toBe("1 tile selected");
  typeSearch(context, "");
  context.expect(findCheckbox(context, "Human Acts").checked).toBe(false);
  context.expect(findHeaderCheckbox(context).indeterminate).toBe(true);
  findHeaderCheckbox(context).click();
  context.expect(readSelectionCount(context)).toBe("4 tiles selected");
  findHeaderCheckbox(context).click();
  context.expect(readSelectionCount(context)).toBe(null);
}

export async function makesCollectionFromThreeTiles(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);
  for (const label of ["Kallocain", "Human Acts", "We"]) {
    findCheckbox(context, label).click();
  }
  context.answer("userCatalog.save", SAVED_FIXTURE_ADDRESS);
  context.answer("mods.open", null);

  findButtonByText(context, "New collection…").click();
  const title = context.root.querySelector<HTMLInputElement>(
    '[data-tes-part="action-bar"] input[name="title"]',
  );
  if (title === null) {
    throw new Error("The action bar asks for no title.");
  }
  title.value = "Favourite laureates";
  findButtonByText(context, "Create").click();

  const open = await context.waitFor(
    findSettledRequest.bind(undefined, context, "mods.open"),
  );
  const [draft] = listRequests(context, "collections.draft");
  context.expect(draft.params).toEqual({ mode: "new" });
  const [edit] = listRequests(context, "collections.edit");
  context.expect(edit.params.edits).toEqual({
    title: "Favourite laureates",
    tiles: [
      resolveFixture(`.${readTilePath("kallocain.md")}`),
      resolveFixture(`.${readTilePath("human_acts.md")}`),
      resolveFixture(`.${readTilePath("we.md")}`),
    ],
  });
  const [save] = listRequests(context, "userCatalog.save");
  context.expect(save.params.kind).toBe("collection");
  context.expect(save.params.entry).toBe(undefined);
  context.expect(open.params).toEqual({
    mod: "collection_viewer",
    params: { target: SAVED_FIXTURE_ADDRESS },
  });
  context.expect(readSelectionCount(context)).toBe(null);
}

export async function offersStoredCollections(
  context: CaseContext,
): Promise<void> {
  // A case's fixtures are not stored in a browser, so the engine would refuse
  // to edit them: the end-to-end test adds tiles to a stored collection.
  await mountWithCatalog(context, {
    collections: [
      {
        source: resolveFixture(LAUREATES_LOCATION),
        place: "browser",
        provenance: ADDED_PROVENANCE,
      },
      { source: BOOKS_LOCATION },
    ],
    tiles: [{ source: NOTES_LOCATION, provenance: ADDED_PROVENANCE }],
  });
  findCheckbox(context, "We").click();

  findButtonByText(context, "Add to collection…").click();

  const select = context.root.querySelector<HTMLSelectElement>(
    '[data-tes-part="action-bar"] select[name="collection"]',
  );
  const titles: string[] = [];
  for (const option of select?.options ?? []) {
    titles.push(option.textContent ?? "");
  }
  context.expect(titles).toEqual(["Laureates"]);
  context.expect(findButtonByText(context, "Add")).toBeTruthy();
}

export async function saysNoStoredCollection(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);
  findCheckbox(context, "We").click();

  findButtonByText(context, "Add to collection…").click();

  const bar = context.root.querySelector('[data-tes-part="action-bar"]');
  context
    .expect(bar?.querySelector('[role="status"]')?.textContent)
    .toBe("You have no collection of your own yet.");
  context.expect(findButtonByText(context, "New collection…")).toBeTruthy();
  context.expect(listRequests(context, "collections.draft")).toEqual([]);
}
