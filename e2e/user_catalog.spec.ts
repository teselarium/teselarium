import { readFile } from "node:fs/promises";
import { expect, test } from "./instance_content_guard.ts";
import { strFromU8, unzipSync } from "fflate";
import type { Frame, Locator, Page, Request } from "@playwright/test";
import { pickNamedFolder } from "./folder_picks.ts";
import type { FolderFiles } from "./folder_picks.ts";
import { SMALL_PHONE_VIEWPORT } from "./layout_probes.ts";
import {
  answerSiteConsent,
  buildProbeFiles,
  COVER_HOST,
  expectNoIssues,
  findModFrame,
  readProbeAnswers,
  readProbeContext,
  requestFromProbe,
  expectMessages,
  ICON_SVG,
  routeCovers,
  serveAppOriginMod,
  showAssetNextToMod,
  showImage,
  showModAsset,
  siteConsentDialog,
  stageBar,
  startProbeRequests,
  waitForProbe,
} from "./mod_routes.ts";
import type { ProbeAnswer } from "./mod_routes.ts";
import { MINIMUM_TEXT_CONTRAST, readContrastRatio } from "./theme_probes.ts";
import {
  buildRemoteSeedEntry,
  buildStoredSeedEntry,
  seedUserCatalog,
} from "./user_catalog_seeds.ts";
import {
  serveTestCatalog,
  TILES_COLLECTION_REFERENCE,
  TILES_COLLECTION_RUN_HASH,
  TILES_MOD_REFERENCE,
} from "./test_mods.ts";

const PROBE_LINK = "/#/run?mod=./test-mods/probe/";

/** The folder name the folder imports use. */
const FOLDER_NAME = "my-mosaics";

/** The smallest size a touch target of the dialogs may have. */
const MINIMUM_TARGET_SIZE = 32;

interface CatalogMosaic {
  source: string;
  listedBy: string;
  place: string;
}

interface CatalogAnswer {
  mosaics: CatalogMosaic[];
  collections: CatalogMosaic[];
}

/** A mosaic file of the probe mod, on the app's origin, so it opens without asking. */
function writeProbeMosaic(page: Page, title: string): string {
  const modAddress = new URL("/test-mods/probe/", page.url()).href;
  const text = [
    "mosaic:",
    `  title: "${title}"`,
    `  mod: "${modAddress}"`,
    "",
  ].join("\n");
  return text;
}

const STORED_ITEMS_TITLE = "Three items, my copy";

/** A mosaic file of the tiles mod with Three items, both on the app's origin. */
function writeTilesItemsMosaic(page: Page, title: string): string {
  const text = [
    "mosaic:",
    `  title: "${title}"`,
    `  mod: "${new URL(TILES_MOD_REFERENCE, page.url()).href}"`,
    `  collection: "${new URL(TILES_COLLECTION_REFERENCE, page.url()).href}"`,
    "",
  ].join("\n");
  return text;
}

async function openProbe(page: Page): Promise<Frame> {
  await serveAppOriginMod(page, buildProbeFiles("probe"));
  await page.goto(PROBE_LINK);
  const frame = await findModFrame(page, "probe");
  await waitForProbe(frame);
  return frame;
}

/** Sends one request from the probe without waiting for its answer. */
async function ask(
  frame: Frame,
  method: string,
  params: object = {},
): Promise<void> {
  await frame.evaluate(startProbeRequests, [[method, params]]);
}

async function readAnswer(frame: Frame): Promise<ProbeAnswer> {
  const [answer] = await frame.evaluate(readProbeAnswers);
  return answer;
}

function catalogDialog(page: Page): Locator {
  return page.locator("dialog[open]");
}

async function listUserMosaics(frame: Frame): Promise<CatalogMosaic[]> {
  const answer = await frame.evaluate(requestFromProbe, ["catalog.list", {}]);
  const catalog = answer.result as CatalogAnswer;
  const userMosaics: CatalogMosaic[] = [];
  for (const mosaic of catalog.mosaics) {
    if (mosaic.listedBy === "user") {
      userMosaics.push(mosaic);
    }
  }
  return userMosaics;
}

/** Picks a folder named `FOLDER_NAME` holding `files` in the folder input. */
async function pickFolder(input: Locator, files: FolderFiles): Promise<void> {
  await pickNamedFolder(input, FOLDER_NAME, files);
}

/** Imports `folder` through the visible probe's `userCatalog.import`, checking every new and changed file. */
async function importFolder(
  page: Page,
  frame: Frame,
  folder: FolderFiles,
): Promise<void> {
  await ask(frame, "userCatalog.import");
  const dialog = catalogDialog(page);
  await pickFolder(dialog.getByLabel("Folder to import"), folder);
  await expect(
    dialog.getByRole("list", { name: "Picked files" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Import" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await readAnswer(frame)).toEqual({ result: true });
}

function buildPickedPayloads(
  page: Page,
  count: number,
): { name: string; mimeType: string; buffer: Buffer }[] {
  const payloads: { name: string; mimeType: string; buffer: Buffer }[] = [];
  for (let index = 1; index <= count; index += 1) {
    payloads.push({
      name: `mosaic_with_a_rather_long_name_${index}.yaml`,
      mimeType: "application/yaml",
      buffer: Buffer.from(writeProbeMosaic(page, `Mosaic ${index}`)),
    });
  }
  return payloads;
}

interface DialogLayout {
  dialogWidth: number;
  scrollsSideways: boolean;
  listScrolls: boolean;
  smallestTarget: number;
}

/** Runs in the page: the open dialog's width, whether it or its list scrolls, and its smallest button or checkbox. */
function readDialogLayout(): DialogLayout {
  const dialog = document.querySelector("dialog[open]");
  const list = dialog?.querySelector("[data-review-list]");
  if (
    dialog === null ||
    dialog === undefined ||
    list === null ||
    list === undefined
  ) {
    throw new Error("Expected an open dialog with a review list");
  }
  let smallestTarget = Number.POSITIVE_INFINITY;
  for (const target of dialog.querySelectorAll("button")) {
    const box = target.getBoundingClientRect();
    smallestTarget = Math.min(smallestTarget, box.width, box.height);
  }
  const layout: DialogLayout = {
    dialogWidth: dialog.getBoundingClientRect().width,
    scrollsSideways: dialog.scrollWidth > dialog.clientWidth,
    listScrolls: list.scrollHeight > list.clientHeight,
    smallestTarget,
  };
  return layout;
}

interface BadgeColors {
  variant: string | null;
  color: string;
  fill: string;
}

/** Runs in the page: each status badge's variant, text color, and the dialog's fill behind it. */
function readBadgeColors(): Record<string, BadgeColors> {
  const dialog = document.querySelector("dialog[open]");
  if (dialog === null) {
    throw new Error("Expected an open dialog");
  }
  const fill = getComputedStyle(dialog).backgroundColor;
  const colors: Record<string, BadgeColors> = {};
  for (const badge of dialog.querySelectorAll(
    "[data-review-row] [data-slot=badge]",
  )) {
    colors[badge.textContent ?? ""] = {
      variant: badge.getAttribute("data-variant"),
      color: getComputedStyle(badge).color,
      fill,
    };
  }
  return colors;
}

const EXPECTED_VARIANTS: Record<string, string> = {
  New: "success",
  Changed: "warning",
  Unchanged: "outline",
  "Not a mosaic": "destructive",
  "Not a collection": "destructive",
  "Not a tile": "destructive",
  "Not a mod": "destructive",
  "Not in the folder": "outline",
};

/** The lowest contrast of the status badges' text with their fill. */
function readLowestContrast(colors: Record<string, BadgeColors>): number {
  let lowest = Number.POSITIVE_INFINITY;
  for (const badge of Object.values(colors)) {
    lowest = Math.min(lowest, readContrastRatio(badge.color, badge.fill));
  }
  return lowest;
}

async function readBadgeContrast(page: Page): Promise<number> {
  return readLowestContrast(await page.evaluate(readBadgeColors));
}

/**
 * Checks each status badge's variant, and that its text has a contrast of at
 * least 4.5:1 with its fill. Badges animate their color, so the contrast is
 * read until the colors of a color scheme change settle.
 */
async function expectBadgeColors(page: Page): Promise<void> {
  const colors = await page.evaluate(readBadgeColors);
  expect(Object.keys(colors).sort()).toEqual(
    Object.keys(EXPECTED_VARIANTS).sort(),
  );
  for (const [label, badge] of Object.entries(colors)) {
    expect(badge.variant).toBe(EXPECTED_VARIANTS[label]);
  }
  await expect
    .poll(readBadgeContrast.bind(undefined, page))
    .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
}

function isPoets(mosaic: CatalogMosaic): boolean {
  return mosaic.source.endsWith("/poets.yaml");
}

/** A host whose `show` line the drafts of these tests declare. */
const PORTRAITS_HOST = "https://upload.wikimedia.org";

/** A probe mosaic, as `writeProbeMosaic`, with extra lines of its `mosaic` mapping. */
function writeProbeDraft(page: Page, title: string, lines: string[]): string {
  const text = writeProbeMosaic(page, title) + lines.join("\n") + "\n";
  return text;
}

/** The show lines of a draft, one per host, each with a long reason so the lists wrap on a phone. */
function buildShowLines(hosts: string[]): string[] {
  const lines = ["  permissions:", "    show:"];
  for (const host of hosts) {
    lines.push(`      - host: "${host}"`);
    lines.push(
      '        reason: "Shows the pictures of the tiles, which this test makes rather long on purpose"',
    );
  }
  return lines;
}

/**
 * Saves `content` through the visible probe's `userCatalog.save`, for the
 * stored `entry` or as a new mosaic, pressing "Save" in the confirmation.
 * Resolves with the saved address.
 */
async function saveDraft(
  page: Page,
  frame: Frame,
  content: string,
  params: { entry?: string; copiedFrom?: string } = {},
): Promise<string> {
  await ask(frame, "userCatalog.save", { kind: "mosaic", content, ...params });
  const dialog = catalogDialog(page);
  await expect(
    dialog.getByRole("heading", { name: "Save mosaic" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toHaveCount(0);
  const answer = await readAnswer(frame);
  expect(typeof answer.result).toBe("string");
  return answer.result as string;
}

/** Runs in the page: the open dialog's width, whether it or the list at `selector` scrolls, and its smallest button. */
function readListDialogLayout(selector: string): DialogLayout {
  const dialog = document.querySelector("dialog[open]");
  const list = dialog?.querySelector(selector);
  if (
    dialog === null ||
    dialog === undefined ||
    list === null ||
    list === undefined
  ) {
    throw new Error(`Expected an open dialog with ${selector}`);
  }
  let smallestTarget = Number.POSITIVE_INFINITY;
  for (const target of dialog.querySelectorAll("button")) {
    const box = target.getBoundingClientRect();
    smallestTarget = Math.min(smallestTarget, box.width, box.height);
  }
  const layout: DialogLayout = {
    dialogWidth: dialog.getBoundingClientRect().width,
    scrollsSideways: dialog.scrollWidth > dialog.clientWidth,
    listScrolls: list.scrollHeight > list.clientHeight,
    smallestTarget,
  };
  return layout;
}

/** Runs in the page: the text color of each badge `selector` finds in the open dialog, by text, and the dialog's fill. */
function readDialogBadgeColors(selector: string): Record<string, BadgeColors> {
  const dialog = document.querySelector("dialog[open]");
  if (dialog === null) {
    throw new Error("Expected an open dialog");
  }
  const fill = getComputedStyle(dialog).backgroundColor;
  const colors: Record<string, BadgeColors> = {};
  for (const badge of dialog.querySelectorAll(selector)) {
    colors[badge.textContent ?? ""] = {
      variant: badge.getAttribute("data-variant"),
      color: getComputedStyle(badge).color,
      fill,
    };
  }
  return colors;
}

async function readSelectedContrast(
  page: Page,
  selector: string,
): Promise<number> {
  return readLowestContrast(
    await page.evaluate(readDialogBadgeColors, selector),
  );
}

/** Checks the variants of the badges `selector` finds, and their contrast in the current color scheme. */
async function expectDialogBadges(
  page: Page,
  selector: string,
  variants: Record<string, string>,
): Promise<void> {
  const colors = await page.evaluate(readDialogBadgeColors, selector);
  for (const [label, variant] of Object.entries(variants)) {
    expect(colors[label]?.variant).toBe(variant);
  }
  await expect
    .poll(readSelectedContrast.bind(undefined, page, selector))
    .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
}

async function switchToDarkScheme(page: Page): Promise<void> {
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute(
    "data-tes-color-scheme",
    "dark",
  );
}

/** Runs in a page of the app's origin, before the app: a version 1 database holding one stored mosaic. */
async function writeVersionOneDatabase(entry: {
  address: string;
  text: string;
  addedAt: string;
}): Promise<void> {
  const database = await new Promise<IDBDatabase>(function openDatabase(
    resolve,
    reject,
  ): void {
    const request = indexedDB.open("teselarium", 1);
    request.onupgradeneeded = function createStores(): void {
      request.result.createObjectStore("files", { keyPath: "address" });
      request.result.createObjectStore("user-catalog");
    };
    request.onsuccess = function giveDatabase(): void {
      resolve(request.result);
    };
    request.onerror = function failOpening(): void {
      reject(request.error);
    };
  });
  const transaction = database.transaction(
    ["files", "user-catalog"],
    "readwrite",
  );
  transaction
    .objectStore("files")
    .put({ address: entry.address, text: entry.text });
  transaction.objectStore("user-catalog").put(
    {
      position: 0,
      entry: {
        address: entry.address,
        place: "browser",
        root: "r1",
        provenance: {
          folder: null,
          path: "nobel_map.yaml",
          addedAt: entry.addedAt,
          updatedAt: null,
        },
      },
    },
    entry.address,
  );
  await new Promise<void>(function commit(resolve, reject): void {
    transaction.oncomplete = function finish(): void {
      resolve();
    };
    transaction.onerror = function fail(): void {
      reject(transaction.error);
    };
  });
  database.close();
}

test.describe("User catalog dialogs on a phone", function describePhone(): void {
  test("Review on a phone", async function laysOutReview({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    await ask(frame, "userCatalog.import");
    const dialog = catalogDialog(page);

    await dialog
      .getByLabel("Files to import")
      .setInputFiles(buildPickedPayloads(page, 12));

    const list = dialog.getByRole("list", { name: "Picked files" });
    await expect(list.getByRole("listitem")).toHaveCount(12);
    const layout = await page.evaluate(readDialogLayout);
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.listScrolls).toBe(true);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    await expect(
      dialog.getByRole("button", { name: "Import" }),
    ).toBeInViewport();
    await expect(
      dialog.getByRole("button", { name: "Cancel" }),
    ).toBeInViewport();
    const checkbox = list.getByRole("checkbox").first();
    const checkboxBox = await checkbox.boundingBox();
    expect(checkboxBox?.width).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    expect(checkboxBox?.height).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
  });

  test("Review on a phone with every kind", async function laysOutEveryKind({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    await ask(frame, "userCatalog.import");
    const dialog = catalogDialog(page);
    const longTile =
      "tiles/a_rather_long_tile_name_that_has_to_wrap_on_a_narrow_phone_screen.md";

    await pickFolder(dialog.getByLabel("Folder to import"), {
      "nobel_map.yaml": writeProbeMosaic(page, "Nobel map"),
      "laureates/collection.yaml": [
        "collection:",
        '  title: "Laureates of a long and wordy collection title"',
        "  tiles:",
        `    - path: "./${longTile}"`,
        '    - path: "./tiles/broken.md"',
        '    - path: "./tiles/missing_tile_with_a_long_name_too.md"',
        "",
      ].join("\n"),
      [`laureates/${longTile}`]: '---\ntitle: "Long"\n---\n',
      "laureates/tiles/broken.md": "---\ntitle: [\n---\n",
      "notes_of_a_loose_tile_with_a_rather_long_file_name.md": "# Notes\n",
      "my_mod/mod_conf.yaml": 'mod:\n  title: "My mod"\n',
      "my_mod/README.md": "# My mod\n",
    });

    const list = dialog.getByRole("list", { name: "Picked files" });
    await expect(list.locator(":scope > li")).toHaveCount(4);
    await expect(list).toContainText("Lists 3 tiles: 1 new, 1 not a tile");
    await expect(
      list.getByRole("list", { name: "Tiles of laureates/collection.yaml" }),
    ).toContainText("Not a tile");
    const layout = await page.evaluate(
      readListDialogLayout,
      "[data-review-list]",
    );
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    for (const checkbox of await list.getByRole("checkbox").all()) {
      const box = await checkbox.boundingBox();
      expect(box?.width).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
      expect(box?.height).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    }
    await expect(
      dialog.getByRole("button", { name: "Import" }),
    ).toBeInViewport();
  });

  test("Long change list on a phone", async function laysOutSave({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    const draft = writeProbeDraft(page, "Eight changes", [
      '  description: "A new mosaic with eight changes to list."',
      ...buildShowLines([
        "https://a.example.org",
        "https://b.example.org",
        "https://c.example.org",
        "https://d.example.org",
        "https://e.example.org",
      ]),
    ]);

    await ask(frame, "userCatalog.save", { kind: "mosaic", content: draft });

    const dialog = catalogDialog(page);
    const list = dialog.getByRole("list", { name: "Changes" });
    await expect(list.getByRole("listitem")).toHaveCount(8);
    const layout = await page.evaluate(
      readListDialogLayout,
      "[data-save-changes]",
    );
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.listScrolls).toBe(true);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    await expect(dialog.getByRole("button", { name: "Save" })).toBeInViewport();
    await expect(
      dialog.getByRole("button", { name: "Cancel" }),
    ).toBeInViewport();
  });

  test("History on a phone", async function laysOutHistory({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    const address = await saveDraft(
      page,
      frame,
      writeProbeMosaic(
        page,
        "A mosaic with a rather long title, saved three times",
      ),
    );
    await saveDraft(page, frame, writeProbeMosaic(page, "Saved twice"), {
      entry: address,
    });
    await saveDraft(page, frame, writeProbeMosaic(page, "Saved three times"), {
      entry: address,
    });

    await ask(frame, "userCatalog.history", {
      kind: "mosaic",
      entry: address,
    });

    const dialog = catalogDialog(page);
    const list = dialog.getByRole("list", { name: "Versions" });
    await expect(list.getByRole("listitem")).toHaveCount(3);
    const layout = await page.evaluate(
      readListDialogLayout,
      "[data-history-list]",
    );
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    await expect(
      dialog.getByRole("button", { name: "Close" }),
    ).toBeInViewport();
  });

  test("Add dialog on a phone", async function laysOutAdd({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);

    await ask(frame, "userCatalog.add", {
      kind: "mosaic",
      entry: "https://mosaics.example.net/maps/a_long_path/to/laureates.yml",
    });

    const dialog = catalogDialog(page);
    const box = await dialog.boundingBox();
    expect(box?.width).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    const addBox = await dialog
      .getByRole("button", { name: "Add" })
      .boundingBox();
    expect(addBox?.height).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
  });
});

/** The number of loose tiles the laureates folder brings besides the one its collection lists. */
const LOOSE_TILE_COUNT = 20;

/** A folder with a collection listing `tiles/t1.md`, and that tile and twenty more, each with a long title. */
function buildLaureatesFolder(): FolderFiles {
  const folder: FolderFiles = {
    "laureates/collection.yaml":
      'collection:\n  title: "Laureates"\n  tiles:\n    - path: "./tiles/t1.md"\n',
  };
  for (let index = 1; index <= LOOSE_TILE_COUNT + 1; index += 1) {
    folder[`laureates/tiles/t${index}.md`] =
      `---\ntitle: "Laureate number ${index}, whose name is rather long for a phone"\n---\n`;
  }
  return folder;
}

/** The draft of the laureates collection that drops `t1.md` and lists the twenty others. */
function writeTwentyAddedDraft(): string {
  const lines = ["collection:", '  title: "Laureates"', "  tiles:"];
  for (let index = 2; index <= LOOSE_TILE_COUNT + 1; index += 1) {
    lines.push(`    - path: "./tiles/t${index}.md"`);
  }
  const text = `${lines.join("\n")}\n`;
  return text;
}

/** Imports the laureates folder and answers the stored collection's address. */
async function importLaureates(page: Page, frame: Frame): Promise<string> {
  await importFolder(page, frame, buildLaureatesFolder());
  const answer = await frame.evaluate(requestFromProbe, ["catalog.list", {}]);
  const catalog = answer.result as CatalogAnswer;
  for (const collection of catalog.collections) {
    if (collection.listedBy === "user") {
      return collection.source;
    }
  }
  throw new Error("Expected the laureates collection in the user catalog");
}

async function askCollectionSave(
  page: Page,
  frame: Frame,
  entry: string,
): Promise<Locator> {
  await ask(frame, "userCatalog.save", {
    kind: "collection",
    content: writeTwentyAddedDraft(),
    entry,
  });
  const dialog = catalogDialog(page);
  await expect(
    dialog.getByRole("heading", { name: "Save collection" }),
  ).toBeVisible();
  await expect(
    dialog.getByRole("list", { name: "Changes" }).locator("[data-tile-change]"),
  ).toHaveCount(LOOSE_TILE_COUNT + 1);
  return dialog;
}

test.describe("Collection editing dialogs", function describeCollectionDialogs(): void {
  test("Many tiles added on a phone", async function laysOutCollectionSave({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    const address = await importLaureates(page, frame);

    const dialog = await askCollectionSave(page, frame, address);

    const layout = await page.evaluate(
      readListDialogLayout,
      "[data-save-changes]",
    );
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.listScrolls).toBe(true);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    await expect(dialog.getByRole("button", { name: "Save" })).toBeInViewport();
    await expect(
      dialog.getByRole("button", { name: "Cancel" }),
    ).toBeInViewport();
  });

  test("Collection history on a phone", async function laysOutCollectionHistory({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await openProbe(page);
    const address = await importLaureates(page, frame);
    const dialog = await askCollectionSave(page, frame, address);
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog).toHaveCount(0);
    expect(await readAnswer(frame)).toEqual({ result: address });

    await ask(frame, "userCatalog.history", {
      kind: "collection",
      entry: address,
    });

    await expect(
      dialog.getByRole("heading", { name: "History of Laureates" }),
    ).toBeVisible();
    const list = dialog.getByRole("list", { name: "Versions" });
    await expect(list.getByRole("listitem")).toHaveCount(2);
    const layout = await page.evaluate(
      readListDialogLayout,
      "[data-history-list]",
    );
    expect(layout.dialogWidth).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.smallestTarget).toBeGreaterThanOrEqual(MINIMUM_TARGET_SIZE);
    await expect(
      dialog.getByRole("button", { name: "Close" }),
    ).toBeInViewport();
  });

  test("Badges in both schemes", async function checksTileBadges({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    const frame = await openProbe(page);
    const address = await importLaureates(page, frame);
    await askCollectionSave(page, frame, address);

    const selector = "[data-tile-change] [data-slot=badge]";
    const variants = { Added: "success", Removed: "outline" };
    await expectDialogBadges(page, selector, variants);
    await switchToDarkScheme(page);
    await expectDialogBadges(page, selector, variants);
  });
});

test.describe("User catalog dialog colors", function describeColors(): void {
  test("Statuses in both schemes", async function checksBadgeColors({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    const frame = await openProbe(page);
    await importFolder(page, frame, {
      "nobel_map.yaml": writeProbeMosaic(page, "Nobel map"),
      "same.yaml": writeProbeMosaic(page, "Same"),
      "old.yaml": writeProbeMosaic(page, "Old"),
    });
    await ask(frame, "userCatalog.import");
    const dialog = catalogDialog(page);

    await pickFolder(dialog.getByLabel("Folder to import"), {
      "nobel_map.yaml": writeProbeMosaic(page, "Nobel map 2"),
      "same.yaml": writeProbeMosaic(page, "Same"),
      "poets.yaml": writeProbeMosaic(page, "Poets"),
      "broken.yaml": "mosaic: {}\n",
      "broken_collection.yaml": "collection: {}\n",
      "broken_tile.md": "---\ntitle: [\n---\n",
      "my_mod/mod_conf.yaml": 'mod:\n  title: "My mod"\n',
    });
    await expect(
      dialog.getByRole("list", { name: "Picked files" }),
    ).toBeVisible();

    await expectBadgeColors(page);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute(
      "data-tes-color-scheme",
      "dark",
    );
    await expectBadgeColors(page);
  });
});

test.describe("Editing dialog colors", function describeEditingColors(): void {
  test("Added host in both schemes", async function checksHostBadge({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    const frame = await openProbe(page);

    await ask(frame, "userCatalog.save", {
      kind: "mosaic",
      content: writeProbeDraft(
        page,
        "Portraits",
        buildShowLines([PORTRAITS_HOST]),
      ),
    });
    await expect(
      catalogDialog(page).getByRole("list", { name: "Changes" }),
    ).toBeVisible();

    const selector = "[data-show-change] [data-slot=badge]";
    await expectDialogBadges(page, selector, { [PORTRAITS_HOST]: "warning" });
    await switchToDarkScheme(page);
    await expectDialogBadges(page, selector, { [PORTRAITS_HOST]: "warning" });
  });

  test("Changes here in both schemes", async function checksChangedHereBadges({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    const frame = await openProbe(page);
    const folder = {
      "mine.yaml": writeProbeMosaic(page, "Mine"),
      "both.yaml": writeProbeMosaic(page, "Both"),
    };
    await importFolder(page, frame, folder);
    for (const stored of await listUserMosaics(frame)) {
      const title = stored.source.endsWith("mine.yaml")
        ? "Mine, edited"
        : "Both, edited";
      await saveDraft(page, frame, writeProbeMosaic(page, title), {
        entry: stored.source,
      });
    }

    await ask(frame, "userCatalog.import");
    await pickFolder(catalogDialog(page).getByLabel("Folder to import"), {
      "mine.yaml": writeProbeMosaic(page, "Mine"),
      "both.yaml": writeProbeMosaic(page, "Both, in the file"),
    });
    await expect(
      catalogDialog(page).getByRole("list", { name: "Picked files" }),
    ).toBeVisible();

    const selector = "[data-review-row] [data-slot=badge]";
    const variants = {
      "Changed here only": "outline",
      "Changed here and in the file": "warning",
    };
    await expectDialogBadges(page, selector, variants);
    await switchToDarkScheme(page);
    await expectDialogBadges(page, selector, variants);
  });
});

/** Runs in the page: makes `webkitGetAsEntry` give a dropped folder holding one mosaic file, as a real folder drop does. */
function stubFolderEntries(folder: {
  name: string;
  fileName: string;
  text: string;
}): void {
  const fileEntry = {
    isFile: true,
    isDirectory: false,
    name: folder.fileName,
    file(resolve: (file: File) => void): void {
      resolve(new File([folder.text], folder.fileName));
    },
  };
  const folderEntry = {
    isFile: false,
    isDirectory: true,
    name: folder.name,
    createReader(): {
      readEntries: (resolve: (entries: unknown[]) => void) => void;
    } {
      let isRead = false;
      return {
        readEntries(resolve: (entries: unknown[]) => void): void {
          resolve(isRead ? [] : [fileEntry]);
          isRead = true;
        },
      };
    },
  };
  DataTransferItem.prototype.webkitGetAsEntry =
    function giveFolder(): FileSystemEntry {
      return folderEntry as unknown as FileSystemEntry;
    };
}

/** Runs in the page: drops one placeholder file on the open dialog's drop zone. */
function dropOnDropZone(): void {
  const dropZone = document.querySelector("dialog[open] [data-drop-zone]");
  if (dropZone === null) {
    throw new Error("Expected the drop zone of an open dialog");
  }
  const dataTransfer = new DataTransfer();
  dataTransfer.items.add(new File(["placeholder"], "placeholder"));
  dropZone.dispatchEvent(
    new DragEvent("drop", { dataTransfer, bubbles: true, cancelable: true }),
  );
}

/** Runs in the page before the app: IndexedDB refuses to open, as in some private windows. */
function refuseIndexedDb(): void {
  IDBFactory.prototype.open = function refuseOpening(): IDBOpenDBRequest {
    throw new DOMException("The database is refused.", "SecurityError");
  };
}

async function openStoredMosaic(page: Page, address: string): Promise<void> {
  await page.goto(`/#/run?mosaic=${encodeURIComponent(address)}`);
}

/** A 1×1 PNG, small enough to seed, that a browser decodes. */
const PIXEL_PNG_BYTES = [
  ...Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  ),
];

const STORED_COLLECTION_ADDRESS =
  "teselarium-browser:///seeded/laureates/collection.yaml";
const STORED_COVER_ADDRESS =
  "teselarium-browser:///seeded/laureates/tiles/cover.png";

/** A stored collection with one tile whose `cover` is a stored image next to it. */
async function seedStoredCover(page: Page): Promise<void> {
  const tileAddress =
    "teselarium-browser:///seeded/laureates/tiles/han_kang.md";
  await seedUserCatalog(page, {
    entries: [
      buildStoredSeedEntry("laureates/collection.yaml", "collection"),
      buildStoredSeedEntry("laureates/tiles/han_kang.md", "tile"),
    ],
    files: {
      [STORED_COLLECTION_ADDRESS]:
        'collection:\n  title: "Laureates"\n  tiles:\n    - path: "./tiles/han_kang.md"\n',
      [tileAddress]: '---\ntitle: Han Kang\ncover: "./cover.png"\n---\n',
    },
    media: {
      [STORED_COVER_ADDRESS]: { type: "image/png", bytes: PIXEL_PNG_BYTES },
    },
  });
}

/** What a probe frame reads of its first tile's stored cover. */
interface StoredCoverProbe {
  cover: string;
  media: unknown;
  naturalWidth: number;
}

/** Runs in a probe frame: shows the first tile's cover in an image, and reads it once loaded. */
async function showStoredCover(): Promise<StoredCoverProbe> {
  const context = (
    globalThis as unknown as {
      probe: {
        context: {
          tiles: { metadata: { cover: string }; media: unknown }[];
        };
      };
    }
  ).probe.context;
  const tile = context.tiles[0];
  const image = document.createElement("img");
  const loading = new Promise(function waitForImage(resolve, reject): void {
    image.addEventListener("load", resolve, { once: true });
    image.addEventListener("error", reject, { once: true });
  });
  image.src = tile.metadata.cover;
  document.body.append(image);
  await loading;
  const probe: StoredCoverProbe = {
    cover: tile.metadata.cover,
    media: tile.media,
    naturalWidth: image.naturalWidth,
  };
  return probe;
}

/** Runs in the page before the app: "Load media linked by tiles" off. */
function turnOffTileLinkedMedia(): void {
  localStorage.setItem("teselarium.tile-linked-media", "false");
}

/** Opens the probe with the stored collection, on a new page, so its frame is the only one. */
async function openStoredCollection(page: Page): Promise<Frame> {
  await page.goto("about:blank");
  await page.goto(
    `${PROBE_LINK}&collection=${encodeURIComponent(STORED_COLLECTION_ADDRESS)}`,
  );
  const frame = await findModFrame(page, "probe");
  await waitForProbe(frame);
  return frame;
}

async function expectStoredCoverShown(frame: Frame): Promise<void> {
  const probe = await frame.evaluate(showStoredCover);
  expect(probe.cover).toMatch(/^blob:/);
  expect(probe.naturalWidth).toBe(1);
  expect(probe.media).toEqual([
    { url: probe.cover, source: STORED_COVER_ADDRESS, type: "image/png" },
  ]);
}

test.describe(
  "Stored media",
  { tag: "@storage" },
  function describeStoredMedia(): void {
    test("Stored cover", async function showsStoredCover({
      page,
    }): Promise<void> {
      await openProbe(page);
      await seedStoredCover(page);

      const frame = await openStoredCollection(page);

      await expectStoredCoverShown(frame);
    });

    test("Media switch off", async function showsCoverWithSwitchOff({
      page,
    }): Promise<void> {
      await page.addInitScript(turnOffTileLinkedMedia);
      await openProbe(page);
      await seedStoredCover(page);

      const frame = await openStoredCollection(page);

      await expectStoredCoverShown(frame);
    });
  },
);

const STORED_PROBE_ADDRESS = "teselarium-browser:///seeded/probe/mod_conf.yaml";
const STORED_PROBE_TITLE = "Stored probe";

const STORED_ICON_ADDRESS = "teselarium-browser:///seeded/probe/icon.svg";

/** A stored probe mod, with its entrypoint and its icon, declaring `permissionLines`. */
async function seedStoredProbe(
  page: Page,
  permissionLines: string[],
): Promise<void> {
  const probeFiles = buildProbeFiles("probe", [
    `  title: "${STORED_PROBE_TITLE}"`,
    ...permissionLines,
  ]);
  const mainAddress = "teselarium-browser:///seeded/probe/main.js";
  await seedUserCatalog(page, {
    entries: [
      {
        ...buildStoredSeedEntry("probe/mod_conf.yaml", "mod"),
        files: [mainAddress, STORED_ICON_ADDRESS],
      },
    ],
    files: {
      [STORED_PROBE_ADDRESS]: probeFiles["probe/mod_conf.yaml"],
      [mainAddress]: probeFiles["probe/main.js"],
    },
    media: {
      [STORED_ICON_ADDRESS]: {
        type: "image/svg+xml",
        bytes: [...Buffer.from(ICON_SVG)],
      },
    },
  });
}

/** Opens the stored probe, which declares no permission, and waits for it. */
async function openStoredProbeFrame(page: Page): Promise<Frame> {
  await openProbe(page);
  await seedStoredProbe(page, []);
  await openStoredProbe(page);
  await expect(stageBar(page)).toContainText(STORED_PROBE_TITLE);
  const frame = await findModFrame(page, STORED_PROBE_TITLE);
  await waitForProbe(frame);
  return frame;
}

async function openStoredProbe(page: Page): Promise<void> {
  await page.goto(`/#/run?mod=${encodeURIComponent(STORED_PROBE_ADDRESS)}`);
}

test.describe("Stored mods are mods from another site", function describeStoredMods(): void {
  test("Stored mod with a show permission", async function asksStoredMod({
    page,
  }): Promise<void> {
    await routeCovers(page);
    await openProbe(page);
    await seedStoredProbe(page, [
      "  permissions:",
      "    show:",
      `      - host: "${COVER_HOST}"`,
      '        reason: "Shows the book covers"',
    ]);

    await openStoredProbe(page);
    await expect(siteConsentDialog(page)).toBeVisible();
    await expect(
      siteConsentDialog(page).getByRole("heading", {
        name: STORED_PROBE_TITLE,
      }),
    ).toBeVisible();
    await answerSiteConsent(page, "Allow");
    const frame = await findModFrame(page, STORED_PROBE_TITLE);
    await waitForProbe(frame);

    expect(await frame.evaluate(showImage, `${COVER_HOST}/cover.jpg`)).toBe(
      true,
    );
  });

  test("Refused show permission", async function refusesStoredModShow({
    page,
  }): Promise<void> {
    await routeCovers(page);
    await openProbe(page);
    await seedStoredProbe(page, [
      "  permissions:",
      "    show:",
      `      - host: "${COVER_HOST}"`,
      '        reason: "Shows the book covers"',
    ]);

    await openStoredProbe(page);
    await answerSiteConsent(page, "Show without them");
    const frame = await findModFrame(page, STORED_PROBE_TITLE);
    await waitForProbe(frame);

    expect(await frame.evaluate(showImage, `${COVER_HOST}/cover.jpg`)).toBe(
      false,
    );
  });

  test("Stored mod without permissions", async function startsStoredMod({
    page,
  }): Promise<void> {
    await openProbe(page);
    await seedStoredProbe(page, []);

    await openStoredProbe(page);
    await expect(stageBar(page)).toContainText(STORED_PROBE_TITLE);
    const frame = await findModFrame(page, STORED_PROBE_TITLE);
    await waitForProbe(frame);

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expectNoIssues(page);
  });
});

test.describe(
  "Assets of a stored mod",
  { tag: "@frames" },
  function describeStoredModAssets(): void {
    test("Stored icon", async function showsStoredIcon({
      page,
    }): Promise<void> {
      const requested: string[] = [];
      page.on("request", recordRequestUrl.bind(undefined, requested));
      const frame = await openStoredProbeFrame(page);

      const asset = await frame.evaluate(showModAsset, "./icon.svg");

      expect(asset.url).toMatch(/^blob:/);
      expect(asset.loaded).toBe(true);
      expect(requested.filter(isStoredAddress)).toEqual([]);
      await expectNoIssues(page);
    });

    test("Asset resolved against the source", async function blocksSourceAsset({
      page,
    }): Promise<void> {
      const frame = await openStoredProbeFrame(page);

      const asset = await frame.evaluate(showAssetNextToMod, "./icon.svg");

      expect(asset).toEqual({ url: STORED_ICON_ADDRESS, loaded: false });
      await expectMessages(page, "Warnings", /Blocked/);
    });
  },
);

function recordRequestUrl(requested: string[], request: Request): void {
  requested.push(request.url());
}

function isStoredAddress(url: string): boolean {
  return url.startsWith("teselarium-browser:");
}

test.describe(
  "Stored mosaics",
  { tag: "@storage" },
  function describeStorage(): void {
    test("Kept after a reload", async function importsFolder({
      page,
    }): Promise<void> {
      const frame = await openProbe(page);

      await importFolder(page, frame, {
        "maps/nobel_map.yaml": writeProbeMosaic(page, "Nobel map"),
      });

      const [stored] = await listUserMosaics(frame);
      expect(stored).toMatchObject({ listedBy: "user", place: "browser" });
      expect(stored.source).toMatch(
        /^teselarium-browser:\/\/\/[^/]+\/maps\/nobel_map\.yaml$/,
      );
      await openStoredMosaic(page, stored.source);
      const opened = await findModFrame(page, "probe");
      await waitForProbe(opened);
      await page.reload();
      const reloaded = await findModFrame(page, "probe");
      await waitForProbe(reloaded);
      // The app starts before the database opens, then lists its mosaics.
      await expect
        .poll(listUserMosaics.bind(undefined, reloaded))
        .toEqual([stored]);
    });

    test("Dropped folder", async function dropsFolder({ page }): Promise<void> {
      const frame = await openProbe(page);
      await ask(frame, "userCatalog.import");
      await page.evaluate(stubFolderEntries, {
        name: "dropped-mosaics",
        fileName: "nobel_map.yaml",
        text: writeProbeMosaic(page, "Nobel map"),
      });

      await expect(
        catalogDialog(page).locator("[data-drop-zone]"),
      ).toBeVisible();
      await page.evaluate(dropOnDropZone);

      const dialog = catalogDialog(page);
      const list = dialog.getByRole("list", { name: "Picked files" });
      await expect(list.getByRole("listitem")).toHaveCount(1);
      await expect(list).toContainText("nobel_map.yaml");
      await expect(list).toContainText("New");
      await dialog.getByRole("button", { name: "Import" }).click();
      expect(await readAnswer(frame)).toEqual({ result: true });
      expect(await listUserMosaics(frame)).toHaveLength(1);
    });

    test("Update, export and remove", async function updatesExportsRemoves({
      page,
    }): Promise<void> {
      const frame = await openProbe(page);
      await importFolder(page, frame, {
        "maps/nobel_map.yaml": writeProbeMosaic(page, "Nobel map"),
      });
      const [stored] = await listUserMosaics(frame);
      const dialog = catalogDialog(page);
      const changedText = writeProbeMosaic(page, "Nobel map 2");

      await ask(frame, "userCatalog.update", {
        kind: "mosaic",
        entry: stored.source,
      });
      await dialog.getByLabel("Mosaic file").setInputFiles({
        name: "nobel_map (2).yaml",
        mimeType: "application/yaml",
        buffer: Buffer.from(changedText),
      });
      await expect(dialog.getByText("Changed")).toBeVisible();
      await dialog.getByRole("button", { name: "Update" }).click();
      expect(await readAnswer(frame)).toEqual({ result: true });

      await ask(frame, "userCatalog.export", {
        kind: "mosaic",
        entry: stored.source,
      });
      const downloading = page.waitForEvent("download");
      await dialog.getByRole("button", { name: "Save" }).click();
      const download = await downloading;
      expect(download.suggestedFilename()).toBe("nobel_map.yaml");
      expect(await readFile(await download.path(), "utf8")).toBe(changedText);
      expect(await readAnswer(frame)).toEqual({ result: true });

      await ask(frame, "userCatalog.remove", {
        kind: "mosaic",
        entry: stored.source,
      });
      await expect(dialog).toContainText(
        'Remove "Nobel map 2" from your catalog?',
      );
      await dialog.getByRole("button", { name: "Remove" }).click();
      expect(await readAnswer(frame)).toEqual({ result: true });
      expect(await listUserMosaics(frame)).toEqual([]);

      await openStoredMosaic(page, stored.source);
      await expect(page.getByRole("alert")).toContainText(
        "not stored in this browser",
      );
    });

    test("Upgraded from version 1", async function upgradesDatabase({
      page,
    }): Promise<void> {
      await serveAppOriginMod(page, buildProbeFiles("probe"));
      await page.goto("/test-mods/probe/mod_conf.yaml");
      const address = "teselarium-browser:///r1/nobel_map.yaml";
      await page.evaluate(writeVersionOneDatabase, {
        address,
        text: writeProbeMosaic(page, "Nobel map"),
        addedAt: "2026-11-20T10:00:00.000Z",
      });

      await page.goto(PROBE_LINK);
      const frame = await findModFrame(page, "probe");
      await waitForProbe(frame);

      await expect
        .poll(listUserMosaics.bind(undefined, frame))
        .toMatchObject([
          { source: address, listedBy: "user", place: "browser" },
        ]);
      await ask(frame, "userCatalog.history", {
        kind: "mosaic",
        entry: address,
      });
      const list = catalogDialog(page).getByRole("list", { name: "Versions" });
      await expect(list.getByRole("listitem")).toHaveCount(1);
      await expect(list).toContainText("Imported");
    });

    test("Upgraded from version 2", async function upgradesKinds({
      page,
    }): Promise<void> {
      await serveAppOriginMod(page, buildProbeFiles("probe"));
      await page.goto("/test-mods/probe/mod_conf.yaml");
      const stored = buildStoredSeedEntry("nobel_map.yaml");
      const remote = buildRemoteSeedEntry(
        "https://mosaics.example.net/maps/laureates.yml",
      );
      await seedUserCatalog(page, {
        entries: [stored, remote],
        files: { [stored.address]: writeProbeMosaic(page, "Nobel map") },
        databaseVersion: 2,
      });

      await page.goto(PROBE_LINK);
      const frame = await findModFrame(page, "probe");
      await waitForProbe(frame);

      await expect.poll(listUserMosaics.bind(undefined, frame)).toMatchObject([
        { source: stored.address, listedBy: "user", place: "browser" },
        { source: remote.address, listedBy: "user", place: "remote" },
      ]);
    });

    test("Saved, then opened", async function allowsSavedLines({
      page,
    }): Promise<void> {
      const frame = await openProbe(page);
      const address = await saveDraft(
        page,
        frame,
        writeProbeDraft(page, "Portraits", buildShowLines([PORTRAITS_HOST])),
        {
          copiedFrom: "https://mosaics.example.net/maps/portraits.yaml",
        },
      );

      // A new page, so the only frame is the stored mosaic's.
      await page.goto("about:blank");
      await openStoredMosaic(page, address);
      const opened = await findModFrame(page, "probe");
      await waitForProbe(opened);
      await expect(page.getByRole("dialog")).toHaveCount(0);
      expect(JSON.stringify(await opened.evaluate(readProbeContext))).toContain(
        PORTRAITS_HOST,
      );

      await page.goto("/#/settings");
      await expect(page.getByRole("main")).toContainText("Portraits");
      await expect(page.getByRole("main")).toContainText("1 allowed");
    });

    test("Listed in the stage bar", async function listsStoredMosaic({
      page,
    }): Promise<void> {
      const frame = await openProbe(page);
      // With the probe, so the mosaic's mod and collection can be read when saved.
      await serveTestCatalog(page, buildProbeFiles("probe"));
      await saveDraft(
        page,
        frame,
        writeTilesItemsMosaic(page, STORED_ITEMS_TITLE),
      );

      await page.goto(`/${TILES_COLLECTION_RUN_HASH}`);
      // The stage bar's lists open once the tiles mod runs with its three items.
      await expect(
        page.frameLocator('iframe[title="Tiles"]').getByRole("listitem"),
      ).toHaveCount(3);
      await stageBar(page)
        .getByRole("button", { name: /^Mosaic: / })
        .click();
      const list = page.locator("[data-slot=popover-content]");
      const row = list
        .getByRole("option")
        .filter({ hasText: STORED_ITEMS_TITLE });
      // The row counts the matching tiles once the stored file is read.
      await expect(row).toContainText("3/3");
      await expect(list).not.toContainText("Cannot load file");
    });

    test("Keep both", async function keepsBoth({ page }): Promise<void> {
      const frame = await openProbe(page);
      await importFolder(page, frame, {
        "nobel_map.yaml": writeProbeMosaic(page, "Nobel map"),
      });
      const [stored] = await listUserMosaics(frame);
      await saveDraft(page, frame, writeProbeMosaic(page, "Nobel map, mine"), {
        entry: stored.source,
      });

      await ask(frame, "userCatalog.import");
      const dialog = catalogDialog(page);
      await pickFolder(dialog.getByLabel("Folder to import"), {
        "nobel_map.yaml": writeProbeMosaic(page, "Nobel map, theirs"),
      });
      const row = dialog.locator("[data-review-row=conflict]");
      await expect(row).toContainText("Changed here and in the file");
      await expect(
        dialog.getByRole("button", { name: "Import" }),
      ).toBeDisabled();
      await row.getByRole("radio", { name: "Keep both" }).check();
      await dialog.getByRole("button", { name: "Import" }).click();

      expect(await readAnswer(frame)).toEqual({ result: true });
      const mosaics = await listUserMosaics(frame);
      expect(mosaics).toHaveLength(2);
      expect(decodeURIComponent(mosaics[1].source)).toMatch(
        /\/nobel_map \(from file\)\.yaml$/,
      );
    });

    test("Exported folder", async function exportsFolder({
      page,
    }): Promise<void> {
      const frame = await openProbe(page);
      const nobelText = writeProbeMosaic(page, "Nobel map");
      await importFolder(page, frame, {
        "maps/nobel_map.yaml": nobelText,
        "poets.yaml": writeProbeMosaic(page, "Poets"),
      });
      const poets = (await listUserMosaics(frame)).find(isPoets);
      if (poets === undefined) {
        throw new Error("Expected the imported poets.yaml");
      }
      const editedPoets = writeProbeMosaic(page, "Poets, edited");
      await saveDraft(page, frame, editedPoets, { entry: poets.source });

      await ask(frame, "userCatalog.exportFolder", { folder: FOLDER_NAME });
      const downloading = page.waitForEvent("download");
      await catalogDialog(page).getByRole("button", { name: "Save" }).click();
      const download = await downloading;

      expect(download.suggestedFilename()).toBe(`${FOLDER_NAME}.zip`);
      const files = unzipSync(await readFile(await download.path()));
      const texts: Record<string, string> = {};
      for (const [path, bytes] of Object.entries(files)) {
        texts[path] = strFromU8(bytes);
      }
      expect(texts).toEqual({
        "maps/nobel_map.yaml": nobelText,
        "poets.yaml": editedPoets,
      });
      expect(await readAnswer(frame)).toEqual({ result: true });
    });

    test("Store refused", async function refusesStore({ page }): Promise<void> {
      await page.addInitScript(refuseIndexedDb);
      const frame = await openProbe(page);

      await ask(frame, "userCatalog.import");

      const dialog = catalogDialog(page);
      await expect(dialog.getByRole("alert")).toContainText(
        "This browser does not let the app store files",
      );
      await expect(
        dialog.getByRole("button", { name: "Choose files…" }),
      ).toBeDisabled();
      await dialog.getByRole("button", { name: "Cancel" }).click();
      expect(await readAnswer(frame)).toEqual({ result: false });
      expect(await listUserMosaics(frame)).toEqual([]);
    });
  },
);
