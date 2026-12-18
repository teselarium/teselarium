import type { CaseContext, CaseRequest } from "../../mod_api.d.ts";
import {
  FIXTURE_REFERENCES,
  findElement,
  findRequests,
  mountWithTarget,
} from "./case_helpers.ts";

/** How long edit mode's validation may take: its half-second pause, then the request. */
const VALIDATION_TIMEOUT_MS = 6000;

/** The address a case answers `userCatalog.save` with: a fixture, which nothing opens. */
const SAVED_FIXTURE_ADDRESS =
  "teselarium-browser:///fixture/shown_collection_copy.yaml";

const PICKER_COLLECTION =
  "./default_mods/collection_viewer/fixtures/picker_collection.yaml";

/** A fixture's address, resolved against the app's address, as the viewer reads it. */
function resolveFixture(reference: string): string {
  return new URL(reference, document.baseURI).href;
}

function readShownSource(): string {
  return resolveFixture(FIXTURE_REFERENCES.shownCollection);
}

/** The resolved address of a tile of the fixtures' `tiles/` folder. */
function resolveFixtureTile(fileName: string): string {
  return resolveFixture(
    `./default_mods/collection_viewer/fixtures/tiles/${fileName}`,
  );
}

function mountInMode(context: CaseContext, mode: string): Promise<void> {
  return context.mount({
    params: { target: FIXTURE_REFERENCES.shownCollection, mode },
  });
}

function findButton(
  context: CaseContext,
  text: string,
): HTMLButtonElement | null {
  for (const button of context.root.querySelectorAll("button")) {
    if (button.textContent === text) {
      return button;
    }
  }
  return null;
}

function findNamedButton(
  context: CaseContext,
  name: string,
): HTMLButtonElement | null {
  return context.root.querySelector<HTMLButtonElement>(
    `button[aria-label="${name}"]`,
  );
}

function clickButton(context: CaseContext, text: string): void {
  const button = findButton(context, text);
  if (button === null) {
    throw new Error(`The viewer has no "${text}" button.`);
  }
  button.click();
}

function findSettledRequest(
  context: CaseContext,
  method: string,
  index = 0,
): CaseRequest | undefined {
  const request = findRequests(context, method)[index];
  if (request === undefined || !("result" in request || "error" in request)) {
    return undefined;
  }
  return request;
}

function readTextarea(context: CaseContext): HTMLTextAreaElement {
  return findElement(
    context,
    'textarea[name="content"]',
  ) as HTMLTextAreaElement;
}

function findTitleInput(context: CaseContext): HTMLInputElement | null {
  return context.root.querySelector<HTMLInputElement>(
    '#draft-form input[name="title"]',
  );
}

/** The labels of the form's tiles, in their order. */
function listFormLabels(context: CaseContext): string[] {
  const labels: string[] = [];
  for (const cell of context.root.querySelectorAll(
    "#draft-form tbody > tr > td:first-child",
  )) {
    labels.push(cell.textContent ?? "");
  }
  return labels;
}

function hasFormTiles(context: CaseContext, count: number): boolean {
  return listFormLabels(context).length === count;
}

function hasDraftText(context: CaseContext, text: string): boolean {
  return readTextarea(context).value.includes(text);
}

function lacksDraftText(context: CaseContext, text: string): boolean {
  return !readTextarea(context).value.includes(text);
}

/** The labels of the shown collection's tiles once `tiles.inspect` read them, in entry order. */
const SHOWN_LABELS = [
  "Han Kang",
  "Bob Dylan",
  "Café",
  "Index A",
  "Index B",
  "Johannes V. Jensen",
  "Abdulrazak Gurnah",
];

function hasShownLabels(context: CaseContext): boolean {
  return listFormLabels(context).join("|") === SHOWN_LABELS.join("|");
}

/** Mounts edit mode for a copy of the shown collection, once its form lists its seven tiles by their titles. */
async function mountCopyForm(context: CaseContext): Promise<void> {
  await mountInMode(context, "copy");
  await context.waitFor(
    hasShownLabels.bind(undefined, context),
    VALIDATION_TIMEOUT_MS,
  );
}

export async function editsCopyOfInstanceCollection(
  context: CaseContext,
): Promise<void> {
  await mountWithTarget(context, FIXTURE_REFERENCES.shownCollection);
  const editButton = await context.waitFor(
    findButton.bind(undefined, context, "Edit a copy"),
  );
  context.expect(findButton(context, "Edit")).toBe(null);

  editButton.click();

  await context.waitFor(findTitleInput.bind(undefined, context));
  context
    .expect(findElement(context, "h1").textContent)
    .toBe('Copy of "Shown collection"');
  const text = readTextarea(context).value;
  context
    .expect(text)
    .toContain(`- url: "${resolveFixtureTile("2024__han_kang.md")}"`);
  context.expect(text).not.toContain("path:");
  const [draft] = findRequests(context, "collections.draft");
  context
    .expect(draft.params)
    .toEqual({ mode: "copy", collection: readShownSource() });
}

export async function refusesEditOfRemoteCollection(
  context: CaseContext,
): Promise<void> {
  context.answer("catalog.list", {
    collections: [
      {
        source: readShownSource(),
        place: "remote",
        provenance: {
          folder: null,
          path: null,
          addedAt: "2026-11-20T11:00:00.000Z",
          updatedAt: null,
        },
      },
    ],
  });

  await mountInMode(context, "edit");

  context
    .expect(context.root.querySelector('[role="alert"]')?.textContent)
    .toBe(
      'Only collections stored in this browser can be edited. Use "Edit a copy" to save a copy of your own.',
    );
  context.expect(findButton(context, "Edit a copy")).toBeTruthy();
  context
    .expect(findElement(context, "article h1").textContent)
    .toBe("Shown collection");
  context.expect(findRequests(context, "collections.draft")).toEqual([]);
}

function findHistoryButton(context: CaseContext): HTMLButtonElement | null {
  return findButton(context, "History…");
}

function hasSecondInspection(context: CaseContext): boolean {
  return findSettledRequest(context, "collections.inspect", 1) !== undefined;
}

export async function showsHistoryOfStoredCollection(
  context: CaseContext,
): Promise<void> {
  context.answer("catalog.list", {
    collections: [
      {
        source: readShownSource(),
        place: "browser",
        provenance: {
          folder: "laureates",
          path: "collection.yaml",
          addedAt: "2026-11-20T10:00:00.000Z",
          updatedAt: "2026-11-21T10:00:00.000Z",
          changedSinceExport: true,
        },
      },
    ],
  });
  context.answer("userCatalog.history", true);
  await mountWithTarget(context, FIXTURE_REFERENCES.shownCollection);
  const historyButton = await context.waitFor(
    findHistoryButton.bind(undefined, context),
  );
  context
    .expect(context.root.querySelector("section")?.textContent)
    .toContain("Unexported changes");

  historyButton.click();

  await context.waitFor(hasSecondInspection.bind(undefined, context));
  const [history] = findRequests(context, "userCatalog.history");
  context
    .expect(history.params)
    .toEqual({ kind: "collection", entry: readShownSource() });
}

export async function removesTileInForm(context: CaseContext): Promise<void> {
  await mountCopyForm(context);
  const before = readTextarea(context).value;
  const dylan = `    - url: "${resolveFixtureTile("2016__bob_dylan.md")}"\n`;
  const removeButton = findNamedButton(context, "Remove Bob Dylan");
  context.expect(removeButton).toBeTruthy();

  removeButton?.click();

  await context.waitFor(
    lacksDraftText.bind(undefined, context, "bob_dylan"),
    VALIDATION_TIMEOUT_MS,
  );
  context.expect(readTextarea(context).value).toBe(before.replace(dylan, ""));
  context.expect(listFormLabels(context)).not.toContain("Bob Dylan");
}

export async function movesTileWithKeyboard(
  context: CaseContext,
): Promise<void> {
  await mountCopyForm(context);
  const moveUp = findNamedButton(context, "Move Café up");
  if (moveUp === null) {
    throw new Error('The form has no "Move Café up" button.');
  }

  moveUp.click();

  context
    .expect(listFormLabels(context).slice(0, 3))
    .toEqual(["Han Kang", "Café", "Bob Dylan"]);
  context.expect(moveUp.getAttribute("aria-label")).toBe("Move Café up");
  await context.waitFor(
    findSettledRequest.bind(undefined, context, "collections.edit"),
  );
  const text = readTextarea(context).value;
  context
    .expect(text.indexOf("caf%C3%A9.md") < text.indexOf("bob_dylan"))
    .toBe(true);
}

/** Types `text` in the YAML tab, as the user does. */
function typeYaml(context: CaseContext, text: string): void {
  clickButton(context, "YAML");
  const textarea = readTextarea(context);
  textarea.value = text;
  textarea.dispatchEvent(new Event("input", { bubbles: true }));
}

function findLineProblem(context: CaseContext): string | null {
  const problems = context.root.querySelector('ul[aria-label="Problems"]');
  const text = problems?.textContent ?? "";
  return text.includes("Line 3") ? text : null;
}

export async function showsBrokenYaml(context: CaseContext): Promise<void> {
  await mountCopyForm(context);

  typeYaml(context, 'collection:\n  title: "Broken"\n\ttiles: []\n');

  await context.waitFor(
    findLineProblem.bind(undefined, context),
    VALIDATION_TIMEOUT_MS,
  );
  const formTab = findElement(context, "#draft-form-tab") as HTMLButtonElement;
  context.expect(formTab.disabled).toBe(true);
  context
    .expect(findElement(context, '[role="tablist"] + div').textContent)
    .toContain("The form is unavailable until the YAML can be read: Line 3");
}

function findPickerCheckbox(
  context: CaseContext,
  label: string,
): HTMLInputElement | null {
  return context.root.querySelector<HTMLInputElement>(
    `input[aria-label="Select ${label}"]`,
  );
}

export async function addsTwoTiles(context: CaseContext): Promise<void> {
  context.answer("catalog.list", {
    collections: [{ source: PICKER_COLLECTION }],
  });
  await mountCopyForm(context);

  clickButton(context, "Add tiles…");
  const search = findElement(
    context,
    '[data-tes-part="tile-finder"] input[type="search"]',
  ) as HTMLInputElement;
  await context.waitFor(
    findPickerCheckbox.bind(undefined, context, "Kangaroo Island"),
    VALIDATION_TIMEOUT_MS,
  );
  search.value = "kang";
  search.dispatchEvent(new Event("input", { bubbles: true }));
  const listed = findPickerCheckbox(context, "Han Kang");
  context.expect(listed?.checked).toBe(true);
  context.expect(listed?.disabled).toBe(true);
  findPickerCheckbox(context, "Kangchenjunga")?.click();
  findPickerCheckbox(context, "Kangaroo Island")?.click();
  clickButton(context, "Add");

  await context.waitFor(
    hasDraftText.bind(undefined, context, "kangaroo_island"),
    VALIDATION_TIMEOUT_MS,
  );
  context
    .expect(listFormLabels(context).slice(-2))
    .toEqual(["Kangchenjunga", "Kangaroo Island"]);
  context
    .expect(readTextarea(context).value)
    .toContain(
      `    - url: "${resolveFixtureTile("kangchenjunga.md")}"\n    - url: "${resolveFixtureTile("kangaroo_island.md")}"\n`,
    );
}

async function readKeptDraft(context: CaseContext): Promise<string | null> {
  const kept = await context.storage.get(`draft:copy:${readShownSource()}`);
  return typeof kept === "string" && !kept.includes("bob_dylan") ? kept : null;
}

export async function keepsDraftBackAndForth(
  context: CaseContext,
): Promise<void> {
  await mountCopyForm(context);

  findNamedButton(context, "Remove Bob Dylan")?.click();

  const kept = await context.waitFor(
    readKeptDraft.bind(undefined, context),
    VALIDATION_TIMEOUT_MS,
  );
  context.expect(kept).toBe(readTextarea(context).value);
}

export async function restoresKeptDraft(context: CaseContext): Promise<void> {
  const kept = `collection:\n  title: "Kept"\n  tiles:\n    - url: "${resolveFixtureTile("2024__han_kang.md")}"\n`;
  await context.storage.set(`draft:copy:${readShownSource()}`, kept);
  await mountInMode(context, "copy");
  const restoreButton = await context.waitFor(
    findButton.bind(undefined, context, "Restore draft"),
  );

  restoreButton.click();

  await context.waitFor(
    hasFormTiles.bind(undefined, context, 1),
    VALIDATION_TIMEOUT_MS,
  );
  context.expect(readTextarea(context).value).toBe(kept);
  context.expect(findTitleInput(context)?.value).toBe("Kept");
}

export async function savesCopy(context: CaseContext): Promise<void> {
  await mountCopyForm(context);
  context.answer("userCatalog.save", SAVED_FIXTURE_ADDRESS);
  context.answer("mods.open", null);

  clickButton(context, "Save");

  const open = await context.waitFor(
    findSettledRequest.bind(undefined, context, "mods.open"),
  );
  const [save] = findRequests(context, "userCatalog.save");
  context.expect(save.params).toEqual({
    kind: "collection",
    content: readTextarea(context).value,
    copiedFrom: readShownSource(),
  });
  context.expect(open.params.params).toEqual({ target: SAVED_FIXTURE_ADDRESS });
  context.expect(open.params.replace).toBe(true);
}
