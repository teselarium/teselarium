import { readFile } from "node:fs/promises";
import { expect, test } from "./instance_content_guard.ts";
import type {
  Frame,
  FrameLocator,
  Locator,
  Page,
  Request,
  Route,
} from "@playwright/test";
import type { ModFiles } from "./mod_routes.ts";
import {
  APP_ORIGIN_MOD_PATH,
  buildMissingEntrypointFiles,
  buildModConf,
  buildSlowMountFiles,
  buildTestedProbeFiles,
  coverPermissionRow,
  expectMessageCount,
  FAILING_CASE_TEST_CODE,
  findModFrame,
  followLink,
  isFrameMarked,
  LINKED_TILE_URL,
  markFrame,
  MEDIA_HOST,
  PROBE_MOD_CODE,
  readMessages,
  readParentDocumentError,
  recordHost,
  routeImages,
  serveAppOriginMod,
  serveLinkedTiles,
  stageBar,
  visibleSandbox,
  waitForProbe,
} from "./mod_routes.ts";
import {
  buildLabelsCollection,
  buildLabelsMosaicFiles,
  LABELS_COLLECTION_FILE,
  LABELS_COLLECTION_GLOB,
  LABELS_MOSAIC_GLOB,
  LABELS_MOSAIC_PATH,
  LABELS_MOSAIC_REFERENCE,
  LABELS_MOSAIC_TITLE,
  PINNED_MOSAIC_PATH,
  PINNED_MOSAIC_TITLE,
  buildTestCatalogFiles,
  serveTestCatalog,
  readTilesModSource,
  readTilesMosaicSource,
  serveExplorerOfTilesMod,
  serveMosaicExplorerOfLabels,
  serveTilesMod,
  TILES_CASE_NAMES,
  TILES_COLLECTION_GLOB,
  TILES_COLLECTION_PATH,
  TILES_FOLDER_PATH,
  TILES_MOD_REFERENCE,
  TILES_MOSAIC_PATH,
  TILES_ITEM_TITLES,
  TILES_TITLE,
  TILES_VERSION,
} from "./test_mods.ts";
import {
  currentItem,
  openModsSection,
  openSection,
  pageBody,
} from "./app_layout.ts";
import { EXPLORER_OFF_PREVIEW_URL } from "./app_servers.ts";
import {
  readVanillaCollections,
  readVanillaDefaultMosaics,
  readVanillaDefaultMosaicTitles,
  readVanillaMods,
  readVanillaMosaics,
  readVanillaMosaicTitles,
} from "./vanilla_catalog.ts";
import {
  readTestCatalogCollections,
  readTestCatalogMods,
  readTestCatalogMosaics,
} from "./test_catalog.ts";
import { pickNamedFolder } from "./folder_picks.ts";
import { buildStoredSeedEntry, seedUserCatalog } from "./user_catalog_seeds.ts";
import type { UserCatalogSeed } from "./user_catalog_seeds.ts";
import {
  canFrameScroll,
  canFrameScrollSideways,
  listOwnLookDeclarations,
  listPartStyleLiterals,
  matchesTokenValue,
  MINIMUM_TEXT_CONTRAST,
  readContrastRatio,
  readRowSeparators,
  readTokenAs,
  waitForFrameColorScheme,
} from "./theme_probes.ts";
import type { RowSeparators } from "./theme_probes.ts";
import {
  countLines,
  DESKTOP_VIEWPORT,
  isFullyShown,
  PHONE_VIEWPORT,
  readDocumentWidth,
  readExtraWidth,
  readElementBox,
  SMALL_PHONE_VIEWPORT,
} from "./layout_probes.ts";
import type { ElementBox } from "./layout_probes.ts";

const EXPLORER_RUN_LINK = "/#/run?mod=mod_explorer";

/** Serves the tiles mod, with `extraFiles` under `/test-mods/`, and opens the mod viewer on it. */
async function openViewerForTilesMod(
  page: Page,
  extraFiles: ModFiles = {},
): Promise<void> {
  await serveTilesMod(page, extraFiles);
  await page.goto(`/#/run?mod=mod_viewer&target=${TILES_MOD_REFERENCE}`);
  await expect(
    coverPermissionRow(page.frameLocator('iframe[title="Mod Viewer"]')),
  ).toBeVisible();
}

/**
 * Selects the mod titled `title` in the mod explorer, and expects the mod viewer to be the
 * visible mod, showing that mod, with `source` as the run link's `target`.
 */
async function expectExplorerOpensMod(
  page: Page,
  title: string,
  source: string,
): Promise<void> {
  const explorer = page.frameLocator('iframe[title="Mods"]');

  await explorer.getByRole("button", { name: title }).click();

  await expect(stageBar(page)).toContainText("Mod Viewer");
  await expect(
    page.frameLocator('iframe[title="Mod Viewer"]').getByRole("heading", {
      name: title,
    }),
  ).toBeVisible();
  expect(new URL(page.url()).hash).toBe(
    `#/run?mod=mod_viewer&target=${encodeURIComponent(source)}`,
  );
}

test.describe(
  "Default mod settings",
  { tag: "@frames" },
  function describeSettings(): void {
    test("Vanilla settings", async function opensViewer({
      page,
    }): Promise<void> {
      await serveExplorerOfTilesMod(page);
      await page.goto("/");
      await openModsSection(page);
      const explorer = await findModFrame(page, "Mods");

      await explorer.getByRole("button", { name: /Tiles/ }).click();

      await expect(stageBar(page)).toContainText("Mod Viewer");
    });

    test("Vanilla home is not a mod", async function showsHomePage({
      page,
    }): Promise<void> {
      await page.goto("/");

      await expect(
        pageBody(page).getByRole("heading", { level: 1 }),
      ).toBeVisible();
      await expect(page.locator("[data-sandbox-id]")).toHaveCount(0);
      await expect(page.locator("iframe")).toHaveCount(0);
    });
  },
);

test.describe(
  "Default mods are ordinary mods",
  { tag: "@frames" },
  function describeOrdinary(): void {
    test("Explorer sandbox", async function sandboxesExplorer({
      page,
    }): Promise<void> {
      await page.goto(EXPLORER_RUN_LINK);

      await expect(page.locator('iframe[title="Mods"]')).toHaveAttribute(
        "sandbox",
        "allow-scripts",
      );
      const explorer = await findModFrame(page, "Mods");
      expect(await explorer.evaluate(readParentDocumentError)).toBe(
        "SecurityError",
      );
    });
  },
);

/** The cards of the mod explorer. */
function modExplorerCards(page: Page): Locator {
  return page.frameLocator('iframe[title="Mods"]').getByRole("article");
}

/** An entry as an explorer's card shows it: its title, and texts its card holds. */
interface ExplorerCard {
  title: string;
  texts: string[];
}

/** An entry of a catalog, as it is read from the catalog's files. */
interface CatalogEntry {
  title: string;
  description: string;
}

/** The cards of mods or mosaics: each shows its entry's title and description. */
function describeEntryCards(entries: CatalogEntry[]): ExplorerCard[] {
  const cards: ExplorerCard[] = [];
  for (const entry of entries) {
    cards.push({ title: entry.title, texts: [entry.description] });
  }
  return cards;
}

/** Expects `cards` to be exactly the `expected` cards, in order. */
async function expectExplorerCards(
  cards: Locator,
  expected: ExplorerCard[],
): Promise<void> {
  const titles: string[] = [];
  for (const card of expected) {
    titles.push(card.title);
  }
  await expect(cards.getByRole("heading")).toHaveText(titles);
  for (const [index, card] of expected.entries()) {
    for (const text of card.texts) {
      await expect(cards.nth(index)).toContainText(text);
    }
  }
}

// The tests tagged `@instance-content` check the instance content the app
// ships, so they need it, and run on the vanilla build (design.md of
// isolate-tests-from-instance-content, D3).
test.describe(
  "Mod explorer",
  { tag: "@frames" },
  function describeExplorer(): void {
    test("Explorer lists the catalog's mods", async function listsCatalogMods({
      page,
    }): Promise<void> {
      const mods = await readTestCatalogMods();
      await serveTestCatalog(page);
      await page.goto(EXPLORER_RUN_LINK);

      await expectExplorerCards(
        modExplorerCards(page),
        describeEntryCards(mods),
      );
    });

    test("Select a mod", async function selectsMod({ page }): Promise<void> {
      await serveExplorerOfTilesMod(page);
      await page.goto(EXPLORER_RUN_LINK);

      await expectExplorerOpensMod(page, TILES_TITLE, readTilesModSource(page));
    });
  },
);

test.describe(
  "Mod explorer vanilla config",
  { tag: "@frames" },
  function describeExplorerVanillaConfig(): void {
    test(
      "Vanilla config lists the vanilla catalog's mods",
      { tag: "@instance-content" },
      async function listsVanillaMods({ page }): Promise<void> {
        const vanillaMods = await readVanillaMods();
        await page.goto(EXPLORER_RUN_LINK);

        await expectExplorerCards(
          modExplorerCards(page),
          describeEntryCards(vanillaMods),
        );
        const [selectedMod] = vanillaMods;
        await expectExplorerOpensMod(
          page,
          selectedMod.title,
          new URL(selectedMod.path, page.url()).href,
        );
      },
    );
  },
);

/** `two_books.yaml`: a collection of two books, served under `/test-mods/`. */
function buildTwoBooksFiles(): ModFiles {
  const files = {
    "two_books.yaml": [
      "collection:",
      '  title: "Two books"',
      "  tiles:",
      '    - path: "./books/kallocain.md"',
      '    - path: "./books/fictions.md"',
    ].join("\n"),
    "books/kallocain.md": '---\ntitle: "Kallocain"\n---\n\nA book.\n',
    "books/fictions.md": '---\ntitle: "The Library of Babel"\n---\n\nA book.\n',
  };
  return files;
}

function collectionField(viewer: FrameLocator): Locator {
  return viewer.getByRole("textbox", { name: "Collection address" });
}

/** Types `address` in the viewer's collection field and presses "Run with this collection". */
async function runWithTypedCollection(
  viewer: FrameLocator,
  address: string,
): Promise<void> {
  await collectionField(viewer).fill(address);
  await viewer
    .getByRole("button", { name: "Run with this collection" })
    .click();
}

/** Expects the tiles mod to list the two books of `two_books.yaml`. */
async function expectTwoBooks(page: Page): Promise<void> {
  const tilesMod = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
  await expect(tilesMod.getByRole("listitem")).toHaveText([
    "Kallocain",
    "The Library of Babel",
  ]);
}

/** A parameter of the run link in the page's address, e.g. `collection`. */
function readRunLinkParam(page: Page, name: string): string | null {
  const hash = new URL(page.url()).hash;
  const query = hash.slice(hash.indexOf("?") + 1);
  const value = new URLSearchParams(query).get(name);
  return value;
}

test.describe(
  "Mod viewer runs the mod",
  { tag: "@frames" },
  function describeViewerRuns(): void {
    test("Run with the sample tiles", async function opensDefaultMosaic({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page);
      const viewerFrame = await findModFrame(page, "Mod Viewer");

      await viewerFrame
        .getByRole("button", { name: "Open default mosaic" })
        .click();

      await expect(stageBar(page)).toContainText(TILES_TITLE);
      const tilesMod = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
      await expect(tilesMod.getByRole("listitem")).toHaveCount(3);
      expect(readRunLinkParam(page, "mosaic")).toBe(
        readTilesMosaicSource(page),
      );
      expect(readRunLinkParam(page, "mod")).toBeNull();
      await expect(page.locator('[data-sandbox-id="sandbox-1"]')).toBeHidden();
      await expect(
        viewerFrame.getByRole("heading", {
          name: TILES_TITLE,
          includeHidden: true,
        }),
      ).toBeAttached();
    });

    test("Run with a typed collection", async function runsWithTypedCollection({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page, buildTwoBooksFiles());
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await runWithTypedCollection(
        viewer,
        new URL("/test-mods/two_books.yaml", page.url()).href,
      );

      await expectTwoBooks(page);
    });

    test("Run with a relative collection address", async function runsWithRelativeCollection({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page, buildTwoBooksFiles());
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await runWithTypedCollection(viewer, "./test-mods/two_books.yaml");

      await expect(
        viewer.getByRole("alert", { includeHidden: true }),
      ).toHaveCount(0);
      await expectTwoBooks(page);
      expect(readRunLinkParam(page, "collection")).toBe(
        "./test-mods/two_books.yaml",
      );
    });

    test("Run with a bare relative path", async function runsWithBareRelativePath({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page, buildTwoBooksFiles());
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await runWithTypedCollection(viewer, "test-mods/two_books.yaml");

      await expectTwoBooks(page);
    });

    test("Run without tiles", async function runsWithoutTiles({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page);
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await viewer.getByRole("button", { name: "Run without tiles" }).click();

      await expect(stageBar(page)).toContainText(TILES_TITLE);
      await expect(
        page
          .frameLocator(`iframe[title="${TILES_TITLE}"]`)
          .getByText("There are no tiles to show."),
      ).toBeVisible();
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=${encodeURIComponent(readTilesModSource(page))}`,
      );
    });
  },
);

/** The viewer's "Check report" section. */
function checkReport(viewer: FrameLocator): Locator {
  return viewer.getByRole("region", { name: "Check report" });
}

test.describe(
  "Mod viewer checks the mod",
  { tag: "@frames" },
  function describeViewerChecks(): void {
    test("Checking in progress", async function showsCheckInProgress({
      page,
    }): Promise<void> {
      await serveAppOriginMod(page, buildSlowMountFiles());
      await page.goto("/#/run?mod=mod_viewer&target=./test-mods/slow_mount/");
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');
      const checkButton = viewer.getByRole("button", { name: "Check mod" });

      await checkButton.click();

      await expect(checkButton).toBeDisabled();
      await expect(viewer.getByRole("status")).toContainText("Checking");
      await expect(checkReport(viewer)).toHaveCount(0);
      // The mount takes SLOW_MOUNT_MS (3 s) and the check waits 1 s after it,
      // too close to the config's 5 s on a loaded machine.
      await expect(checkReport(viewer)).toBeVisible({ timeout: 10000 });
      await expect(checkButton).toBeEnabled();
      await expect(viewer.getByRole("status")).toHaveCount(0);
    });

    test("No button without a mod", async function hidesCheckWithoutMod({
      page,
    }): Promise<void> {
      await page.goto("/#/run?mod=mod_viewer");
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await expect(viewer.getByText("No mod was given.")).toBeVisible();
      await expect(
        viewer.getByRole("button", { name: "Check mod" }),
      ).toHaveCount(0);
    });

    test("Check with a relative collection address", async function checksWithRelativeCollection({
      page,
    }): Promise<void> {
      // Every file under `/test-mods/` but the tiles mod's answers `404 Not Found`.
      await openViewerForTilesMod(page);
      const sampleCollectionUrls = await recordHost(
        page,
        TILES_COLLECTION_GLOB,
      );
      const defaultMosaicUrls = await recordHost(
        page,
        `**${TILES_MOSAIC_PATH}`,
      );
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');
      const missingCollection = new URL("/test-mods/missing.yaml", page.url())
        .href;

      await collectionField(viewer).fill("./test-mods/missing.yaml");
      await viewer.getByRole("button", { name: "Check mod" }).click();

      const finding = checkReport(viewer)
        .getByRole("listitem")
        .filter({ hasText: missingCollection });
      await expect(finding).toContainText("error");
      await expect(finding).toContainText("404");
      expect(sampleCollectionUrls).toEqual([]);
      expect(defaultMosaicUrls).toEqual([]);
    });
  },
);

/** The text of each passed case in the viewer's report: its status badge, then its name. */
function listPassedCaseTexts(names: string[]): string[] {
  const texts: string[] = [];
  for (const name of names) {
    texts.push(`pass ${name}`);
  }
  return texts;
}

test.describe(
  "Mod viewer shows the check report",
  { tag: "@frames" },
  function describeViewerReport(): void {
    test("Mod with passing tests", async function showsPassingReport({
      page,
    }): Promise<void> {
      await openViewerForTilesMod(page);
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await viewer.getByRole("button", { name: "Check mod" }).click();

      const report = checkReport(viewer);
      await expect(report.getByRole("heading")).toContainText("Check passed");
      await expect(
        report.getByRole("heading").locator("span[data-tes-variant]"),
      ).toHaveAttribute("data-tes-variant", "success");
      await expect(report.getByText("No findings.")).toBeVisible();
      await expect(report.getByRole("list", { name: "Findings" })).toHaveCount(
        0,
      );
      const cases = report
        .getByRole("list", { name: "Tests" })
        .getByRole("listitem");
      await expect(cases).toHaveText(listPassedCaseTexts(TILES_CASE_NAMES));
      for (const caseItem of await cases.all()) {
        await expect(
          caseItem.locator("span[data-tes-variant]"),
        ).toHaveAttribute("data-tes-variant", "success");
      }
      await expect(
        visibleSandbox(page).locator('iframe[title="Mod Viewer"]'),
      ).toBeVisible();
      await expect(stageBar(page)).toContainText("Mod Viewer");
    });

    test("Failing mod", async function showsFailingReport({
      page,
    }): Promise<void> {
      await serveAppOriginMod(page, buildMissingEntrypointFiles());
      await page.goto("/#/run?mod=mod_viewer&target=./test-mods/missing_code/");
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');
      const entrypoint = new URL("/test-mods/missing_code/main.js", page.url())
        .href;

      await viewer.getByRole("button", { name: "Check mod" }).click();

      const report = checkReport(viewer);
      await expect(report.getByRole("heading")).toContainText("Check failed");
      await expect(
        report.getByRole("heading").locator("span[data-tes-variant]"),
      ).toHaveAttribute("data-tes-variant", "destructive");
      const finding = report.getByRole("listitem");
      await expect(finding).toHaveCount(1);
      await expect(finding).toContainText("bundle");
      await expect(finding).toContainText("error");
      await expect(finding).toContainText(entrypoint);
      await expect(finding).toContainText("404");
    });

    test("Failing case", async function showsFailingCase({
      page,
    }): Promise<void> {
      await serveAppOriginMod(
        page,
        buildTestedProbeFiles("failing_case", FAILING_CASE_TEST_CODE),
      );
      await page.goto("/#/run?mod=mod_viewer&target=./test-mods/failing_case/");
      const viewer = page.frameLocator('iframe[title="Mod Viewer"]');

      await viewer.getByRole("button", { name: "Check mod" }).click();

      const report = checkReport(viewer);
      await expect(report.getByRole("heading")).toContainText("Check failed");
      await expect(
        report.getByRole("heading").locator("span[data-tes-variant]"),
      ).toHaveAttribute("data-tes-variant", "destructive");
      const caseItem = report
        .getByRole("list", { name: "Tests" })
        .getByRole("listitem");
      await expect(caseItem).toHaveText("fail lists books: no books");
      await expect(caseItem.locator("span[data-tes-variant]")).toHaveAttribute(
        "data-tes-variant",
        "destructive",
      );
    });
  },
);

// The default mods' look is tested by their own cases (default_mods/README.md).
/** The cases of the explorer's test file (default_mods/mod_explorer/test/test.ts), in order. */
const EXPLORER_CASES = [
  "lists the mods of the catalog as cards",
  "lists a mod that cannot be inspected as an alert",
  "opens the viewer for the selected mod",
  "marks a user mod Browser and Added by you, and others Remote",
  "imports with an answer",
  "adds by URL, cancelled",
  "keeps its own styles to layout",
  "draws each mod on the card background",
];

/** The cases of the viewer's test file (default_mods/mod_viewer/test/test.ts), in order. */
const VIEWER_CASES = [
  "shows the metadata of its target",
  "marks an API range that matches",
  "marks an API range that does not match",
  "says when the mod declares no API range",
  "says no mod was given without a target",
  "says no mod was given for an empty target",
  "shows why a missing target cannot be loaded",
  "shows the format error of its target",
  "opens the default mosaic",
  "runs with the typed collection, sent as typed",
  "runs nothing with an empty collection field",
  "runs without tiles",
  "offers no default mosaic without one",
  "shows permission statuses as badges",
  "gives its permission table explicit table roles",
  "makes opening the default mosaic the primary action",
  "shows where a stored mod comes from, with its actions",
  "offers only Remove for a remote mod",
  "shows nothing of the user catalog for an instance mod",
  "removes a stored mod and hides its actions",
  "inspects the mod anew after an update",
  "keeps its own styles to layout",
];

/** The cases of the collection explorer's test file (default_mods/collection_explorer/test/test.ts), in order. */
const COLLECTION_EXPLORER_CASES = [
  "lists the collections of the catalog as cards",
  "lists a collection that cannot be inspected as an alert",
  "opens the viewer for the selected collection",
  "marks a user collection Browser and Added by you, and others Remote",
  "imports with an answer",
  "adds by URL, cancelled",
  "keeps its own styles to layout",
  "draws each collection on the card background",
  "draws a failure with the destructive border",
];

/** The cases of the tile explorer's test file (default_mods/tile_explorer/test/test.ts), in order. */
const TILE_EXPLORER_CASES = [
  "lists the tiles of each collection, then the loose ones, each once",
  "lists a tile that cannot be read as an alert",
  "reads the tiles 50 at a time, showing each batch",
  "names the collections that list each tile",
  "marks a user tile Added by you",
  "opens the viewer for the selected tile, from its collection",
  "opens a tile of no collection without a from",
  "searches the metadata values",
  "searches the bodies",
  "filters by collection",
  "filters by place",
  "filters by field, with a search",
  "imports with an answer",
  "keeps its own styles to layout",
  "draws the table on the card background",
  "Selection across searches",
  "selects every shown tile from the header",
  "Collection from three tiles",
  "offers the stored collections to add to",
  "No stored collection",
];

/** The cases of the collection viewer's test file (default_mods/collection_viewer/test/test.ts), in order. */
const COLLECTION_VIEWER_CASES = [
  "labels tiles by file name",
  "decodes file names",
  "keeps a file name that cannot be decoded",
  "adds the parent folder to shared file names",
  "keeps labels that still clash",
  "filters labels ignoring letter case",
  "keeps every tile for an empty filter",
  "shows the collection of its target",
  "shows each tile's address",
  "gives its tile table explicit table roles",
  "labels tiles that share a file name",
  "labels an encoded file name decoded",
  "shows the entry issues",
  "shows no issue list without issues",
  "labels its filter field",
  "filters the tiles and says how many are shown",
  "shows every tile once the filter is empty",
  "opens the selected tile in the tile viewer",
  "shows a refused open",
  "says no collection was given without a target",
  "says no collection was given for an empty target",
  "shows why a missing target cannot be inspected",
  "shows the format error of its target",
  "keeps its own styles to layout",
  "draws the collection on the card background",
  "draws issue levels as badges",
  "draws the tiles in a card, with the count under the filter",
  "keeps the filter field to a readable width",
  "shows where a stored collection comes from",
  "shows where a remote collection comes from",
  "shows nothing of the kind for an instance collection",
  "removes a stored collection",
  "Edit a copy of an instance collection",
  "Edit mode for a remote collection",
  "History of a stored collection",
  "Tile removed in the form",
  "Move with the keyboard",
  "Broken YAML",
  "Two tiles added",
  "Back and forth",
  "restores a kept draft",
  "Save a copy",
];

/** The cases of the mosaic explorer's test file (default_mods/mosaic_explorer/test/test.ts), in order. */
const MOSAIC_EXPLORER_CASES = [
  "lists the mosaics of the catalog as cards",
  "marks a mod's default mosaic",
  "lists a mosaic that cannot be inspected as an alert",
  "opens the selected mosaic",
  "opens the viewer for the selected mosaic",
  "shows a refused open",
  "shows where each mosaic lives and marks the user's",
  "marks a mosaic with unexported changes",
  "exports a stored mosaic from its card",
  "downloads a remote mosaic from its card",
  "shows nothing for a cancelled download",
  "names downloaded files after their address",
  "imports mosaics when asked",
  "adds a mosaic by URL when asked",
  "says the list is busy while it loads",
  "keeps its own styles to layout",
  "draws each mosaic on the card background",
  "draws a failure with the destructive border",
  "makes Open the primary action",
];

/** The cases of the mosaic viewer's test file (default_mods/mosaic_viewer/test/test.ts), in order. */
const MOSAIC_VIEWER_CASES = [
  "shows the mosaic of its target",
  "shows permission statuses as badges",
  "gives its permission table explicit table roles",
  "shows the mosaic's mod",
  "shows the mosaic's collection",
  "says when the mosaic has no collection",
  "shows a collection that cannot be inspected as an alert",
  "says no mosaic was given without a target",
  "says no mosaic was given for an empty target",
  "shows why a missing target cannot be inspected",
  "shows the format error of its target",
  "opens the mod viewer from the mod's title",
  "opens the collection viewer from the collection's title",
  "opens the mosaic",
  "downloads a mosaic that is not stored",
  "shows nothing for a cancelled download",
  "names downloaded files after their address",
  "shows a refused check and enables it again",
  "shows where a stored mosaic comes from",
  "shows where a remote mosaic comes from",
  "shows no provenance for a mosaic the user did not add",
  "removes a stored mosaic",
  "exports a stored mosaic",
  "updates a stored mosaic from a file",
  "says a stored mosaic has unexported changes",
  "exports the folder of a stored mosaic",
  "shows the history of a stored mosaic",
  "offers no folder export for a single file",
  "edits a copy of the viewed mosaic",
  "starts a copy from its link",
  "Copy started with mosaics.draft",
  "refuses to edit a mosaic not stored in this browser",
  "says a mode it cannot use",
  "starts a new mosaic from a combination",
  "titles a new mosaic without a collection after its mod",
  "keeps a new mosaic untitled when a title cannot be read",
  "shows the hints of a draft",
  "groups the form's fields",
  "adds an alias from a suggestion",
  "shows broken YAML and disables the form",
  "ignores a stale validation answer",
  "restores a kept draft",
  "asks before cancelling changes",
  "leaves edit mode without changes",
  "saves a copy",
  "keeps edit mode when nothing is saved",
  "makes opening the mosaic the primary action",
  "draws the mosaic on the card background",
  "draws a failure with the destructive border",
  "keeps its own styles to layout",
];

/** The cases of the tile viewer's test file (default_mods/tile_viewer/test/test.ts), in order. */
const TILE_VIEWER_CASES = [
  "heads a tile with its title or its decoded file name",
  "tells web addresses",
  "tells image addresses by their path",
  "tells tile addresses by their path",
  "counts the lines of each value",
  "keeps short metadata whole",
  "keeps metadata of six lines whole",
  "cuts the list that does not fit",
  "hides the fields after the first that does not fit",
  "hides a list with no room for an item",
  "cuts a long first list",
  "shows a large first mapping whole",
  "shows the tile's heading, source and body",
  "puts the body in the card, after a separator",
  "heads a fixture without a title with its file name",
  "shows nested metadata in frontmatter order",
  "lays a value beside its key and list items one per line",
  "links the web addresses of the metadata",
  "shows a thumbnail for an image address",
  "draws thumbnails two lines high",
  "starts long metadata collapsed",
  "shows all the fields, then fewer again",
  "draws the metadata button as a button no taller than its heading",
  "shows short metadata without a button",
  "cuts a long first list in the view",
  "hides a thumbnail that fails to load",
  "counts two lines for a stored image",
  "shows a stored cover by its name and thumbnail",
  "shows a stored sound by its name",
  "says that a file has no metadata",
  "renders no empty body",
  "says no tile was given without tiles",
  "shows the tile's place in its collection",
  "disables Previous on the first tile",
  "disables Next on the last tile",
  "replaces itself with the next tile",
  "replaces itself with the previous tile",
  "opens the collection from its name",
  "shows a refused open",
  "shows no place for a tile not in from",
  "warns about a from it cannot read",
  "shows its place in the collection it was opened with",
  "ignores a stale from for its opening collection",
  "replaces itself with the next tile of its opening collection",
  "opens a linked tile of from with from",
  "opens a linked tile outside from without from",
  "opens a linked tile without from when it has none",
  "opens a linked tile of its opening collection with it as from",
  "opens a tile linked by the metadata",
  "leaves the other links to the app",
  "keeps its own styles to layout",
  "draws the tile as a card, with Next primary",
  "shows Export and Remove for a stored tile",
  "shows Remove only for a tile added by URL",
  "shows no user entry section for an instance tile",
  "exports a stored tile",
  "removes a stored tile, and hides its buttons",
];

/** Answers like a site that ships no `samples/`. */
async function answerNotFound(route: Route): Promise<void> {
  await route.fulfill({ status: 404, body: "Not Found" });
}

/**
 * How long a default mod's check may take, in milliseconds, longer than the
 * config's assertion bound. A check runs each case in a fresh frame, one
 * after another, so it grows with the cases: the tile viewer's take several
 * seconds in a busy run.
 */
const DEFAULT_MOD_CHECK_TIMEOUT = 15000;

/**
 * Checks a default mod in the visible mod viewer, as a user would, and gives
 * the report once its status heading is shown.
 */
async function checkDefaultMod(page: Page, modName: string): Promise<Locator> {
  await page.goto(`/#/run?mod=mod_viewer&target=${modName}`);
  // The visible one: a viewer opened before stays behind it, hidden.
  const viewer = visibleSandbox(page).frameLocator(
    'iframe[title="Mod Viewer"]',
  );
  await viewer.getByRole("button", { name: "Check mod" }).click();
  const report = checkReport(viewer);
  await expect(report.getByRole("heading")).toBeVisible({
    timeout: DEFAULT_MOD_CHECK_TIMEOUT,
  });
  return report;
}

/** Expects a report that passed with every case passed, the cases listed by name. */
async function expectEveryCasePassed(
  report: Locator,
  caseNames: string[],
): Promise<void> {
  const passedCases: string[] = [];
  for (const caseName of caseNames) {
    passedCases.push(`pass ${caseName}`);
  }
  await expect(report.getByRole("heading")).toHaveText("Check passed pass");
  await expect(
    report.getByRole("list", { name: "Tests" }).getByRole("listitem"),
  ).toHaveText(passedCases);
  await expect(report.getByText("No findings.")).toBeVisible();
}

test.describe(
  "Default mods ship their tests",
  { tag: "@frames" },
  function describeShippedTests(): void {
    test("Explorer passes its check", async function checksExplorer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "mod_explorer");

      await expectEveryCasePassed(report, EXPLORER_CASES);
    });

    test("Viewer passes its check", async function checksViewer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "mod_viewer");

      await expectEveryCasePassed(report, VIEWER_CASES);
    });

    test("Collection explorer passes its check", async function checksCollectionExplorer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "collection_explorer");

      await expectEveryCasePassed(report, COLLECTION_EXPLORER_CASES);
    });

    test("Tile explorer passes its check", async function checksTileExplorer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "tile_explorer");

      await expectEveryCasePassed(report, TILE_EXPLORER_CASES);
    });

    test("Collection viewer passes its check", async function checksCollectionViewer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "collection_viewer");

      await expectEveryCasePassed(report, COLLECTION_VIEWER_CASES);
    });

    test("Tile viewer passes its check", async function checksTileViewer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "tile_viewer");

      await expectEveryCasePassed(report, TILE_VIEWER_CASES);
    });

    test("Mosaic explorer passes its check", async function checksMosaicExplorer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "mosaic_explorer");

      await expectEveryCasePassed(report, MOSAIC_EXPLORER_CASES);
    });

    test("Mosaic viewer passes its check", async function checksMosaicViewer({
      page,
    }): Promise<void> {
      const report = await checkDefaultMod(page, "mosaic_viewer");

      await expectEveryCasePassed(report, MOSAIC_VIEWER_CASES);
    });

    test("Cases without the samples", async function checksWithoutSamples({
      page,
    }): Promise<void> {
      // Checks every default mod in turn, each running all its cases.
      test.slow();
      await page.route("**/samples/**", answerNotFound);

      const viewerReport = await checkDefaultMod(page, "mod_viewer");
      await expectEveryCasePassed(viewerReport, VIEWER_CASES);
      const explorerReport = await checkDefaultMod(page, "mod_explorer");
      await expectEveryCasePassed(explorerReport, EXPLORER_CASES);
      const collectionViewerReport = await checkDefaultMod(
        page,
        "collection_viewer",
      );
      await expectEveryCasePassed(
        collectionViewerReport,
        COLLECTION_VIEWER_CASES,
      );
      const collectionExplorerReport = await checkDefaultMod(
        page,
        "collection_explorer",
      );
      await expectEveryCasePassed(
        collectionExplorerReport,
        COLLECTION_EXPLORER_CASES,
      );
      const tileExplorerReport = await checkDefaultMod(page, "tile_explorer");
      await expectEveryCasePassed(tileExplorerReport, TILE_EXPLORER_CASES);
      const tileViewerReport = await checkDefaultMod(page, "tile_viewer");
      await expectEveryCasePassed(tileViewerReport, TILE_VIEWER_CASES);
      const mosaicExplorerReport = await checkDefaultMod(
        page,
        "mosaic_explorer",
      );
      await expectEveryCasePassed(mosaicExplorerReport, MOSAIC_EXPLORER_CASES);
      const mosaicViewerReport = await checkDefaultMod(page, "mosaic_viewer");
      await expectEveryCasePassed(mosaicViewerReport, MOSAIC_VIEWER_CASES);
    });
  },
);

/** The sample collection of Nobel laureates, as the vanilla collection explorer lists it. */
const LAUREATES_COLLECTION_REFERENCE =
  "./samples/tiles/literature_nobel_laureates/collection.yaml";

/** A collection on a site that does not allow the app's origin. */
const REFUSING_COLLECTION_SOURCE = "https://tiles.example.net/books.yaml";

function recordTileRequest(tileUrls: string[], request: Request): void {
  if (new URL(request.url()).pathname.endsWith(".md")) {
    tileUrls.push(request.url());
  }
}

/** The tile files the page requests from now on, by address. */
function recordTileRequests(page: Page): string[] {
  const tileUrls: string[] = [];
  page.on("request", recordTileRequest.bind(undefined, tileUrls));
  return tileUrls;
}

function buildCollectionViewerLink(target: string): string {
  const link = `/#/run?mod=collection_viewer&target=${encodeURIComponent(target)}`;
  return link;
}

function collectionViewerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Collection Viewer"]');
}

async function refuseRequest(route: Route): Promise<void> {
  await route.abort("failed");
}

test.describe(
  "Collection viewer",
  { tag: "@frames" },
  function describeCollectionViewer(): void {
    test(
      "View a collection",
      { tag: "@instance-content" },
      async function viewsSampleCollection({ page }): Promise<void> {
        const tileUrls = recordTileRequests(page);
        await page.goto(
          buildCollectionViewerLink(LAUREATES_COLLECTION_REFERENCE),
        );
        const viewer = collectionViewerFrame(page);

        await expect(
          viewer.getByRole("heading", {
            name: "Nobel Prize in Literature laureates",
          }),
        ).toBeVisible();
        await expect(viewer.locator("article").first()).toContainText(
          "Nobel Prize in Literature laureates from 2010 to 2026, ordered by award year.",
        );
        await expect(viewer.locator("article dd")).toHaveText(
          new URL(LAUREATES_COLLECTION_REFERENCE, page.url()).href,
        );
        await expect(
          viewer.getByRole("region", { name: "Tiles" }).locator("tbody tr"),
        ).toHaveCount(17);
        expect(tileUrls).toEqual([]);
      },
    );

    test("Collection whose site refuses the app", async function showsRefusedSite({
      page,
    }): Promise<void> {
      await page.route(REFUSING_COLLECTION_SOURCE, refuseRequest);
      await page.goto(buildCollectionViewerLink(REFUSING_COLLECTION_SOURCE));

      const alert = collectionViewerFrame(page).getByRole("alert");
      await expect(alert).toContainText(REFUSING_COLLECTION_SOURCE);
      await expect(alert).toContainText(
        "The site may be unreachable or may not allow this app to read its files.",
      );
    });
  },
);

const COLLECTION_EXPLORER_RUN_LINK = "/#/run?mod=collection_explorer";

/** What the tests serve at the test catalog's first collection, so they need no samples. */
const ROUTED_COLLECTION_TEXT = `collection:
  title: "Routed collection"
  description: "A collection the e2e tests serve."
  tiles:
    - path: "./first.md"
    - path: "./second.md"
`;

/** A fixture collection of the collection viewer, which every built app serves. */
const VIEWER_FIXTURE_REFERENCE =
  "./default_mods/collection_viewer/fixtures/issues_collection.yaml";

async function serveRoutedCollection(route: Route): Promise<void> {
  await route.fulfill({ status: 200, body: ROUTED_COLLECTION_TEXT });
}

/** Serves the labels mosaic's collection, the test catalog's second collection. */
async function serveLabelsCollection(route: Route): Promise<void> {
  await route.fulfill({ status: 200, body: buildLabelsCollection() });
}

/** The titles of the test catalog's collections, as `serveRoutedCollection` and `serveLabelsCollection` serve them. */
const TEST_CATALOG_COLLECTION_TITLES = ["Routed collection", "Labelled tiles"];

function collectionExplorerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Collections"]');
}

function collectionExplorerCards(page: Page): Locator {
  return collectionExplorerFrame(page).locator("li > article");
}

/** A collection, as it is read from a catalog's files. */
interface CatalogCollection extends CatalogEntry {
  tileCount: number;
}

/** The collection explorer's words for a number of tiles, e.g. `3 tiles`. */
function describeTileCount(count: number): string {
  if (count === 1) {
    return "1 tile";
  }
  const tileCount = `${count} tiles`;
  return tileCount;
}

/** The cards of collections: each shows its collection's title, description and number of tiles. */
function describeCollectionCards(
  collections: CatalogCollection[],
): ExplorerCard[] {
  const cards: ExplorerCard[] = [];
  for (const collection of collections) {
    cards.push({
      title: collection.title,
      texts: [collection.description, describeTileCount(collection.tileCount)],
    });
  }
  return cards;
}

/** Waits until the explorer listed its collections. */
async function waitForCollectionList(page: Page): Promise<void> {
  const list = collectionExplorerFrame(page).getByRole("region", {
    name: "Collections",
  });
  await expect(list.getByRole("listitem").first()).toBeVisible();
  await expect(list).not.toHaveAttribute("aria-busy");
}

test.describe(
  "Collection explorer",
  { tag: "@frames" },
  function describeCollectionExplorer(): void {
    test("Explorer lists the catalog's collections", async function listsCatalogCollections({
      page,
    }): Promise<void> {
      const collections = await readTestCatalogCollections();
      await serveTestCatalog(page);
      await page.goto(COLLECTION_EXPLORER_RUN_LINK);

      await expectExplorerCards(
        collectionExplorerCards(page),
        describeCollectionCards(collections),
      );
    });

    test("Explorer requests no tile", async function requestsNoTile({
      page,
    }): Promise<void> {
      await serveTestCatalog(page);
      const tileUrls = recordTileRequests(page);

      await page.goto(COLLECTION_EXPLORER_RUN_LINK);
      await waitForCollectionList(page);

      expect(tileUrls).toEqual([]);
    });

    test("Select a collection", async function selectsCollection({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, serveRoutedCollection);
      await page.goto("/");
      await openSection(page, "Collections");

      await collectionExplorerFrame(page)
        .getByRole("button", { name: "View Routed collection" })
        .click();

      await expect(stageBar(page)).toContainText("Collection Viewer");
      await expect(
        collectionViewerFrame(page).getByRole("heading", {
          name: "Routed collection",
        }),
      ).toBeVisible();
      const source = new URL(TILES_COLLECTION_PATH, page.url()).href;
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=collection_viewer&target=${encodeURIComponent(source)}`,
      );
      await expect(currentItem(page)).toHaveText("Collections");
    });

    test("Collection explorer lists collections as cards", async function drawsCollectionCards({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, serveRoutedCollection);
      await page.route(LABELS_COLLECTION_GLOB, serveLabelsCollection);
      await page.goto(COLLECTION_EXPLORER_RUN_LINK);
      const cards = collectionExplorerCards(page);
      await expect(cards.getByRole("heading")).toHaveText(
        TEST_CATALOG_COLLECTION_TITLES,
      );
      const explorer = await findModFrame(page, "Collections");
      const cardColor = await explorer.evaluate(readTokenAs, [
        "--tes-card",
        "color",
      ]);

      for (const [index, title] of TEST_CATALOG_COLLECTION_TITLES.entries()) {
        const card = cards.nth(index);
        await expect(card).toHaveCSS("background-color", cardColor);
        await expect(card.getByRole("button", { name: title })).toBeVisible();
      }
    });

    test("Collection explorer shows a failure as an alert", async function drawsFailureAlert({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, answerNotFound);
      await page.goto(COLLECTION_EXPLORER_RUN_LINK);
      const alert = collectionExplorerFrame(page).getByRole("alert").first();

      await expect(alert).toContainText(
        new URL(TILES_COLLECTION_PATH, page.url()).href,
      );
      await expect(alert).toContainText("404");
      const explorer = await findModFrame(page, "Collections");
      await expect(alert).toHaveCSS(
        "border-top-color",
        await explorer.evaluate(readTokenAs, [
          "--tes-destructive",
          "border-top-color",
        ]),
      );
    });

    test("Viewer switched off", async function showsSwitchedOffViewer({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, serveRoutedCollection);
      await page.goto(
        `${EXPLORER_OFF_PREVIEW_URL}${COLLECTION_EXPLORER_RUN_LINK}`,
      );
      const explorer = collectionExplorerFrame(page);

      await explorer
        .getByRole("button", { name: "View Routed collection" })
        .click();

      await expect(explorer.getByRole("status")).toContainText(
        "collection_viewer",
      );
      await expect(stageBar(page)).toContainText("Collections");
      await expect(
        page.locator('iframe[title="Collection Viewer"]'),
      ).toHaveCount(0);
    });
  },
);

test.describe(
  "Collection explorer vanilla config",
  { tag: "@frames" },
  function describeCollectionExplorerVanillaConfig(): void {
    test(
      "Vanilla config lists the vanilla catalog's collections",
      { tag: "@instance-content" },
      async function listsVanillaCollections({ page }): Promise<void> {
        const vanillaCollections = await readVanillaCollections();
        await page.goto(COLLECTION_EXPLORER_RUN_LINK);

        await expectExplorerCards(
          collectionExplorerCards(page),
          describeCollectionCards(vanillaCollections),
        );
        const [selectedCollection] = vanillaCollections;
        await collectionExplorerFrame(page)
          .getByRole("button", {
            name: `View ${selectedCollection.title}`,
            exact: true,
          })
          .click();
        await expect(stageBar(page)).toContainText("Collection Viewer");
        await expect(
          collectionViewerFrame(page).getByRole("heading", {
            name: selectedCollection.title,
          }),
        ).toBeVisible();
      },
    );
  },
);

/** The tile viewer's fixtures, which every built app serves with it. */
const TILE_FIXTURES_PATH = "/default_mods/tile_viewer/fixtures/";

/** A fixture of the tile viewer, by its path under its fixtures folder, on the page's origin. */
function readTileFixtureUrl(page: Page, path: string): string {
  const url = new URL(`${TILE_FIXTURES_PATH}${path}`, page.url()).href;
  return url;
}

/** The run link of the tile viewer for `tile`, with `from` when it is given. */
function buildTileViewerLink(tile: string, from: string | null = null): string {
  let link = `#/run?mod=tile_viewer&tile=${encodeURIComponent(tile)}`;
  if (from !== null) {
    link += `&from=${encodeURIComponent(from)}`;
  }
  return link;
}

function tileViewerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Tile Viewer"]');
}

/** Opens Home, then follows the tile viewer's link for a fixture tile, with the fixture collection as `from` unless `withFrom` is false. */
async function openFixtureTile(
  page: Page,
  tilePath: string,
  withFrom: boolean = true,
): Promise<void> {
  await page.goto("/");
  const tile = readTileFixtureUrl(page, tilePath);
  const from = withFrom
    ? readTileFixtureUrl(page, "tiles_collection.yaml")
    : null;
  await followLink(page, buildTileViewerLink(tile, from));
}

async function answerTileViewerNotFound(route: Route): Promise<void> {
  await route.fulfill({ status: 404, body: "Not Found" });
}

/** Runs in the tile viewer's frame: whether the thumbnail of the `image` value loaded. */
function isThumbnailLoaded(): boolean {
  const thumbnail = document.querySelector("dd a > img");
  return (
    thumbnail instanceof HTMLImageElement &&
    thumbnail.complete &&
    thumbnail.naturalWidth > 0
  );
}

/** The cover the routed tile of the thumbnail tests links, with a query and upper-case extension. */
const ROUTED_COVER_URL = `${MEDIA_HOST}/covers/Kallocain.JPG?w=200`;

test.describe(
  "Tile viewer",
  { tag: "@frames" },
  function describeTileViewer(): void {
    test("View a tile", async function viewsTile({ page }): Promise<void> {
      await page.goto("/");
      const tile = readTileFixtureUrl(page, "tiles/kallocain.md");

      await followLink(page, buildTileViewerLink(tile));

      const viewer = tileViewerFrame(page);
      await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
        "Kallocain",
      );
      await expect(viewer.locator("article > small")).toHaveText(tile);
      await expect(viewer.locator("tes-tile-body")).toContainText(
        "A fixture tile of the tile viewer's tests.",
      );
      await expect(stageBar(page)).toContainText("Tile Viewer");
    });

    test("Image thumbnail", async function showsThumbnail({
      page,
    }): Promise<void> {
      await serveLinkedTiles(page, [`image: "${ROUTED_COVER_URL}"`]);
      const seenUrls = await routeImages(page, `${MEDIA_HOST}/**`);
      await page.goto(`/${buildTileViewerLink(LINKED_TILE_URL)}`);
      const viewer = tileViewerFrame(page);

      const link = viewer.getByRole("link", { name: ROUTED_COVER_URL });
      await expect(link).toBeVisible();
      await expect(link.locator("img")).toBeVisible();
      const frame = await findModFrame(page, "Tile Viewer");
      await expect
        .poll(frame.evaluate.bind(frame, isThumbnailLoaded))
        .toBe(true);
      expect(seenUrls).toEqual([ROUTED_COVER_URL]);
    });

    test("Image that fails", async function hidesBrokenThumbnail({
      page,
    }): Promise<void> {
      const missingCover = `${MEDIA_HOST}/covers/missing.jpg`;
      await serveLinkedTiles(page, [`image: "${missingCover}"`]);
      await page.route(`${MEDIA_HOST}/**`, answerTileViewerNotFound);
      await page.goto(`/${buildTileViewerLink(LINKED_TILE_URL)}`);
      const viewer = tileViewerFrame(page);

      const link = viewer.getByRole("link", { name: missingCover });
      await expect(link).toBeVisible();
      await expect(link.locator("img")).toBeHidden();
      await expect(link.locator("img")).toHaveAttribute("hidden");
    });

    test("Link to another tile in the body", async function opensLinkedTile({
      page,
    }): Promise<void> {
      await openFixtureTile(page, "tiles/kallocain.md", false);
      const viewer = tileViewerFrame(page);

      await viewer
        .locator("tes-tile-body")
        .getByRole("link", { name: "Fahrenheit 451" })
        .click();

      await expect(
        tileViewerFrame(page).getByRole("heading", { level: 1 }),
      ).toHaveText("Fahrenheit 451");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await expect(page.locator('iframe[title="Tile Viewer"]')).toHaveCount(2);

      await page.goBack();

      await expect(
        tileViewerFrame(page).getByRole("heading", { level: 1 }),
      ).toHaveText("Kallocain");
    });

    test("Next tile", async function turnsToNextTile({ page }): Promise<void> {
      await openFixtureTile(page, "tiles/kallocain.md");
      const viewer = tileViewerFrame(page);
      await expect(
        viewer.getByRole("navigation", { name: "Collection" }),
      ).toContainText("1 of 3");

      await viewer.getByRole("button", { name: "Next" }).click();

      const nextViewer = tileViewerFrame(page);
      await expect(nextViewer.getByRole("heading", { level: 1 })).toHaveText(
        "Fahrenheit 451",
      );
      await expect(
        nextViewer.getByRole("navigation", { name: "Collection" }),
      ).toContainText("2 of 3");
      await expect(page.locator('iframe[title="Tile Viewer"]')).toHaveCount(1);
      expect(new URL(page.url()).hash).toBe(
        buildTileViewerLink(
          readTileFixtureUrl(page, "tiles/fahrenheit_451.md"),
          readTileFixtureUrl(page, "tiles_collection.yaml"),
        ),
      );

      await page.goBack();

      await expect(page.locator("[data-sandbox-id]:not([hidden])")).toHaveCount(
        0,
      );
      await expect(currentItem(page)).toHaveText("Home");
    });

    test("Missing from collection", async function warnsMissingFrom({
      page,
    }): Promise<void> {
      await page.goto("/");
      const missingFrom = readTileFixtureUrl(page, "missing_collection.yaml");
      await followLink(
        page,
        buildTileViewerLink(
          readTileFixtureUrl(page, "tiles/kallocain.md"),
          missingFrom,
        ),
      );

      await expect(
        tileViewerFrame(page).getByRole("heading", { level: 1 }),
      ).toHaveText("Kallocain");
      await expectMessageCount(page, "Warnings", 1);
      const warnings = await readMessages(page, "Warnings");
      expect(warnings[0].producer).toBe("Mod");
      expect(warnings[0].source).toBe(missingFrom);
      expect(warnings[0].text).toContain("404");
    });
  },
);

/** The name of the collection the tile tests serve at the test catalog's first collection. */
const ROUTED_TILES_NAME = "Routed tiles";

/** Serves, at the test catalog's first collection, a collection of the tile viewer's first two fixture tiles, by address. */
async function serveRoutedTiles(route: Route): Promise<void> {
  const origin = new URL(route.request().url()).origin;
  const body = [
    "collection:",
    `  title: "${ROUTED_TILES_NAME}"`,
    "  tiles:",
    `    - url: "${origin}${TILE_FIXTURES_PATH}tiles/kallocain.md"`,
    `    - url: "${origin}${TILE_FIXTURES_PATH}tiles/fahrenheit_451.md"`,
  ].join("\n");
  await route.fulfill({ status: 200, body });
}

/** The name of the collection the stage bar switch test serves at the test catalog's second collection. */
const ROUTED_BOOKS_NAME = "Routed books";

/** Serves, at the test catalog's second collection, a collection of the tile viewer's three fixture tiles, by address. */
async function serveRoutedBooks(route: Route): Promise<void> {
  const origin = new URL(route.request().url()).origin;
  const body = [
    "collection:",
    `  title: "${ROUTED_BOOKS_NAME}"`,
    "  tiles:",
    `    - url: "${origin}${TILE_FIXTURES_PATH}tiles/reading_list.md"`,
    `    - url: "${origin}${TILE_FIXTURES_PATH}tiles/kallocain.md"`,
    `    - url: "${origin}${TILE_FIXTURES_PATH}tiles/fahrenheit_451.md"`,
  ].join("\n");
  await route.fulfill({ status: 200, body });
}

/** Opens the stage bar's collection list, from its capsule named `name`, and chooses the entry that says `text`. */
async function chooseStageCollection(
  page: Page,
  name: string,
  text: string,
): Promise<void> {
  await stageBar(page).getByRole("button", { name }).click();
  const list = page.locator("[data-slot=popover-content]");
  await list.getByRole("option").filter({ hasText: text }).click();
  await expect(list).toHaveCount(0);
}

test.describe(
  "Collection viewer opens tiles",
  { tag: "@frames" },
  function describeCollectionViewerTiles(): void {
    test("Open a tile from the list", async function opensTileFromList({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, serveRoutedTiles);
      await page.goto("/");
      await openSection(page, "Collections");
      await collectionExplorerFrame(page)
        .getByRole("button", { name: `View ${ROUTED_TILES_NAME}` })
        .click();

      await collectionViewerFrame(page)
        .getByRole("button", { name: "kallocain.md" })
        .click();

      const viewer = tileViewerFrame(page);
      await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
        "Kallocain",
      );
      await expect(
        viewer.getByRole("navigation", { name: "Collection" }),
      ).toContainText("1 of 2");
      const collectionSource = new URL(TILES_COLLECTION_PATH, page.url()).href;
      expect(new URL(page.url()).hash).toBe(
        buildTileViewerLink(
          readTileFixtureUrl(page, "tiles/kallocain.md"),
          collectionSource,
        ),
      );
      await expect(currentItem(page)).toHaveText("Collections");
    });

    test("Another collection chosen in the stage bar", async function switchesCollection({
      page,
    }): Promise<void> {
      await page.route(TILES_COLLECTION_GLOB, serveRoutedTiles);
      await page.route(LABELS_COLLECTION_GLOB, serveRoutedBooks);
      await page.goto("/");
      await openSection(page, "Collections");
      await collectionExplorerFrame(page)
        .getByRole("button", { name: `View ${ROUTED_TILES_NAME}` })
        .click();
      await collectionViewerFrame(page)
        .getByRole("button", { name: "fahrenheit_451.md" })
        .click();
      await expect(
        tileViewerFrame(page).getByRole("navigation", { name: "Collection" }),
      ).toContainText("2 of 2");

      await chooseStageCollection(
        page,
        "Collection: fahrenheit_451.md",
        ROUTED_BOOKS_NAME,
      );

      const viewer = tileViewerFrame(page);
      await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
        "reading_list.md",
      );
      const nav = viewer.getByRole("navigation", { name: "Collection" });
      await expect(
        nav.getByRole("button", { name: ROUTED_BOOKS_NAME }),
      ).toBeVisible();
      await expect(nav).toContainText("1 of 3");
      await expect(
        nav.getByRole("button", { name: "Previous" }),
      ).toBeDisabled();
      await expect(nav.getByRole("button", { name: "Next" })).toBeEnabled();
    });

    test("Opened from its default mosaic", async function showsDefaultMosaicPlace({
      page,
    }): Promise<void> {
      await page.goto("/#/run?mosaic=./default_mods/tile_viewer/mosaic.yaml");

      const nav = tileViewerFrame(page).getByRole("navigation", {
        name: "Collection",
      });
      await expect(
        nav.getByRole("button", { name: "Viewer tiles" }),
      ).toBeVisible();
      await expect(nav).toContainText("1 of 3");
    });

    test("Open the collection", async function opensCollectionFromBreadcrumb({
      page,
    }): Promise<void> {
      await openFixtureTile(page, "tiles/fahrenheit_451.md");
      const viewer = tileViewerFrame(page);

      await viewer
        .getByRole("navigation", { name: "Collection" })
        .getByRole("button", { name: "Viewer tiles" })
        .click();

      await expect(stageBar(page)).toContainText("Collection Viewer");
      await expect(
        collectionViewerFrame(page).getByRole("heading", {
          name: "Viewer tiles",
        }),
      ).toBeVisible();
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=collection_viewer&target=${encodeURIComponent(readTileFixtureUrl(page, "tiles_collection.yaml"))}`,
      );
    });
  },
);

const MOSAIC_EXPLORER_RUN_LINK = "/#/run?mod=mosaic_explorer";

const CATALOG_SWITCH_LABEL = "List the default mosaics of mods";

/** Opens Settings and turns "List the default mosaics of mods" to `isOn`, as a user clicks it. */
async function switchDefaultMosaics(page: Page, isOn: boolean): Promise<void> {
  await openSection(page, "Settings");
  const catalogSwitch = page.getByRole("switch", {
    name: CATALOG_SWITCH_LABEL,
  });
  await catalogSwitch.click();
  await expect(catalogSwitch).toHaveAttribute("aria-checked", String(isOn));
}

/** The card headings of the mosaic explorer, once it listed its mosaics. */
async function readMosaicTitles(page: Page): Promise<string[]> {
  await waitForMosaicList(page);
  const titles = await mosaicExplorerCards(page)
    .getByRole("heading")
    .allTextContents();
  return titles;
}

/** What a test serves at the test catalog's first mosaic, in place of the labels mosaic. The mosaic is only inspected. */
const ROUTED_MOSAIC_TEXT = `mosaic:
  title: "Routed mosaic"
  description: "A mosaic the e2e tests serve."
  mod: "./routed_mod"
`;

async function serveRoutedMosaic(route: Route): Promise<void> {
  await route.fulfill({ status: 200, body: ROUTED_MOSAIC_TEXT });
}

function mosaicExplorerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Mosaics"]');
}

function mosaicExplorerCards(page: Page): Locator {
  return mosaicExplorerFrame(page).locator("li > article");
}

function mosaicViewerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Mosaic Viewer"]');
}

/** Waits until the mosaic explorer listed its mosaics. */
async function waitForMosaicList(page: Page): Promise<void> {
  const list = mosaicExplorerFrame(page).getByRole("region", {
    name: "Mosaics",
  });
  await expect(list.getByRole("listitem").first()).toBeVisible();
  await expect(list).not.toHaveAttribute("aria-busy");
}

function recordBundleRequest(bundleUrls: string[], request: Request): void {
  const path = new URL(request.url()).pathname;
  const isOwnFile = path.startsWith("/default_mods/mosaic_explorer/");
  const isBundleFile =
    path.endsWith("mod_conf.yaml") ||
    path.endsWith("collection.yaml") ||
    path.endsWith(".md");
  if (isBundleFile && !isOwnFile) {
    bundleUrls.push(request.url());
  }
}

/** The mod files, collection files and tile files the page requests from now on, but the mosaic explorer's own. */
function recordBundleRequests(page: Page): string[] {
  const bundleUrls: string[] = [];
  page.on("request", recordBundleRequest.bind(undefined, bundleUrls));
  return bundleUrls;
}

test.describe(
  "Mosaic explorer",
  { tag: "@frames" },
  function describeMosaicExplorer(): void {
    test("Explorer lists the catalog's mosaics", async function listsCatalogMosaics({
      page,
    }): Promise<void> {
      const mosaics = await readTestCatalogMosaics();
      await serveTestCatalog(page);
      const bundleUrls = recordBundleRequests(page);
      await page.goto(MOSAIC_EXPLORER_RUN_LINK);

      await expectExplorerCards(
        mosaicExplorerCards(page),
        describeEntryCards(mosaics),
      );
      await waitForMosaicList(page);
      expect(bundleUrls).toEqual([]);
    });

    test(
      "Vanilla default mosaics",
      { tag: "@instance-content" },
      async function listsDefaultMosaics({ page }): Promise<void> {
        const vanillaTitles = await readVanillaMosaicTitles();
        const defaultMosaics = await readVanillaDefaultMosaics();
        const defaultTitles = await readVanillaDefaultMosaicTitles();
        await page.goto("/#/settings");
        await switchDefaultMosaics(page, true);
        await openSection(page, "Mosaics");

        await expect(mosaicExplorerCards(page).getByRole("heading")).toHaveText(
          [...vanillaTitles, ...defaultTitles],
        );
        const cards = mosaicExplorerCards(page);
        for (const [index, defaultMosaic] of defaultMosaics.entries()) {
          await expect(
            cards.nth(vanillaTitles.length + index).locator("small"),
          ).toHaveText(`Default mosaic of ${defaultMosaic.modTitle}`);
        }
        for (let index = 0; index < vanillaTitles.length; index += 1) {
          await expect(cards.nth(index).locator("small")).toHaveCount(0);
        }
      },
    );

    test(
      "Switch turned on behind the explorer",
      { tag: "@instance-content" },
      async function followsSwitch({ page }): Promise<void> {
        const vanillaTitles = await readVanillaMosaicTitles();
        const defaultTitles = await readVanillaDefaultMosaicTitles();
        await page.goto("/");
        await openSection(page, "Mosaics");
        expect(await readMosaicTitles(page)).toEqual(vanillaTitles);
        const explorer = await findModFrame(page, "Mosaics");
        await markFrame(explorer);

        await switchDefaultMosaics(page, true);
        await openSection(page, "Mosaics");

        await expect(mosaicExplorerCards(page).getByRole("heading")).toHaveText(
          [...vanillaTitles, ...defaultTitles],
        );
        expect(await isFrameMarked(explorer)).toBe(true);

        await switchDefaultMosaics(page, false);
        await openSection(page, "Mosaics");

        await expect(mosaicExplorerCards(page).getByRole("heading")).toHaveText(
          vanillaTitles,
        );
        expect(await isFrameMarked(explorer)).toBe(true);
      },
    );

    test("Mosaic that cannot be inspected", async function drawsMosaicFailure({
      page,
    }): Promise<void> {
      await page.route(LABELS_MOSAIC_GLOB, answerNotFound);
      await page.goto(MOSAIC_EXPLORER_RUN_LINK);
      const alert = mosaicExplorerFrame(page).getByRole("alert").first();

      await expect(alert).toContainText(
        new URL(LABELS_MOSAIC_PATH, page.url()).href,
      );
      await expect(alert).toContainText("404");
    });

    test("Open a mosaic", async function opensMosaic({ page }): Promise<void> {
      await serveMosaicExplorerOfLabels(page);
      await page.goto("/");
      await openSection(page, "Mosaics");

      await mosaicExplorerFrame(page)
        .getByRole("button", { name: `Open ${LABELS_MOSAIC_TITLE}` })
        .click();

      const tilesMod = visibleSandbox(page).frameLocator(
        `iframe[title="${TILES_TITLE}"]`,
      );
      await expect(tilesMod.getByRole("listitem")).toHaveText(["First label"]);
      expect(readRunLinkParam(page, "mosaic")).toBe(
        new URL(LABELS_MOSAIC_PATH, page.url()).href,
      );
      expect(readRunLinkParam(page, "mod")).toBeNull();
      await expect(currentItem(page)).toHaveText("Mosaics");
      await expect(page.locator('iframe[title="Mosaics"]')).toBeHidden();
    });

    test("View a mosaic", async function viewsMosaic({ page }): Promise<void> {
      await serveMosaicExplorerOfLabels(page);
      await page.goto("/");
      await openSection(page, "Mosaics");

      await mosaicExplorerFrame(page)
        .getByRole("button", { name: `View ${LABELS_MOSAIC_TITLE}` })
        .click();

      await expect(stageBar(page)).toContainText("Mosaic Viewer");
      await expect(
        mosaicViewerFrame(page).getByRole("heading", {
          level: 1,
          name: LABELS_MOSAIC_TITLE,
        }),
      ).toBeVisible();
      const source = new URL(LABELS_MOSAIC_PATH, page.url()).href;
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=mosaic_viewer&target=${encodeURIComponent(source)}`,
      );
      await expect(currentItem(page)).toHaveText("Mosaics");
    });

    test("Mosaic viewer switched off", async function showsSwitchedOffMosaicViewer({
      page,
    }): Promise<void> {
      await page.route(LABELS_MOSAIC_GLOB, serveRoutedMosaic);
      await page.goto(`${EXPLORER_OFF_PREVIEW_URL}${MOSAIC_EXPLORER_RUN_LINK}`);
      const explorer = mosaicExplorerFrame(page);

      await explorer
        .getByRole("button", { name: "View Routed mosaic" })
        .click();

      await expect(explorer.getByRole("status")).toContainText("mosaic_viewer");
      await expect(stageBar(page)).toContainText("Mosaics");
      await expect(page.locator('iframe[title="Mosaic Viewer"]')).toHaveCount(
        0,
      );
    });
  },
);

test.describe(
  "Mosaic explorer vanilla config",
  { tag: "@frames" },
  function describeMosaicExplorerVanillaConfig(): void {
    test(
      "Vanilla config lists the vanilla catalog's mosaics",
      { tag: "@instance-content" },
      async function listsVanillaMosaics({ page }): Promise<void> {
        const vanillaMosaics = await readVanillaMosaics();
        await page.goto(MOSAIC_EXPLORER_RUN_LINK);

        await expectExplorerCards(
          mosaicExplorerCards(page),
          describeEntryCards(vanillaMosaics),
        );
        const [viewedMosaic] = vanillaMosaics;
        await mosaicExplorerFrame(page)
          .getByRole("button", {
            name: `View ${viewedMosaic.title}`,
            exact: true,
          })
          .click();
        await expect(stageBar(page)).toContainText("Mosaic Viewer");
        await expect(
          mosaicViewerFrame(page).getByRole("heading", {
            level: 1,
            name: viewedMosaic.title,
          }),
        ).toBeVisible();
      },
    );
  },
);

/** Where the mosaic viewer tests serve a mosaic of the tiles mod on its three items, with two aliases and a `show` line. */
const VIEWED_MOSAIC_FILE = "mosaics/viewed.yaml";

/** The title, description and `show` line of the mosaic at `VIEWED_MOSAIC_FILE`. */
const VIEWED_MOSAIC_TITLE = "Viewed items";
const VIEWED_MOSAIC_DESCRIPTION = "The tiles mod on its three items, renamed.";
const VIEWED_MOSAIC_SHOW_LINE = {
  host: "https://images.example.net",
  reason: "Shows the item images",
};

/** The items the mosaic viewer's "Aliases" section shows for the mosaic at `VIEWED_MOSAIC_FILE`. */
const VIEWED_MOSAIC_ALIAS_ITEMS = ["title ← label", "image ← picture, photo"];

/** Where the mosaic viewer tests serve a mosaic of the tiles mod with a config override and no aliases. */
const COLUMNS_MOSAIC_FILE = "mosaics/columns.yaml";

/** The mosaics at `VIEWED_MOSAIC_FILE` and `COLUMNS_MOSAIC_FILE`, served with `serveTilesMod`. */
function buildViewedMosaicFiles(): ModFiles {
  const files: ModFiles = {
    [VIEWED_MOSAIC_FILE]: [
      "mosaic:",
      `  title: "${VIEWED_MOSAIC_TITLE}"`,
      `  description: "${VIEWED_MOSAIC_DESCRIPTION}"`,
      '  mod: "../tiles/"',
      '  collection: "../tiles/item_collection.yaml"',
      "  aliases:",
      '    title: ["label"]',
      '    image: ["picture", "photo"]',
      "  permissions:",
      "    show:",
      `      - host: "${VIEWED_MOSAIC_SHOW_LINE.host}"`,
      `        reason: "${VIEWED_MOSAIC_SHOW_LINE.reason}"`,
    ].join("\n"),
    [COLUMNS_MOSAIC_FILE]: [
      "mosaic:",
      '  title: "Eight columns"',
      '  mod: "../tiles/"',
      '  collection: "../tiles/item_collection.yaml"',
      "  config:",
      "    columns: 8",
    ].join("\n"),
  };
  return files;
}

function buildMosaicViewerLink(target: string): string {
  const link = `/#/run?mod=mosaic_viewer&target=${encodeURIComponent(target)}`;
  return link;
}

/** A section of the mosaic viewer, by its heading. */
function mosaicViewerSection(page: Page, name: string): Locator {
  return mosaicViewerFrame(page).getByRole("region", { name });
}

/** Opens the mosaic viewer on `target` and waits until its mod and collection are shown. */
async function openMosaicViewer(page: Page, target: string): Promise<void> {
  await page.goto(buildMosaicViewerLink(target));
  await expect(mosaicViewerSection(page, "Mod")).not.toHaveAttribute(
    "aria-busy",
  );
  await expect(mosaicViewerSection(page, "Collection")).not.toHaveAttribute(
    "aria-busy",
  );
}

/** `/test-mods/mosaics/unknown_alias.yaml`: the labels mosaic with an alias for a field the item type does not declare. */
const UNKNOWN_ALIAS_MOSAIC_FILE = "mosaics/unknown_alias.yaml";

function buildUnknownAliasMosaicFiles(): ModFiles {
  const files: ModFiles = {
    [UNKNOWN_ALIAS_MOSAIC_FILE]: [
      "mosaic:",
      '  title: "Unknown alias"',
      '  mod: "../tiles/"',
      '  collection: "./labels"',
      "  aliases:",
      '    title: ["label"]',
      '    colour: ["tint"]',
    ].join("\n"),
  };
  return files;
}

test.describe(
  "Mosaic viewer",
  { tag: "@frames" },
  function describeMosaicViewer(): void {
    test("View a mosaic with aliases", async function viewsAliasedMosaic({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildViewedMosaicFiles());
      const tileUrls = recordTileRequests(page);
      const reference = `.${APP_ORIGIN_MOD_PATH}${VIEWED_MOSAIC_FILE}`;

      await openMosaicViewer(page, reference);

      await expect(
        mosaicViewerSection(page, "Details").getByRole("listitem"),
      ).toHaveText(VIEWED_MOSAIC_ALIAS_ITEMS);
      const permission = mosaicViewerSection(page, "Permissions")
        .getByRole("row")
        .filter({ hasText: VIEWED_MOSAIC_SHOW_LINE.host });
      await expect(permission).toContainText(VIEWED_MOSAIC_SHOW_LINE.reason);
      await expect(permission).toContainText("granted");
      await expect(permission).not.toContainText("not granted");
      expect(tileUrls).toEqual([]);
    });

    test("Mod and collection of a mosaic", async function showsMosaicBundle({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildViewedMosaicFiles());

      await openMosaicViewer(
        page,
        `.${APP_ORIGIN_MOD_PATH}${VIEWED_MOSAIC_FILE}`,
      );

      const modSection = mosaicViewerSection(page, "Mod");
      await expect(
        modSection.getByRole("button", { name: TILES_TITLE }),
      ).toBeVisible();
      await expect(modSection).toContainText(TILES_VERSION);
      await expect(modSection).toContainText("matches");
      await expect(modSection).not.toContainText("does not match");
      const collectionSection = mosaicViewerSection(page, "Collection");
      await expect(
        collectionSection.getByRole("button", { name: "Three items" }),
      ).toBeVisible();
      await expect(collectionSection).toContainText(
        `${TILES_ITEM_TITLES.length} tiles`,
      );
    });

    test("View the books mosaic", async function viewsConfigOverride({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildViewedMosaicFiles());

      await openMosaicViewer(
        page,
        `.${APP_ORIGIN_MOD_PATH}${COLUMNS_MOSAIC_FILE}`,
      );

      await expect(mosaicViewerSection(page, "Details")).toContainText(
        "columns: 8",
      );
    });

    test("Missing collection", async function showsMissingCollection({
      page,
    }): Promise<void> {
      await openMosaicViewer(
        page,
        "./default_mods/mosaic_viewer/fixtures/missing_collection.yaml",
      );

      const viewer = mosaicViewerFrame(page);
      await expect(
        viewer.getByRole("heading", { level: 1, name: "Missing collection" }),
      ).toBeVisible();
      await expect(mosaicViewerSection(page, "Mod")).toContainText(
        "Fixture Mod",
      );
      const alert = mosaicViewerSection(page, "Collection").getByRole("alert");
      await expect(alert).toContainText(
        "/default_mods/mosaic_viewer/fixtures/no_such_collection.yaml",
      );
      await expect(alert).toContainText("404");
    });

    test("No target", async function saysNoMosaicGiven({
      page,
    }): Promise<void> {
      await page.goto("/#/run?mod=mosaic_viewer");

      const viewer = mosaicViewerFrame(page);
      await expect(viewer.getByRole("status")).toHaveText(
        "No mosaic was given.",
      );
      await expect(viewer.getByRole("button")).toHaveCount(0);
    });

    test("Mosaic with a format error", async function showsFormatError({
      page,
    }): Promise<void> {
      await page.goto(
        buildMosaicViewerLink(
          "./default_mods/mosaic_viewer/fixtures/untitled_mosaic.yaml",
        ),
      );

      await expect(mosaicViewerFrame(page).getByRole("alert")).toContainText(
        '"title" must be a non-empty string',
      );
    });

    test("Open the mosaic", async function opensLabelsMosaic({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildLabelsMosaicFiles());
      await openMosaicViewer(page, LABELS_MOSAIC_REFERENCE);

      await mosaicViewerFrame(page)
        .getByRole("button", { name: "Open mosaic" })
        .click();

      // The labelled tiles reach the tiles mod renamed by the mosaic's aliases.
      const tilesMod = visibleSandbox(page).frameLocator(
        `iframe[title="${TILES_TITLE}"]`,
      );
      await expect(tilesMod.getByRole("listitem")).toHaveText(["First label"]);
      expect(readRunLinkParam(page, "mosaic")).toBe(
        new URL(LABELS_MOSAIC_PATH, page.url()).href,
      );
      await expect(page.locator('iframe[title="Mosaic Viewer"]')).toBeHidden();
      await expect(
        page.locator('iframe[title="Mosaic Viewer"]'),
      ).toBeAttached();
    });

    test("Open the mod viewer", async function opensModViewerFromTitle({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildLabelsMosaicFiles());
      await openMosaicViewer(page, LABELS_MOSAIC_REFERENCE);

      await mosaicViewerSection(page, "Mod")
        .getByRole("button", { name: TILES_TITLE })
        .click();

      await expect(stageBar(page)).toContainText("Mod Viewer");
      await expect(
        visibleSandbox(page)
          .frameLocator('iframe[title="Mod Viewer"]')
          .getByRole("heading", { level: 1, name: TILES_TITLE }),
      ).toBeVisible();
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=mod_viewer&target=${encodeURIComponent(readTilesModSource(page))}`,
      );
    });

    test("Open the collection viewer", async function opensCollectionViewerFromTitle({
      page,
    }): Promise<void> {
      await serveTilesMod(page, buildLabelsMosaicFiles());
      await openMosaicViewer(page, LABELS_MOSAIC_REFERENCE);

      await mosaicViewerSection(page, "Collection")
        .getByRole("button", { name: "Labelled tiles" })
        .click();

      await expect(stageBar(page)).toContainText("Collection Viewer");
      await expect(
        collectionViewerFrame(page).getByRole("heading", {
          name: "Labelled tiles",
        }),
      ).toBeVisible();
      const collectionSource = new URL(
        `${APP_ORIGIN_MOD_PATH}${LABELS_COLLECTION_FILE}`,
        page.url(),
      ).href;
      expect(new URL(page.url()).hash).toBe(
        `#/run?mod=collection_viewer&target=${encodeURIComponent(collectionSource)}`,
      );
    });

    test("Check with a mosaic finding", async function showsMosaicFinding({
      page,
    }): Promise<void> {
      await serveTilesMod(page, {
        ...buildLabelsMosaicFiles(),
        ...buildUnknownAliasMosaicFiles(),
      });
      await openMosaicViewer(
        page,
        `.${APP_ORIGIN_MOD_PATH}${UNKNOWN_ALIAS_MOSAIC_FILE}`,
      );
      const viewer = mosaicViewerFrame(page);
      const checkButton = viewer.getByRole("button", { name: "Check mosaic" });

      await checkButton.click();

      const report = checkReport(viewer);
      await expect(report.getByRole("heading")).toHaveText(
        "Check passed with warnings warn",
        { timeout: DEFAULT_MOD_CHECK_TIMEOUT },
      );
      const finding = report
        .getByRole("list", { name: "Findings" })
        .getByRole("listitem");
      await expect(finding).toHaveCount(1);
      await expect(finding).toContainText("warning bundle:");
      await expect(finding).toContainText('"colour"');
      await expect(report.getByRole("list", { name: "Tests" })).toHaveCount(0);
      await expect(checkButton).toBeEnabled();
    });
  },
);

/** The color schemes a color check runs in. */
const COLOR_SCHEMES = ["light", "dark"] as const;

/** The mosaic viewer's header card: the first card of its frame. */
function mosaicViewerHeader(page: Page): Locator {
  return mosaicViewerFrame(page).getByRole("article").first();
}

/** The actions of the header card for `VIEWED_MOSAIC_FILE`, a mosaic not stored in this browser. */
const VIEWED_MOSAIC_ACTIONS = [
  "Open mosaic",
  "Edit a copy",
  "Check mosaic",
  "Download",
];

/** Opens the mosaic viewer on the mosaic at `VIEWED_MOSAIC_FILE` or `COLUMNS_MOSAIC_FILE`. */
async function openViewedMosaic(page: Page, file: string): Promise<void> {
  await serveTilesMod(page, buildViewedMosaicFiles());
  await openMosaicViewer(page, `.${APP_ORIGIN_MOD_PATH}${file}`);
}

async function readSectionBox(page: Page, name: string): Promise<ElementBox> {
  const box = await mosaicViewerSection(page, name).evaluate(readElementBox);
  return box;
}

/** Whether an element of `frame` computes a property to a token's value (see `matchesTokenValue`). */
async function readTokenMatch(
  frame: Frame,
  selectorPropertyAndToken: string[],
): Promise<boolean> {
  const matches = await frame.evaluate(
    matchesTokenValue,
    selectorPropertyAndToken,
  );
  return matches;
}

/**
 * Expects, in the light and then the dark color scheme, the first element
 * of the frame titled `frameTitle` that matches `selector` to compute
 * `property` to the value of `token`.
 */
async function expectTokenInBothSchemes(
  page: Page,
  frameTitle: string,
  selectorPropertyAndToken: string[],
): Promise<void> {
  const frame = await findModFrame(page, frameTitle);
  for (const colorScheme of COLOR_SCHEMES) {
    await page.emulateMedia({ colorScheme });
    await expect
      .poll(readTokenMatch.bind(undefined, frame, selectorPropertyAndToken), {
        message: `${selectorPropertyAndToken.join(" ")} in ${colorScheme}`,
      })
      .toBe(true);
  }
}

test.describe("Mosaic viewer layout", function describeMosaicViewerLayout(): void {
  test("Mosaic viewer header", async function drawsHeaderCard({
    page,
  }): Promise<void> {
    const reference = `.${APP_ORIGIN_MOD_PATH}${VIEWED_MOSAIC_FILE}`;
    await openViewedMosaic(page, VIEWED_MOSAIC_FILE);

    const header = mosaicViewerHeader(page);
    await expect(header.getByRole("heading", { level: 1 })).toHaveText(
      VIEWED_MOSAIC_TITLE,
    );
    await expect(header).toContainText(VIEWED_MOSAIC_DESCRIPTION);
    await expect(header).toContainText(new URL(reference, page.url()).href);
    await expect(header.getByRole("button")).toHaveText(VIEWED_MOSAIC_ACTIONS);
    const headerBox = await header.evaluate(readElementBox);
    expect((await readSectionBox(page, "Mod")).top).toBeGreaterThanOrEqual(
      headerBox.bottom,
    );
    expect(
      (await readSectionBox(page, "Collection")).top,
    ).toBeGreaterThanOrEqual(headerBox.bottom);
  });

  test("Header on a phone", async function wrapsHeaderActions({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openViewedMosaic(page, VIEWED_MOSAIC_FILE);

    const header = mosaicViewerHeader(page);
    const headerBox = await header.evaluate(readElementBox);
    const buttons = header.getByRole("button");
    await expect(buttons).toHaveText(VIEWED_MOSAIC_ACTIONS);
    for (const button of await buttons.all()) {
      const box = await button.evaluate(readElementBox);
      expect(box.left).toBeGreaterThanOrEqual(headerBox.left);
      expect(box.right).toBeLessThanOrEqual(headerBox.right);
      expect(box.bottom).toBeLessThanOrEqual(headerBox.bottom);
    }
    const frame = await findModFrame(page, "Mosaic Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Wide frame", async function pairsModAndCollection({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openViewedMosaic(page, VIEWED_MOSAIC_FILE);

    const modBox = await readSectionBox(page, "Mod");
    const collectionBox = await readSectionBox(page, "Collection");
    expectSideBySide([modBox, collectionBox]);
    const detailsBox = await readSectionBox(page, "Details");
    expect(detailsBox.top).toBeGreaterThanOrEqual(
      Math.max(modBox.bottom, collectionBox.bottom),
    );
    expect(
      (await readSectionBox(page, "Permissions")).top,
    ).toBeGreaterThanOrEqual(detailsBox.bottom);
  });

  test("Cards on a phone", async function stacksCards({ page }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openViewedMosaic(page, VIEWED_MOSAIC_FILE);

    const modBox = await readSectionBox(page, "Mod");
    expect(
      (await readSectionBox(page, "Collection")).top,
    ).toBeGreaterThanOrEqual(modBox.bottom);
    for (const card of await mosaicViewerFrame(page)
      .getByRole("article")
      .all()) {
      expect(await card.evaluate(isFullyShown)).toBe(true);
    }
    const frame = await findModFrame(page, "Mosaic Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Mod title in the mosaic viewer", async function drawsTitleAsLink({
    page,
  }): Promise<void> {
    await openViewedMosaic(page, VIEWED_MOSAIC_FILE);

    const title = mosaicViewerSection(page, "Mod").getByRole("button", {
      name: TILES_TITLE,
    });
    await expect(title).toHaveCSS("text-decoration-line", "underline");
    await expectTokenInBothSchemes(page, "Mosaic Viewer", [
      'section[aria-labelledby="mod-heading"] button[data-tes-variant="link"]',
      "color",
      "--tes-link",
    ]);
  });

  test("Mosaic without aliases", async function showsNoAliases({
    page,
  }): Promise<void> {
    await openViewedMosaic(page, COLUMNS_MOSAIC_FILE);

    const details = mosaicViewerSection(page, "Details");
    await expect(details.locator('[data-tes-part="empty"]')).toHaveText(
      "No aliases",
    );
    await expect(mosaicViewerFrame(page).locator("body")).not.toContainText(
      "(none)",
    );
    await expectTokenInBothSchemes(page, "Mosaic Viewer", [
      'section[aria-labelledby="details-heading"] [data-tes-part="empty"]',
      "color",
      "--tes-muted-foreground",
    ]);
  });
});

/** The actions of the mod viewer's header card for the tiles mod, which declares a default mosaic. */
const TILES_VIEWER_ACTIONS = [
  "Open default mosaic",
  "Run without tiles",
  "Check mod",
];

/** The terms of the mod viewer's details that the tiles mod gives a value. */
const TILES_DETAIL_TERMS = ["API range", "Tile type", "Default mosaic"];

function modViewerFrame(page: Page): FrameLocator {
  return page.frameLocator('iframe[title="Mod Viewer"]');
}

interface TermBoxes {
  term: ElementBox;
  value: ElementBox;
}

/** The boxes of a term of the mod viewer's details and of its value. */
async function readTermBoxes(page: Page, term: string): Promise<TermBoxes> {
  const termElement = modViewerFrame(page)
    .locator("dt")
    .filter({ hasText: new RegExp(`^${term}$`) });
  const boxes: TermBoxes = {
    term: await termElement.evaluate(readElementBox),
    value: await termElement
      .locator("xpath=following-sibling::dd[1]")
      .evaluate(readElementBox),
  };
  return boxes;
}

test.describe("Mod viewer layout", function describeModViewerLayout(): void {
  test("Mod viewer header", async function drawsHeaderCard({
    page,
  }): Promise<void> {
    await openViewerForTilesMod(page);

    const header = modViewerFrame(page).getByRole("article").first();
    await expect(header.getByRole("heading", { level: 1 })).toHaveText(
      TILES_TITLE,
    );
    await expect(
      header.getByText(TILES_VERSION, { exact: true }),
    ).toHaveAttribute("data-tes-variant", "secondary");
    await expect(header).toContainText(readTilesModSource(page));
    await expect(header.getByRole("button")).toHaveText(TILES_VIEWER_ACTIONS);
  });

  test("Mod details", async function putsValuesBesideTerms({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openViewerForTilesMod(page);

    for (const term of TILES_DETAIL_TERMS) {
      const boxes = await readTermBoxes(page, term);
      expect(boxes.value.top, term).toBeCloseTo(boxes.term.top, 0);
      expect(boxes.value.left, term).toBeGreaterThanOrEqual(boxes.term.right);
    }
  });

  test("Mod details on a phone", async function putsValuesBelowTerms({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openViewerForTilesMod(page);

    for (const term of TILES_DETAIL_TERMS) {
      const boxes = await readTermBoxes(page, term);
      expect(boxes.value.top, term).toBeGreaterThanOrEqual(
        boxes.term.bottom - SUB_PIXEL_TOLERANCE,
      );
    }
    const frame = await findModFrame(page, "Mod Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });
});

/** A fixture collection of the collection viewer with a description and seven tiles. */
const SHOWN_COLLECTION_REFERENCE_OF_VIEWER =
  "./default_mods/collection_viewer/fixtures/shown_collection.yaml";

test.describe("Collection viewer layout", function describeCollectionViewerLayout(): void {
  test("Collection viewer header", async function drawsHeaderCard({
    page,
  }): Promise<void> {
    await page.goto(
      buildCollectionViewerLink(SHOWN_COLLECTION_REFERENCE_OF_VIEWER),
    );
    const viewer = collectionViewerFrame(page);

    const header = viewer.getByRole("article").first();
    await expect(header.getByRole("heading", { level: 1 })).toHaveText(
      "Shown collection",
    );
    await expect(header).toContainText(
      "A fixture collection that the viewer's tests show.",
    );
    await expect(header).toContainText(
      new URL(SHOWN_COLLECTION_REFERENCE_OF_VIEWER, page.url()).href,
    );
    const tiles = viewer.getByRole("region", { name: "Tiles" });
    await expect(tiles.getByRole("row")).not.toHaveCount(0);
    const headerBox = await header.evaluate(readElementBox);
    const tilesBox = await tiles.evaluate(readElementBox);
    expect(tilesBox.top).toBeGreaterThanOrEqual(headerBox.bottom);
  });

  test("Tile name in the collection viewer", async function drawsNamesAsLinks({
    page,
  }): Promise<void> {
    await page.goto(
      buildCollectionViewerLink(SHOWN_COLLECTION_REFERENCE_OF_VIEWER),
    );
    const names = collectionViewerFrame(page)
      .getByRole("region", { name: "Tiles" })
      .getByRole("button");

    await expect(names.first()).toBeVisible();
    for (const name of await names.all()) {
      await expect(name).toHaveAttribute("data-tes-variant", "link");
    }
    await expectTokenInBothSchemes(page, "Collection Viewer", [
      'section[aria-label="Tiles"] td > button',
      "color",
      "--tes-link",
    ]);
  });
});

/** Where the collection phone test serves a collection with a tile of a long file name. */
const LONG_NAME_COLLECTION_FILE = "long_names/collection.yaml";

/** The file name of the long-named tile of the collection at `LONG_NAME_COLLECTION_FILE`. */
const LONG_TILE_NAME = "a_tile_with_a_long_name.md";

/** A collection of two tiles, one with a long file name. The viewer only inspects it, so its tiles are never requested. */
function buildLongNameCollectionFiles(): ModFiles {
  const files: ModFiles = {
    [LONG_NAME_COLLECTION_FILE]: [
      "collection:",
      '  title: "Long names"',
      "  tiles:",
      '    - path: "./short.md"',
      `    - path: "./${LONG_TILE_NAME}"`,
    ].join("\n"),
  };
  return files;
}

/** Opens the mosaic viewer on the two-permissions mosaic, served with the tiles mod. */
async function openTwoPermissionsMosaic(page: Page): Promise<void> {
  await serveTilesMod(page, buildTwoPermissionsMosaicFiles());
  await openMosaicViewer(
    page,
    `.${APP_ORIGIN_MOD_PATH}${TWO_PERMISSIONS_MOSAIC_FILE}`,
  );
}

/** The collection viewer's fixture collection with laureate-like file names, which every built app serves. */
const SHOWN_COLLECTION_REFERENCE =
  "./default_mods/collection_viewer/fixtures/shown_collection.yaml";

/** The column headings of the permission tables. */
const PERMISSION_COLUMNS = ["Category", "Host", "Reason", "Status"];

/** The rows of a table that hold cells, without its header row. */
function listValueRows(frame: FrameLocator, table: Locator): Locator {
  return table.getByRole("row").filter({ has: frame.getByRole("cell") });
}

/** Expects every cell of `rows` inside the frame's width. */
async function expectCellsInsideFrame(
  rows: Locator,
  frameWidth: number,
): Promise<void> {
  const cells = rows.getByRole("cell");
  await expect(cells.first()).toBeVisible();
  for (const cell of await cells.all()) {
    const box = await cell.evaluate(readElementBox);
    expect(box.left).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(frameWidth);
  }
}

/**
 * How far, in CSS pixels, a box may start before the previous one ends and
 * still count as beside it. Engines lay out in fractions of a pixel, so the
 * edges of touching boxes differ by rounding.
 */
const SUB_PIXEL_TOLERANCE = 0.5;

/** Expects the boxes to sit side by side, in order, on one line. */
function expectSideBySide(boxes: ElementBox[]): void {
  for (let index = 1; index < boxes.length; index++) {
    expect(boxes[index].top).toBeCloseTo(boxes[0].top, 0);
    expect(boxes[index].left).toBeGreaterThanOrEqual(
      boxes[index - 1].right - SUB_PIXEL_TOLERANCE,
    );
  }
}

async function readCellBoxes(row: Locator): Promise<ElementBox[]> {
  const boxes: ElementBox[] = [];
  for (const cell of await row.getByRole("cell").all()) {
    boxes.push(await cell.evaluate(readElementBox));
  }
  return boxes;
}

test.describe("Viewer tables stack in a narrow frame", function describeNarrowTables(): void {
  test("Collection viewer on a phone", async function stacksTileRows({
    page,
  }): Promise<void> {
    await page.setViewportSize(PHONE_VIEWPORT);
    await serveTilesMod(page, buildLongNameCollectionFiles());
    await page.goto(
      buildCollectionViewerLink(
        `.${APP_ORIGIN_MOD_PATH}${LONG_NAME_COLLECTION_FILE}`,
      ),
    );
    const viewer = collectionViewerFrame(page);

    const row = viewer.getByRole("row").filter({ hasText: LONG_TILE_NAME });
    const label = row.getByRole("cell").nth(0);
    const address = row.getByRole("cell").nth(1);
    await expect(label).toBeVisible();

    expect(await label.getByRole("button").evaluate(countLines)).toBe(1);
    const labelBox = await label.evaluate(readElementBox);
    const addressBox = await address.evaluate(readElementBox);
    expect(addressBox.top).toBeGreaterThanOrEqual(labelBox.bottom - 1);
    const frame = await findModFrame(page, "Collection Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Mosaic viewer permissions on a small phone", async function stacksMosaicPermissions({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openTwoPermissionsMosaic(page);
    const viewer = mosaicViewerFrame(page);
    const frame = await findModFrame(page, "Mosaic Viewer");

    const table = mosaicViewerSection(page, "Permissions").getByRole("table");

    await expectCellsInsideFrame(
      listValueRows(viewer, table),
      await frame.evaluate(readDocumentWidth),
    );
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Mod viewer permissions on a phone", async function stacksModPermissions({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openViewerForTilesMod(page);
    const frame = await findModFrame(page, "Mod Viewer");

    const badge = coverPermissionRow(frame).getByText("granted", {
      exact: true,
    });

    const box = await badge.evaluate(readElementBox);
    expect(box.right).toBeLessThanOrEqual(
      await frame.evaluate(readDocumentWidth),
    );
  });

  test("Wide frame keeps the columns", async function keepsColumns({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openTwoPermissionsMosaic(page);
    const viewer = mosaicViewerFrame(page);

    const table = mosaicViewerSection(page, "Permissions").getByRole("table");

    const headers = table.getByRole("columnheader");
    await expect(headers).toHaveText(PERMISSION_COLUMNS);
    const headerBoxes: ElementBox[] = [];
    for (const header of await headers.all()) {
      headerBoxes.push(await header.evaluate(readElementBox));
    }
    expectSideBySide(headerBoxes);
    expectSideBySide(await readCellBoxes(listValueRows(viewer, table).first()));
  });

  test("Cells keep their column headings", async function keepsTableRoles({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openTwoPermissionsMosaic(page);
    const viewer = mosaicViewerFrame(page);

    const table = mosaicViewerSection(page, "Permissions").getByRole("table");

    await expect(table).toHaveCount(1);
    await expect(table.getByRole("columnheader")).toHaveText(
      PERMISSION_COLUMNS,
    );
    const rows = listValueRows(viewer, table);
    await expect(rows).toHaveCount(TWO_PERMISSIONS_COUNT);
    await expect(rows.first().getByRole("cell")).toHaveCount(4);
  });
});

/** Where the separator test serves a mosaic of the tiles mod with two permissions. */
const TWO_PERMISSIONS_MOSAIC_FILE = "mosaics/two_permissions.yaml";

/** How many `show` permissions the mosaic at `TWO_PERMISSIONS_MOSAIC_FILE` declares. */
const TWO_PERMISSIONS_COUNT = 2;

/** A mosaic of the tiles mod that declares two `show` permissions, so its table has a row that is not the last. */
function buildTwoPermissionsMosaicFiles(): ModFiles {
  const files: ModFiles = {
    [TWO_PERMISSIONS_MOSAIC_FILE]: [
      "mosaic:",
      '  title: "Two permissions"',
      '  mod: "../tiles/"',
      '  collection: "../tiles/item_collection.yaml"',
      "  permissions:",
      "    show:",
      '      - host: "https://upload.wikimedia.org"',
      '        reason: "Shows the item images"',
      '      - host: "https://covers.openlibrary.org"',
      '        reason: "Shows the item covers"',
    ].join("\n"),
  };
  return files;
}

/** Expects each row of the table body to have one line under it but the last, and none between its values. */
function expectOneSeparatorPerRow(rows: RowSeparators[]): void {
  const bodyRows: RowSeparators[] = [];
  for (const row of rows) {
    if (!row.isHeader) {
      bodyRows.push(row);
    }
  }
  expect(bodyRows.length).toBeGreaterThan(1);
  for (const [index, row] of bodyRows.entries()) {
    expect(row.linesBetweenCells).toBe(0);
    expect(row.hasLineUnder).toBe(index < bodyRows.length - 1);
  }
}

test.describe("Stacked rows keep one separator each", function describeStackedSeparators(): void {
  test("Permission rows on a small phone", async function separatesPermissions({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await serveTilesMod(page, buildTwoPermissionsMosaicFiles());
    await openMosaicViewer(
      page,
      `.${APP_ORIGIN_MOD_PATH}${TWO_PERMISSIONS_MOSAIC_FILE}`,
    );
    await expect(
      mosaicViewerSection(page, "Permissions").getByRole("row"),
    ).toHaveCount(3);
    const frame = await findModFrame(page, "Mosaic Viewer");

    expectOneSeparatorPerRow(await frame.evaluate(readRowSeparators));
  });

  test("Tile rows on a phone", async function separatesTiles({
    page,
  }): Promise<void> {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.goto(buildCollectionViewerLink(SHOWN_COLLECTION_REFERENCE));
    await expect(
      collectionViewerFrame(page).getByRole("row").first(),
    ).toBeAttached();
    const frame = await findModFrame(page, "Collection Viewer");

    expectOneSeparatorPerRow(await frame.evaluate(readRowSeparators));
  });
});

/** The title of the collection the place test serves: as long as the laureates' collection's. */
const LONG_TITLE = "Nobel Prize in Literature laureates";

/** Where the place test serves its collection, on the app's origin. */
const LONG_TITLE_COLLECTION_PATH = `${APP_ORIGIN_MOD_PATH}long_title/collection.yaml`;

/** How many tiles the place test's collection lists, and where in it the shown tile is. */
const LONG_TITLE_TILE_COUNT = 17;
const LONG_TITLE_TILE_POSITION = 7;

/**
 * Serves a collection titled `LONG_TITLE` of 17 tiles, by address, whose
 * seventh is the tile viewer's fixture `tiles/kallocain.md`. The tile viewer
 * only inspects it, so the other tiles are never requested.
 */
async function serveLongTitleCollection(route: Route): Promise<void> {
  const origin = new URL(route.request().url()).origin;
  const lines = ["collection:", `  title: "${LONG_TITLE}"`, "  tiles:"];
  for (let position = 1; position <= LONG_TITLE_TILE_COUNT; position++) {
    const address =
      position === LONG_TITLE_TILE_POSITION
        ? `${origin}${TILE_FIXTURES_PATH}tiles/kallocain.md`
        : `${origin}${APP_ORIGIN_MOD_PATH}long_title/tile_${position}.md`;
    lines.push(`    - url: "${address}"`);
  }
  await route.fulfill({ status: 200, body: lines.join("\n") });
}

test.describe("Tile viewer keeps its position on one line", function describePlaceOnPhones(): void {
  test("Title on a wide frame", async function fitsTitleToText({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openFixtureTile(page, "tiles/kallocain.md");
    const place = tileViewerFrame(page).getByRole("navigation", {
      name: "Collection",
    });
    await expect(place).toContainText("1 of 3");

    const title = place.getByRole("button").first();
    const next = place.getByRole("button", { name: "Next" });

    expect(await title.evaluate(readExtraWidth)).toBeLessThanOrEqual(1);
    const placeBox = await place.evaluate(readElementBox);
    expect((await title.evaluate(readElementBox)).left).toBeCloseTo(
      placeBox.left,
      0,
    );
    expect((await next.evaluate(readElementBox)).right).toBeCloseTo(
      placeBox.right,
      0,
    );
  });

  test("Position on a phone", async function keepsPositionOnOneLine({
    page,
  }): Promise<void> {
    await page.setViewportSize(PHONE_VIEWPORT);
    await page.route(
      `**${LONG_TITLE_COLLECTION_PATH}`,
      serveLongTitleCollection,
    );
    await page.goto("/");
    const tile = readTileFixtureUrl(page, "tiles/kallocain.md");
    const from = new URL(LONG_TITLE_COLLECTION_PATH, page.url()).href;
    await followLink(page, buildTileViewerLink(tile, from));
    const place = tileViewerFrame(page).getByRole("navigation", {
      name: "Collection",
    });

    const position = place.getByText(
      `${LONG_TITLE_TILE_POSITION} of ${LONG_TITLE_TILE_COUNT}`,
      { exact: true },
    );
    await expect(position).toBeVisible();

    expect(await position.evaluate(countLines)).toBe(1);
    const title = place.getByRole("button", { name: LONG_TITLE });
    await expect(title).toHaveText(LONG_TITLE);
    expect(await title.evaluate(isFullyShown)).toBe(true);
  });
});

/** A mosaic of the tiles mod, on the app's origin, so opening and inspecting it asks nothing. */
function writeTilesMosaic(page: Page, title: string): string {
  const modAddress = new URL(`${TILES_FOLDER_PATH}/`, page.url()).href;
  const text = ["mosaic:", `  title: "${title}"`, `  mod: "${modAddress}"`, ""];
  return text.join("\n");
}

/** A stored mosaic of the tiles mod, seeded under `path` of `my-mosaics`. */
function buildStoredTilesSeed(
  page: Page,
  title: string,
  path: string,
): UserCatalogSeed {
  const entry = buildStoredSeedEntry(path);
  const seed: UserCatalogSeed = {
    entries: [entry],
    files: { [entry.address]: writeTilesMosaic(page, title) },
  };
  return seed;
}

function mosaicCard(page: Page, title: string): Locator {
  return mosaicExplorerCards(page).filter({
    has: page.getByRole("heading", { name: title }),
  });
}

interface BadgeContrast {
  text: string;
  variant: string | null;
  contrast: number;
}

/** Runs in the explorer's frame: each place badge's text color and the fill behind it. */
function readPlaceBadgeColors(): {
  text: string;
  variant: string | null;
  color: string;
  fill: string;
}[] {
  const badges: {
    text: string;
    variant: string | null;
    color: string;
    fill: string;
  }[] = [];
  for (const badge of document.querySelectorAll("article header > span")) {
    const isPlaceBadge =
      badge.textContent === "Browser" || badge.textContent === "Remote";
    if (!isPlaceBadge) {
      continue;
    }
    const card = badge.closest("article") as Element;
    const badgeFill = getComputedStyle(badge).backgroundColor;
    const isTransparent = badgeFill === "rgba(0, 0, 0, 0)";
    badges.push({
      text: badge.textContent ?? "",
      variant: badge.getAttribute("data-tes-variant"),
      color: getComputedStyle(badge).color,
      fill: isTransparent ? getComputedStyle(card).backgroundColor : badgeFill,
    });
  }
  return badges;
}

/** The place badges of the explorer of `section`, the mosaic explorer by default, with each one's contrast. */
async function readPlaceBadgeContrasts(
  page: Page,
  section = "Mosaics",
): Promise<BadgeContrast[]> {
  const frame = await findModFrame(page, section);
  const contrasts: BadgeContrast[] = [];
  for (const badge of await frame.evaluate(readPlaceBadgeColors)) {
    contrasts.push({
      text: badge.text,
      variant: badge.variant,
      contrast: readContrastRatio(badge.color, badge.fill),
    });
  }
  return contrasts;
}

async function readLowestPlaceBadgeContrast(
  page: Page,
  section = "Mosaics",
): Promise<number> {
  let lowest = Number.POSITIVE_INFINITY;
  for (const badge of await readPlaceBadgeContrasts(page, section)) {
    lowest = Math.min(lowest, badge.contrast);
  }
  return lowest;
}

test.describe("Mosaic explorer and viewer of user mosaics", function describeUserMosaics(): void {
  test("Import from the explorer", async function importsFromExplorer({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);
    const explorer = await findModFrame(page, "Mosaics");
    await markFrame(explorer);

    await mosaicExplorerFrame(page)
      .getByRole("button", { name: "Import…" })
      .click();
    const dialog = page.locator("dialog[open]");
    await dialog.getByLabel("Files to import").setInputFiles({
      name: "nobel_map.yaml",
      mimeType: "application/yaml",
      buffer: Buffer.from(writeTilesMosaic(page, "Imported books")),
    });
    await expect(dialog.getByText("New")).toBeVisible();
    await dialog.getByRole("button", { name: "Import" }).click();

    const card = mosaicCard(page, "Imported books");
    await expect(card.getByText("Browser", { exact: true })).toBeVisible();
    await expect(card.getByText("Added by you")).toBeVisible();
    expect(await isFrameMarked(explorer)).toBe(true);
  });

  test("Removed from the viewer", async function removesInViewer({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    const seed = buildStoredTilesSeed(
      page,
      "Stored books",
      "maps/stored_books.yaml",
    );
    await seedUserCatalog(page, seed);
    const address = seed.entries[0].address;

    await page.goto(
      `/#/run?mod=mosaic_viewer&target=${encodeURIComponent(address)}`,
    );

    const viewer = mosaicViewerFrame(page);
    const section = viewer.getByRole("region", { name: "Where it comes from" });
    await expect(section).toContainText("maps/stored_books.yaml");
    await expect(section).toContainText("kept only in this browser");
    await section.getByRole("button", { name: "Remove" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toContainText(
      'Remove "Stored books" from your catalog?',
    );
    await dialog.getByRole("button", { name: "Remove" }).click();
    await expect(viewer.getByRole("status")).toHaveText(
      "The mosaic was removed from your catalog.",
    );
    await expect(viewer.getByRole("button", { name: "Remove" })).toHaveCount(0);
    await expect(viewer.getByRole("button", { name: "Export" })).toHaveCount(0);
  });

  test("Badges, buttons and the section on a phone", async function laysOutOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await serveTestCatalog(page);
    await page.goto("/#/");
    const seed = buildStoredTilesSeed(
      page,
      "A stored mosaic with a rather long title that wraps on a phone",
      "maps/a/rather/long/path/to/a/stored_mosaic_with_a_long_name.yaml",
    );
    await seedUserCatalog(page, seed);

    await openSection(page, "Mosaics");
    await waitForMosaicList(page);
    const explorer = await findModFrame(page, "Mosaics");
    expect(await explorer.evaluate(canFrameScrollSideways)).toBe(false);
    for (const name of ["Import…", "Add by URL…"]) {
      const box = await mosaicExplorerFrame(page)
        .getByRole("button", { name })
        .boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(32);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        SMALL_PHONE_VIEWPORT.width,
      );
    }
    await page.goto(
      `/#/run?mod=mosaic_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const viewer = await findModFrame(page, "Mosaic Viewer");
    await expect(
      mosaicViewerFrame(page).getByRole("region", {
        name: "Where it comes from",
      }),
    ).toBeVisible();
    expect(await viewer.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Place badges in both schemes", async function checksBadgeColors({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    // The test catalog's mosaics, served, are the "Remote" ones.
    await serveTestCatalog(page);
    await page.goto("/#/");
    await seedUserCatalog(
      page,
      buildStoredTilesSeed(page, "Stored books", "stored_books.yaml"),
    );
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);

    const badges = await readPlaceBadgeContrasts(page);
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Browser", variant: "secondary" }),
    );
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Remote", variant: "outline" }),
    );
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
  });
});

/** The files of the folder `laureates`: a collection that lists two tiles, and both tiles. */
const LAUREATES_FILES = {
  "collection.yaml": [
    "collection:",
    '  title: "Laureates"',
    '  description: "Two laureates, imported with their collection."',
    "  tiles:",
    '    - path: "./tiles/a.md"',
    '    - path: "./tiles/b.md"',
    "",
  ].join("\n"),
  "tiles/a.md": '---\ntitle: "A"\n---\n\nA\n',
  "tiles/b.md": '---\ntitle: "B"\n---\n\nB\n',
};

/** A stored collection titled `title` and the stored tile it lists, seeded in the folder `my-mosaics`. */
function buildStoredCollectionSeed(title: string): UserCatalogSeed {
  const collection = buildStoredSeedEntry(
    "laureates/collection.yaml",
    "collection",
  );
  const tile = buildStoredSeedEntry("laureates/tiles/a.md", "tile");
  const seed: UserCatalogSeed = {
    entries: [collection, tile],
    files: {
      [collection.address]: [
        "collection:",
        `  title: "${title}"`,
        "  tiles:",
        '    - path: "./tiles/a.md"',
        "",
      ].join("\n"),
      [tile.address]: '---\ntitle: "A"\n---\n\nA\n',
    },
  };
  return seed;
}

function collectionCard(page: Page, title: string): Locator {
  return collectionExplorerCards(page).filter({
    has: page.getByRole("heading", { name: title }),
  });
}

test.describe("Collection explorer and viewer of user collections", function describeUserCollections(): void {
  test("Import from the collection explorer", async function importsCollection({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    await openSection(page, "Collections");
    await waitForCollectionList(page);
    const explorer = await findModFrame(page, "Collections");
    await markFrame(explorer);

    await collectionExplorerFrame(page)
      .getByRole("button", { name: "Import…" })
      .click();
    const dialog = page.locator("dialog[open]");
    await pickNamedFolder(
      dialog.getByLabel("Folder to import"),
      "laureates",
      LAUREATES_FILES,
    );
    await expect(dialog).toContainText("Lists 2 tiles: 2 new.");
    await dialog.getByRole("button", { name: "Import" }).click();

    const card = collectionCard(page, "Laureates");
    await expect(card.getByText("Browser", { exact: true })).toBeVisible();
    await expect(card.getByText("Added by you")).toBeVisible();
    await expect(card.getByText("2 tiles")).toBeVisible();
    expect(await isFrameMarked(explorer)).toBe(true);
  });

  test("Removed from the viewer, its tiles kept", async function removesKeepingTiles({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    const seed = buildStoredCollectionSeed("Stored laureates");
    await seedUserCatalog(page, seed);

    await page.goto(
      `/#/run?mod=collection_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const viewer = collectionViewerFrame(page);
    const section = viewer.getByRole("region", { name: "Where it comes from" });
    await expect(section).toContainText("laureates/collection.yaml");
    await section.getByRole("button", { name: "Remove" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toContainText(
      'Remove "Stored laureates" from your catalog?',
    );
    await dialog.getByRole("button", { name: "Remove" }).click();

    await expect(
      viewer.getByRole("status").filter({ hasText: "removed" }),
    ).toHaveText("The collection was removed from your catalog.");
    await expect(viewer.getByRole("button", { name: "Remove" })).toHaveCount(0);
    await openSection(page, "Settings");
    await expect(page.locator("[data-user-mosaics]")).toContainText(
      "You added 1 tile, stored in this browser.",
    );
  });

  test("Badges and buttons on a phone in both schemes", async function laysOutOnPhone({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    // The test catalog's collections, served, are the "Remote" ones.
    await serveTestCatalog(page);
    await page.goto("/#/");
    const seed = buildStoredCollectionSeed(
      "A stored collection with a rather long title that wraps on a phone",
    );
    await seedUserCatalog(page, seed);

    await openSection(page, "Collections");
    await waitForCollectionList(page);
    const explorer = await findModFrame(page, "Collections");
    expect(await explorer.evaluate(canFrameScrollSideways)).toBe(false);
    for (const name of ["Import…", "Add by URL…"]) {
      const box = await collectionExplorerFrame(page)
        .getByRole("button", { name })
        .boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(32);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        SMALL_PHONE_VIEWPORT.width,
      );
    }
    const card = collectionCard(
      page,
      "A stored collection with a rather long title that wraps on a phone",
    );
    const cardBox = await card.boundingBox();
    const badgeBox = await card
      .getByText("Browser", { exact: true })
      .boundingBox();
    expect((badgeBox?.x ?? 0) + (badgeBox?.width ?? 0)).toBeLessThanOrEqual(
      (cardBox?.x ?? 0) + (cardBox?.width ?? 0),
    );
    const badges = await readPlaceBadgeContrasts(page, "Collections");
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Browser", variant: "secondary" }),
    );
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Remote", variant: "outline" }),
    );
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page, "Collections"))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page, "Collections"))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);

    await page.goto(
      `/#/run?mod=collection_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const section = collectionViewerFrame(page).getByRole("region", {
      name: "Where it comes from",
    });
    for (const name of ["Update from file…", "Export", "Remove"]) {
      const box = await section.getByRole("button", { name }).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(32);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
        SMALL_PHONE_VIEWPORT.width,
      );
    }
    const viewer = await findModFrame(page, "Collection Viewer");
    expect(await viewer.evaluate(canFrameScrollSideways)).toBe(false);
  });
});

/** The mod file of a probe mod titled `title`, for the mod API the app has. */
function writeProbeModConf(title: string): string {
  const text = [
    "mod:",
    `  title: "${title}"`,
    '  version: "1.0.0"',
    '  api: "^0.4.0"',
    '  entrypoint: "./main.js"',
    "",
  ].join("\n");
  return text;
}

/** The files of the folder `bundle`: a probe mod in `my_mod/` and a mosaic that names it by a relative path. */
const MOD_BUNDLE_FILES = {
  "my_mod/mod_conf.yaml": writeProbeModConf("Bundled mod"),
  "my_mod/main.js": PROBE_MOD_CODE,
  "nobel_map.yaml": 'mosaic:\n  title: "Bundled map"\n  mod: "./my_mod"\n',
};

/** The files of a probe mod folder whose default mosaic, collection and tile are inside it, as in the sample mods. */
const DEFAULT_MOSAIC_MOD_FILES = {
  "mod_conf.yaml": `${writeProbeModConf("Copied mod")}  default_mosaic: "./mosaic.yaml"\n`,
  "main.js": PROBE_MOD_CODE,
  "mosaic.yaml":
    'mosaic:\n  title: "Copied mosaic"\n  mod: "./"\n  collection: "./books.yaml"\n',
  "books.yaml":
    'collection:\n  title: "Copied books"\n  tiles:\n    - path: "./books/a.md"\n',
  "books/a.md": '---\ntitle: "A"\n---\n\nA\n',
};

/** A stored probe mod titled `title`, with its entrypoint, seeded in the folder `my-mosaics`. */
function buildStoredModSeed(title: string): UserCatalogSeed {
  const mod = buildStoredSeedEntry("my_mod/mod_conf.yaml", "mod");
  const mainAddress = "teselarium-browser:///seeded/my_mod/main.js";
  const seed: UserCatalogSeed = {
    entries: [{ ...mod, files: [mainAddress] }],
    files: {
      [mod.address]: writeProbeModConf(title),
      [mainAddress]: PROBE_MOD_CODE,
    },
  };
  return seed;
}

function modExplorerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Mods"]');
}

/** Waits until the mod explorer listed the catalog's mods, none included. */
async function waitForModList(page: Page): Promise<void> {
  const list = modExplorerFrame(page).getByRole("region", { name: "Mods" });
  await expect(list).toBeVisible();
  await expect(list).not.toHaveAttribute("aria-busy");
}

function modCard(page: Page, title: string): Locator {
  return modExplorerFrame(page)
    .locator("li > article")
    .filter({ has: page.getByRole("heading", { name: title }) });
}

/** Expects each named button to be at least 32px tall and inside the phone's width. */
async function expectPhoneButtons(
  scope: Locator | FrameLocator,
  names: readonly string[],
): Promise<void> {
  for (const name of names) {
    const box = await scope.getByRole("button", { name }).boundingBox();
    expect(box?.height).toBeGreaterThanOrEqual(32);
    expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(
      SMALL_PHONE_VIEWPORT.width,
    );
  }
}

test.describe("Mod explorer and viewer of user mods", function describeUserMods(): void {
  test("Import a folder with a mod and its mosaic", async function importsModBundle({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    await openModsSection(page);
    await waitForModList(page);
    const explorer = await findModFrame(page, "Mods");
    await markFrame(explorer);

    await modExplorerFrame(page)
      .getByRole("button", { name: "Import…" })
      .click();
    const dialog = page.locator("dialog[open]");
    await pickNamedFolder(
      dialog.getByLabel("Folder to import"),
      "bundle",
      MOD_BUNDLE_FILES,
    );
    await expect(dialog).toContainText("Brings 1 file.");
    await dialog.getByRole("button", { name: "Import" }).click();

    const card = modCard(page, "Bundled mod");
    await expect(card.getByText("Browser", { exact: true })).toBeVisible();
    await expect(card.getByText("Added by you")).toBeVisible();
    expect(await isFrameMarked(explorer)).toBe(true);
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);
    await expect(
      mosaicCard(page, "Bundled map").getByText("Added by you"),
    ).toBeVisible();
    await mosaicOpenButton(page, "Bundled map").click();
    await expect(stageBar(page)).toContainText("Bundled mod");
    await waitForProbe(await findModFrame(page, "Bundled mod"));
  });

  test("Default mosaic with its collection", async function opensImportedDefaultMosaic({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    await openModsSection(page);
    await waitForModList(page);

    await modExplorerFrame(page)
      .getByRole("button", { name: "Import…" })
      .click();
    const dialog = page.locator("dialog[open]");
    await pickNamedFolder(
      dialog.getByLabel("Folder to import"),
      "book_copy",
      DEFAULT_MOSAIC_MOD_FILES,
    );
    await expect(dialog).toContainText("Lists 1 tile: 1 new.");
    await dialog.getByRole("button", { name: "Import" }).click();
    await modExplorerFrame(page)
      .getByRole("button", { name: "Copied mod" })
      .click();
    await modViewerFrame(page)
      .getByRole("button", { name: "Open default mosaic" })
      .click();

    await expect(
      stageBar(page).getByRole("button", { name: "Collection: Copied books" }),
    ).toBeVisible();
    await waitForProbe(await findModFrame(page, "Copied mod"));
  });

  test("Default mosaic of an imported mod follows the switch", async function listsImportedDefaultMosaic({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    await openModsSection(page);
    await waitForModList(page);
    await modExplorerFrame(page)
      .getByRole("button", { name: "Import…" })
      .click();
    const dialog = page.locator("dialog[open]");
    await pickNamedFolder(
      dialog.getByLabel("Folder to import"),
      "book_copy",
      DEFAULT_MOSAIC_MOD_FILES,
    );
    await dialog.getByRole("button", { name: "Import" }).click();
    await expect(modCard(page, "Copied mod")).toBeVisible();

    await openSection(page, "Mosaics");
    expect(await readMosaicTitles(page)).not.toContain("Copied mosaic");

    await switchDefaultMosaics(page, true);
    await openSection(page, "Mosaics");
    await expect(mosaicCard(page, "Copied mosaic").locator("small")).toHaveText(
      "Default mosaic of Copied mod",
    );
  });

  test("Removed from the mod viewer", async function removesModInViewer({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    const seed = buildStoredModSeed("Stored mod");
    await seedUserCatalog(page, seed);

    await page.goto(
      `/#/run?mod=mod_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const viewer = modViewerFrame(page);
    const section = viewer.getByRole("region", { name: "Where it comes from" });
    await expect(section).toContainText("my_mod/mod_conf.yaml");
    await section.getByRole("button", { name: "Remove" }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toContainText(
      'Remove "Stored mod" from your catalog?',
    );
    await dialog.getByRole("button", { name: "Remove" }).click();

    await expect(
      viewer.getByRole("status").filter({ hasText: "removed" }),
    ).toHaveText("The mod was removed from your catalog.");
    await expect(viewer.getByRole("button", { name: "Remove" })).toHaveCount(0);
    await expect(
      viewer.getByRole("button", { name: "Update from folder…" }),
    ).toHaveCount(0);
  });

  test("Toolbar, badges and buttons on a phone in both schemes", async function laysOutModsOnPhone({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    // The test catalog's mods, served, are the "Remote" ones.
    await serveTestCatalog(page);
    await page.goto("/#/");
    const title = "A stored mod with a rather long title that wraps on a phone";
    const seed = buildStoredModSeed(title);
    await seedUserCatalog(page, seed);

    await openModsSection(page);
    await waitForModList(page);
    const explorer = await findModFrame(page, "Mods");
    expect(await explorer.evaluate(canFrameScrollSideways)).toBe(false);
    await expectPhoneButtons(modExplorerFrame(page), [
      "Import…",
      "Add by URL…",
    ]);
    const card = modCard(page, title);
    const cardBox = await card.boundingBox();
    const badgeBox = await card
      .getByText("Browser", { exact: true })
      .boundingBox();
    expect((badgeBox?.x ?? 0) + (badgeBox?.width ?? 0)).toBeLessThanOrEqual(
      (cardBox?.x ?? 0) + (cardBox?.width ?? 0),
    );
    const badges = await readPlaceBadgeContrasts(page, "Mods");
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Browser", variant: "secondary" }),
    );
    expect(badges).toContainEqual(
      expect.objectContaining({ text: "Remote", variant: "outline" }),
    );
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page, "Mods"))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(readLowestPlaceBadgeContrast.bind(undefined, page, "Mods"))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);

    await page.goto(
      `/#/run?mod=mod_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const section = modViewerFrame(page).getByRole("region", {
      name: "Where it comes from",
    });
    await expect(section).toBeVisible();
    await expectPhoneButtons(section, [
      "Update from folder…",
      "Export",
      "Remove",
    ]);
    const viewer = await findModFrame(page, "Mod Viewer");
    expect(await viewer.evaluate(canFrameScrollSideways)).toBe(false);
  });
});

/** The titles and descriptions of the mosaics the explorer card tests store: one short description, one of a few lines. */
const SHORT_CARD = { title: "Short card", description: "One line." };
const LONG_CARD = {
  title: "Long card",
  description:
    "A description long enough to take about three lines in a card of the grid.",
};

/** A stored mosaic of the tiles mod with a title and a description, seeded under `path` of `my-mosaics`. */
function buildDescribedSeed(
  page: Page,
  cards: { title: string; description: string }[],
): UserCatalogSeed {
  const seed: UserCatalogSeed = { entries: [], files: {} };
  const modAddress = new URL(`${TILES_FOLDER_PATH}/`, page.url()).href;
  for (const [index, card] of cards.entries()) {
    const entry = buildStoredSeedEntry(`described_${index}.yaml`);
    seed.entries.push(entry);
    seed.files[entry.address] = [
      "mosaic:",
      `  title: "${card.title}"`,
      `  description: "${card.description}"`,
      `  mod: "${modAddress}"`,
      "",
    ].join("\n");
  }
  return seed;
}

/** Opens the mosaic explorer with the short and the long card stored. */
async function openExplorerWithDescribedCards(page: Page): Promise<void> {
  await serveTestCatalog(page);
  await page.goto("/#/");
  await seedUserCatalog(
    page,
    buildDescribedSeed(page, [SHORT_CARD, LONG_CARD]),
  );
  await openSection(page, "Mosaics");
  await waitForMosaicList(page);
}

/** The "Open" button of the mosaic explorer's card titled `title`. */
function mosaicOpenButton(page: Page, title: string): Locator {
  return mosaicCard(page, title).getByRole("button", {
    name: `Open ${title}`,
    exact: true,
  });
}

/** Runs on an element: the tag of its first child element, or `null`. */
function readFirstChildTag(element: Element): string | null {
  return element.firstElementChild?.tagName.toLowerCase() ?? null;
}

test.describe("Explorer cards", function describeExplorerCards(): void {
  test("Actions line up", async function alignsActions({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    await openExplorerWithDescribedCards(page);

    const shortCardBox = await mosaicCard(page, SHORT_CARD.title).evaluate(
      readElementBox,
    );
    const longCardBox = await mosaicCard(page, LONG_CARD.title).evaluate(
      readElementBox,
    );
    expect(longCardBox.top).toBeCloseTo(shortCardBox.top, 0);
    const longDescription = mosaicCard(page, LONG_CARD.title).locator("p");
    expect(await longDescription.evaluate(countLines)).toBeGreaterThan(1);
    expect(
      await mosaicCard(page, SHORT_CARD.title)
        .locator("p")
        .evaluate(countLines),
    ).toBe(1);
    const shortOpenBox = await mosaicOpenButton(
      page,
      SHORT_CARD.title,
    ).evaluate(readElementBox);
    const longOpenBox = await mosaicOpenButton(page, LONG_CARD.title).evaluate(
      readElementBox,
    );
    expect(longOpenBox.top).toBeCloseTo(shortOpenBox.top, 0);
  });

  test("Cards on a phone", async function stacksCards({ page }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openExplorerWithDescribedCards(page);

    const shortCard = mosaicCard(page, SHORT_CARD.title);
    const longCard = mosaicCard(page, LONG_CARD.title);
    const shortBox = await shortCard.evaluate(readElementBox);
    const longBox = await longCard.evaluate(readElementBox);
    expect(longBox.left).toBeCloseTo(shortBox.left, 0);
    expect(longBox.top).toBeGreaterThanOrEqual(shortBox.bottom);
    expect(await shortCard.evaluate(isFullyShown)).toBe(true);
    expect(await longCard.evaluate(isFullyShown)).toBe(true);
    const frame = await findModFrame(page, "Mosaics");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Open button of a mosaic card", async function drawsOpenIcon({
    page,
  }): Promise<void> {
    await openExplorerWithDescribedCards(page);

    const openButton = mosaicOpenButton(page, SHORT_CARD.title);
    await expect(openButton).toBeVisible();
    expect(await openButton.evaluate(readFirstChildTag)).toBe("svg");
    await expect(openButton.locator("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    await expect(openButton).toHaveText("Open");
  });

  test("Icons follow the button's color", async function colorsIcons({
    page,
  }): Promise<void> {
    await serveTilesMod(page, buildViewedMosaicFiles());
    await openMosaicViewer(
      page,
      `.${APP_ORIGIN_MOD_PATH}${VIEWED_MOSAIC_FILE}`,
    );

    await expectTokenInBothSchemes(page, "Mosaic Viewer", [
      'article[data-tes-part="page-header"] button[data-tes-variant="primary"] > svg',
      "color",
      "--tes-primary-foreground",
    ]);
  });
});

/** A check of one default mod's frame. */
type FrameCheck = (frame: Frame) => Promise<void>;

/**
 * Opens each default mod in turn, waits until it drew its content, and runs
 * the check on its frame before opening the next, which may replace it: the
 * mod explorer, the mod viewer, the collection explorer, the collection
 * viewer, the tile viewer, the mosaic explorer and the mosaic viewer.
 * Gives the number of frames checked.
 */
async function checkEveryDefaultMod(
  page: Page,
  checkFrame: FrameCheck,
): Promise<number> {
  let checkedCount = 0;
  await serveTestCatalog(page);
  await page.goto(EXPLORER_RUN_LINK);
  await expect(modExplorerCards(page).first()).toBeVisible();
  await checkFrame(await findModFrame(page, "Mods"));
  checkedCount++;
  await openViewerForTilesMod(page);
  await checkFrame(await findModFrame(page, "Mod Viewer"));
  checkedCount++;
  await page.goto(COLLECTION_EXPLORER_RUN_LINK);
  await waitForCollectionList(page);
  await checkFrame(await findModFrame(page, "Collections"));
  checkedCount++;
  await page.goto(buildCollectionViewerLink(VIEWER_FIXTURE_REFERENCE));
  await expect(
    collectionViewerFrame(page).getByRole("region", { name: "Tiles" }),
  ).toBeVisible();
  await checkFrame(await findModFrame(page, "Collection Viewer"));
  checkedCount++;
  await openFixtureTile(page, "tiles/kallocain.md");
  await expect(
    tileViewerFrame(page).getByRole("navigation", { name: "Collection" }),
  ).toBeVisible();
  await checkFrame(await findModFrame(page, "Tile Viewer"));
  checkedCount++;
  await page.goto(MOSAIC_EXPLORER_RUN_LINK);
  await waitForMosaicList(page);
  await checkFrame(await findModFrame(page, "Mosaics"));
  checkedCount++;
  await openMosaicViewer(
    page,
    "./default_mods/mosaic_viewer/fixtures/shown_mosaic.yaml",
  );
  await checkFrame(await findModFrame(page, "Mosaic Viewer"));
  checkedCount++;
  return checkedCount;
}

async function expectOwnStylesLayoutOnly(frame: Frame): Promise<void> {
  expect(await frame.evaluate(listOwnLookDeclarations), frame.url()).toEqual(
    [],
  );
}

async function expectPartsFromTokens(frame: Frame): Promise<void> {
  expect(await frame.evaluate(listPartStyleLiterals), frame.url()).toEqual([]);
}

/** Runs in a frame: an unlayered rule that sets `gap: 0` on the action rows, then the first row's computed `column-gap`, before and after it. */
function overrideActionsGap(): string[] {
  const actions = document.querySelector('[data-tes-part="actions"]');
  if (actions === null) {
    throw new Error("The frame has no action row.");
  }
  const before = getComputedStyle(actions).columnGap;
  const style = document.createElement("style");
  style.textContent = '[data-tes-part="actions"] { gap: 0; }';
  document.head.append(style);
  const gaps = [before, getComputedStyle(actions).columnGap];
  return gaps;
}

test.describe("Default mods look", function describeDefaultModsLook(): void {
  test("Own styles are layout only", async function keepsLayoutOnly({
    page,
  }): Promise<void> {
    expect(await checkEveryDefaultMod(page, expectOwnStylesLayoutOnly)).toBe(7);
  });

  test("Shared parts take their values from the tokens", async function takesTokens({
    page,
  }): Promise<void> {
    expect(await checkEveryDefaultMod(page, expectPartsFromTokens)).toBe(7);
  });

  test("A mod's style wins over a part", async function letsModWin({
    page,
  }): Promise<void> {
    await serveTilesMod(page, buildViewedMosaicFiles());
    await openMosaicViewer(
      page,
      `.${APP_ORIGIN_MOD_PATH}${VIEWED_MOSAIC_FILE}`,
    );
    const frame = await findModFrame(page, "Mosaic Viewer");

    const [before, after] = await frame.evaluate(overrideActionsGap);

    expect(before).not.toBe("0px");
    expect(after).toBe("0px");
  });
});

/** `./test-mods/mosaics/pinned.yaml`: Pinned items, a mosaic of the test catalog with a relative `mod` and `collection`. */
const PINNED_MOSAIC_REFERENCE = `.${PINNED_MOSAIC_PATH}`;

/** Opens the mosaic viewer in edit mode for a copy of Pinned items, and waits for its form. */
async function openPinnedCopy(page: Page): Promise<FrameLocator> {
  await serveTestCatalog(page);
  await page.goto(
    `/#/run?mod=mosaic_viewer&target=${encodeURIComponent(PINNED_MOSAIC_REFERENCE)}&mode=copy`,
  );
  const viewer = mosaicViewerFrame(page);
  await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
    `Copy of "${PINNED_MOSAIC_TITLE}"`,
  );
  await expect(viewer.locator('input[name="alias-place"]')).toBeVisible();
  return viewer;
}

/** Runs in the explorer's frame: the "Unexported changes" badges' text color and the fill behind them. */
function readChangedBadgeColors(): { color: string; fill: string }[] {
  const badges: { color: string; fill: string }[] = [];
  for (const badge of document.querySelectorAll(
    "article header > small + span",
  )) {
    const card = badge.closest("article") as Element;
    const badgeFill = getComputedStyle(badge).backgroundColor;
    badges.push({
      color: getComputedStyle(badge).color,
      fill:
        badgeFill === "rgba(0, 0, 0, 0)"
          ? getComputedStyle(card).backgroundColor
          : badgeFill,
    });
  }
  return badges;
}

async function readChangedBadgeContrast(page: Page): Promise<number> {
  const frame = await findModFrame(page, "Mosaics");
  let lowest = Number.POSITIVE_INFINITY;
  for (const badge of await frame.evaluate(readChangedBadgeColors)) {
    lowest = Math.min(lowest, readContrastRatio(badge.color, badge.fill));
  }
  return lowest;
}

test.describe("Editing mosaics in the viewer", function describeEditing(): void {
  test("Edit a copy of a catalog mosaic", async function savesEditedCopy({
    page,
  }): Promise<void> {
    const viewer = await openPinnedCopy(page);
    const aliasRow = viewer.locator('input[name="alias-place"]');

    await aliasRow.fill("title, name");
    await aliasRow.blur();
    await expect(viewer.locator('textarea[name="content"]')).toHaveValue(
      /place: \["title", "name"\]/,
    );
    await viewer.getByRole("button", { name: "Save", exact: true }).click();
    const dialog = page.locator("dialog[open]");
    await expect(
      dialog.getByRole("heading", { name: "Save mosaic" }),
    ).toBeVisible();
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(
      mosaicViewerFrame(page).getByRole("region", {
        name: "Where it comes from",
      }),
    ).toContainText("Unexported changes");
    await expect(
      mosaicViewerFrame(page).getByRole("button", {
        name: "Download",
        exact: true,
      }),
    ).toHaveCount(0);
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);
    const copy = mosaicExplorerCards(page).filter({
      hasText: "Unexported changes",
    });
    await expect(copy.getByRole("heading")).toHaveText(PINNED_MOSAIC_TITLE);
    await expect(copy.getByText("Added by you")).toBeVisible();
    await expect(copy.getByText("Browser", { exact: true })).toBeVisible();
    await expect(copy.getByRole("button", { name: /^Download / })).toHaveCount(
      0,
    );

    // Export from the list: the app's confirmation, the download, and no badge after it.
    await copy
      .getByRole("button", { name: `Export ${PINNED_MOSAIC_TITLE}` })
      .click();
    const exportDialog = page.locator("dialog[open]");
    const downloading = page.waitForEvent("download");
    await exportDialog.getByRole("button", { name: "Save" }).click();
    const download = await downloading;
    expect(download.suggestedFilename()).toMatch(/\.yaml$/);
    const exported = mosaicCard(page, PINNED_MOSAIC_TITLE).filter({
      hasText: "Added by you",
    });
    await expect(exported).not.toContainText("Unexported changes");
  });

  test("Form on a phone", async function laysOutFormOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const viewer = await openPinnedCopy(page);
    await viewer.getByRole("button", { name: "Add a site" }).click();

    const frame = await findModFrame(page, "Mosaic Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
    const titleLabel = viewer.locator("label", {
      has: viewer.locator('input[name="title"]'),
    });
    const labelText = await titleLabel.locator("span").boundingBox();
    const titleInput = await viewer
      .locator('input[name="title"]')
      .boundingBox();
    expect((labelText?.y ?? 0) + (labelText?.height ?? 0)).toBeLessThanOrEqual(
      titleInput?.y ?? 0,
    );
    expect((titleInput?.x ?? 0) + (titleInput?.width ?? 0)).toBeLessThanOrEqual(
      SMALL_PHONE_VIEWPORT.width,
    );
    for (const name of ["Save", "Cancel", "Form", "YAML"]) {
      const box = await viewer
        .getByRole(name === "Form" || name === "YAML" ? "tab" : "button", {
          name,
          exact: true,
        })
        .boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(32);
    }
    await viewer.getByRole("tab", { name: "YAML" }).click();
    const textarea = await viewer
      .locator('textarea[name="content"]')
      .boundingBox();
    expect((textarea?.x ?? 0) + (textarea?.width ?? 0)).toBeLessThanOrEqual(
      SMALL_PHONE_VIEWPORT.width,
    );
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Saved mosaic in both schemes", async function checksChangedBadge({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/#/");
    const seed = buildStoredTilesSeed(
      page,
      "Edited books",
      "edited_books.yaml",
    );
    seed.entries[0].provenance.changedSinceExport = true;
    await seedUserCatalog(page, seed);
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);

    const card = mosaicCard(page, "Edited books");
    const badge = card.getByText("Unexported changes");
    await expect(badge).toHaveAttribute("data-tes-variant", "warning");
    await expect
      .poll(readChangedBadgeContrast.bind(undefined, page))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect
      .poll(readChangedBadgeContrast.bind(undefined, page))
      .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
  });
});

/** `./test-mods/mosaics/six_fields.yaml`: a mosaic of a mod whose tile type declares six fields, `title` and `place` required. */
const SIX_FIELDS_MOSAIC_REFERENCE = `.${APP_ORIGIN_MOD_PATH}mosaics/six_fields.yaml`;

/** The six-field mod and its mosaic on Three items, served with the test catalog. */
function buildSixFieldsFiles(): ModFiles {
  const files: ModFiles = {
    "six_fields/mod_conf.yaml": buildModConf("Six fields", [
      '  type_path: "./six_fields_type.md"',
    ]),
    "six_fields/main.js": "export default function mount() {}\n",
    "six_fields/six_fields_type.md": [
      "---",
      "schema:",
      "  definitions:",
      "    place:",
      "      properties:",
      "        title: { type: string }",
      "        place: { type: string }",
      "      optionalProperties:",
      "        year: { type: string }",
      "        country: { type: string }",
      "        image: { type: string }",
      "        summary: { type: string }",
      "  ref: place",
      "---",
      "",
      "# Place",
      "",
    ].join("\n"),
    "mosaics/six_fields.yaml": [
      "mosaic:",
      '  title: "Six fields"',
      '  mod: "../six_fields/"',
      '  collection: "../tiles/item_collection.yaml"',
      "",
    ].join("\n"),
  };
  return files;
}

/** Opens the mosaic viewer in edit mode for a copy of the six-field mosaic, and waits for its alias fields. */
async function openSixFieldsCopy(page: Page): Promise<FrameLocator> {
  await serveTestCatalog(page, buildSixFieldsFiles());
  await page.goto(
    `/#/run?mod=mosaic_viewer&target=${encodeURIComponent(SIX_FIELDS_MOSAIC_REFERENCE)}&mode=copy`,
  );
  const viewer = mosaicViewerFrame(page);
  await expect(viewer.locator('input[name^="alias-"]')).toHaveCount(6);
  return viewer;
}

/** The left edges of the alias fields, once each: one per column. */
async function readAliasColumns(viewer: FrameLocator): Promise<number[]> {
  const lefts = new Set<number>();
  for (const input of await viewer.locator('input[name^="alias-"]').all()) {
    const box = await input.evaluate(readElementBox);
    lefts.add(Math.round(box.left));
  }
  const columns = [...lefts];
  return columns;
}

/** Runs in a frame: the color and the style of each form group's top border, and of the token `--tes-border`. */
function readGroupBorders(): string[] {
  const probe = document.createElement("div");
  probe.style.borderTopColor = "var(--tes-border)";
  document.body.append(probe);
  const token = getComputedStyle(probe).borderTopColor;
  probe.remove();
  const borders: string[] = [];
  for (const group of document.querySelectorAll("#draft-form > fieldset")) {
    const style = getComputedStyle(group);
    const color =
      style.borderTopColor === token ? "--tes-border" : style.borderTopColor;
    borders.push(`${color} ${style.borderTopStyle}`);
  }
  return borders;
}

/** Runs in a frame: the save bar's background and top border color, named after the tokens they match. */
function readSaveBarLook(): string[] {
  const bar = document.querySelector('[data-tes-part="action-bar"]');
  if (bar === null) {
    throw new Error("The mosaic viewer draws no save bar.");
  }
  const probe = document.createElement("div");
  probe.style.backgroundColor = "var(--tes-background)";
  probe.style.borderTopColor = "var(--tes-border)";
  document.body.append(probe);
  const tokens = getComputedStyle(probe);
  const style = getComputedStyle(bar);
  const look = [
    style.backgroundColor === tokens.backgroundColor
      ? "--tes-background"
      : style.backgroundColor,
    style.borderTopColor === tokens.borderTopColor
      ? "--tes-border"
      : style.borderTopColor,
  ];
  probe.remove();
  return look;
}

/** Runs in a frame: scrolls its page to the end. */
function scrollFrameToEnd(): void {
  window.scrollTo(0, document.documentElement.scrollHeight);
}

/** Runs in a frame: the frame's viewport height. */
function readFrameHeight(): number {
  return window.innerHeight;
}

/** Expects the element inside the frame's viewport, which is `frameHeight` tall. */
async function expectInFrame(
  element: Locator,
  frameHeight: number,
): Promise<ElementBox> {
  const box = await element.evaluate(readElementBox);
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeLessThanOrEqual(frameHeight);
  return box;
}

/** Expects the save bar's tile count, "Save" and "Cancel" in view, the bar at the bottom of the frame. */
async function expectSaveBarInView(
  page: Page,
  viewer: FrameLocator,
): Promise<ElementBox[]> {
  const frame = await findModFrame(page, "Mosaic Viewer");
  const frameHeight = await frame.evaluate(readFrameHeight);
  const bar = viewer.locator('[data-tes-part="action-bar"]');
  await expect(bar.locator("output")).toHaveText(/tiles match/);
  const barBox = await expectInFrame(bar, frameHeight);
  expect(barBox.bottom).toBeGreaterThan(frameHeight - 1);
  const boxes: ElementBox[] = [];
  for (const name of ["Save", "Cancel"]) {
    const button = bar.getByRole("button", { name, exact: true });
    boxes.push(await expectInFrame(button, frameHeight));
  }
  await expectInFrame(bar.locator("output"), frameHeight);
  return boxes;
}

test.describe("The mosaic editor's layout", function describeEditorLayout(): void {
  test("Groups of the form", async function groupsForm({
    page,
  }): Promise<void> {
    const viewer = await openPinnedCopy(page);
    const form = viewer.getByRole("tabpanel", { name: "Form" });

    await expect(form.getByRole("group")).toHaveCount(4);
    for (const [index, name] of [
      "General",
      "Aliases",
      "Sites",
      "Config",
    ].entries()) {
      await expect(form.getByRole("group").nth(index)).toHaveAccessibleName(
        name,
      );
    }
    await expect(
      form.getByRole("group", { name: "Aliases" }),
    ).toHaveAccessibleDescription(
      "For each field of the mod's tile type, the names the collection uses for it, separated by commas.",
    );
  });

  test("Groups in both color schemes", async function drawsGroups({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    await openPinnedCopy(page);
    const frame = await findModFrame(page, "Mosaic Viewer");
    const expected = Array<string>(4).fill("--tes-border solid");

    await waitForFrameColorScheme(frame, "light");
    expect(await frame.evaluate(readGroupBorders)).toEqual(expected);
    await page.emulateMedia({ colorScheme: "dark" });
    await waitForFrameColorScheme(frame, "dark");
    expect(await frame.evaluate(readGroupBorders)).toEqual(expected);
  });

  test("Selected Form tab", async function drawsSelectedTab({
    page,
  }): Promise<void> {
    const viewer = await openPinnedCopy(page);
    const frame = await findModFrame(page, "Mosaic Viewer");

    for (const name of ["Form", "YAML"]) {
      await expect(viewer.getByRole("tab", { name })).not.toHaveAttribute(
        "data-tes-variant",
      );
    }
    await expect(viewer.getByRole("tab", { name: "Form" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(
      await frame.evaluate(matchesTokenValue, [
        "#draft-form-tab",
        "background-color",
        "--tes-card",
      ]),
    ).toBe(true);
  });

  test("Aliases on a wide frame", async function laysOutAliasesWide({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const viewer = await openSixFieldsCopy(page);

    expect((await readAliasColumns(viewer)).length).toBeGreaterThanOrEqual(2);
    const title = viewer.getByRole("combobox", { name: "title required" });
    await expect(title).toHaveAttribute("name", "alias-title");
    const badge = viewer
      .locator("label", { has: title })
      .locator("span > span");
    await expect(badge).toHaveText("required");
    await expect(
      viewer.getByRole("combobox", { name: "year", exact: true }),
    ).toHaveAttribute("name", "alias-year");
  });

  test("Aliases on a phone", async function laysOutAliasesOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const viewer = await openSixFieldsCopy(page);

    expect(await readAliasColumns(viewer)).toHaveLength(1);
    for (const input of await viewer.locator('input[name^="alias-"]').all()) {
      const box = await input.evaluate(readElementBox);
      expect(box.right).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    }
    const frame = await findModFrame(page, "Mosaic Viewer");
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Sites on a wide frame", async function laysOutSitesWide({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const viewer = await openPinnedCopy(page);
    const sites = viewer.getByRole("group", { name: "Sites" });

    for (const heading of ["Host", "Reason"]) {
      await expect(sites.getByText(heading, { exact: true })).toHaveCount(1);
    }
    const hostHeading = await sites
      .getByText("Host", { exact: true })
      .evaluate(readElementBox);
    const reasonHeading = await sites
      .getByText("Reason", { exact: true })
      .evaluate(readElementBox);
    for (const position of [1, 2]) {
      const host = await sites
        .getByRole("textbox", { name: `Host of site ${position}`, exact: true })
        .evaluate(readElementBox);
      const reason = await sites
        .getByRole("textbox", {
          name: `Reason of site ${position}`,
          exact: true,
        })
        .evaluate(readElementBox);
      expect(Math.round(host.top)).toBe(Math.round(reason.top));
      expect(Math.round(host.left)).toBe(Math.round(hostHeading.left));
      expect(Math.round(reason.left)).toBe(Math.round(reasonHeading.left));
      expect(host.top).toBeGreaterThanOrEqual(hostHeading.bottom);
    }
    for (const label of await sites.getByText(/^(Host|Reason) of site/).all()) {
      const box = await label.evaluate(readElementBox);
      expect(box.width).toBeLessThanOrEqual(1);
    }
  });

  test("Sites on a phone", async function laysOutSitesOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const viewer = await openPinnedCopy(page);
    const sites = viewer.getByRole("group", { name: "Sites" });

    await expect(sites.getByText("Host", { exact: true })).toBeHidden();
    await expect(sites.getByText("Reason", { exact: true })).toBeHidden();
    for (const position of [1, 2]) {
      const host = await sites
        .getByRole("textbox", { name: `Host of site ${position}`, exact: true })
        .evaluate(readElementBox);
      const reason = await sites
        .getByRole("textbox", {
          name: `Reason of site ${position}`,
          exact: true,
        })
        .evaluate(readElementBox);
      expect(host.bottom).toBeLessThanOrEqual(reason.top);
      expect(host.right).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
      expect(reason.right).toBeLessThanOrEqual(SMALL_PHONE_VIEWPORT.width);
    }
  });

  test("Save without scrolling", async function keepsSaveInView({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const viewer = await openPinnedCopy(page);
    const frame = await findModFrame(page, "Mosaic Viewer");

    expect(await frame.evaluate(canFrameScroll)).toBe(true);
    await expectSaveBarInView(page, viewer);
  });

  test("Last field not covered", async function leavesRoomForBar({
    page,
  }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const viewer = await openPinnedCopy(page);
    const frame = await findModFrame(page, "Mosaic Viewer");

    await frame.evaluate(scrollFrameToEnd);

    const config = await viewer
      .getByRole("group", { name: "Config" })
      .evaluate(readElementBox);
    const bar = await viewer
      .locator('[data-tes-part="action-bar"]')
      .evaluate(readElementBox);
    expect(config.bottom).toBeLessThanOrEqual(bar.top);
  });

  test("Save bar in both color schemes", async function drawsSaveBar({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    await openPinnedCopy(page);
    const frame = await findModFrame(page, "Mosaic Viewer");
    const expected = ["--tes-background", "--tes-border"];

    await waitForFrameColorScheme(frame, "light");
    expect(await frame.evaluate(readSaveBarLook)).toEqual(expected);
    await page.emulateMedia({ colorScheme: "dark" });
    await waitForFrameColorScheme(frame, "dark");
    expect(await frame.evaluate(readSaveBarLook)).toEqual(expected);
  });

  test("Save bar on a phone", async function keepsSaveInViewOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const viewer = await openPinnedCopy(page);

    const buttons = await expectSaveBarInView(page, viewer);

    for (const box of buttons) {
      expect(box.height).toBeGreaterThanOrEqual(32);
    }
  });
});

/** Expects each of the card's buttons inside it, and at least 32px tall. */
async function expectButtonsInsideCard(card: Locator): Promise<void> {
  const cardBox = await card.evaluate(readElementBox);
  for (const button of await card.getByRole("button").all()) {
    const box = await button.evaluate(readElementBox);
    expect(box.height).toBeGreaterThanOrEqual(32);
    expect(box.left).toBeGreaterThanOrEqual(cardBox.left);
    expect(box.right).toBeLessThanOrEqual(cardBox.right);
  }
}

/** `pinned.yaml`: the last segment of Pinned items' address, which names its download. */
const PINNED_MOSAIC_FILE_NAME = "pinned.yaml";

/** The text `serveTestCatalog` serves at Pinned items' address. */
function readServedPinnedText(): string {
  const text = buildTestCatalogFiles()[`mosaics/${PINNED_MOSAIC_FILE_NAME}`];
  return text;
}

/** Presses Save in the app's save confirmation, and reads the downloaded file. */
async function saveDownload(
  page: Page,
): Promise<{ name: string; text: string }> {
  const downloading = page.waitForEvent("download");
  await page
    .locator("dialog[open]")
    .getByRole("button", { name: "Save" })
    .click();
  const download = await downloading;
  const saved = {
    name: download.suggestedFilename(),
    text: await readFile(await download.path(), "utf8"),
  };
  return saved;
}

/** The number of tiles the edited collection lists. */
const EDITED_TILE_COUNT = 10;

/** A stored collection of ten tiles with long titles, and a stored tile it does not list. */
function buildEditedCollectionSeed(): UserCatalogSeed {
  const collection = buildStoredSeedEntry(
    "laureates/collection.yaml",
    "collection",
  );
  const extra = buildStoredSeedEntry("laureates/tiles/extra.md", "tile");
  const lines = ["collection:", '  title: "Laureates"', "  tiles:"];
  const seed: UserCatalogSeed = {
    entries: [collection, extra],
    files: {
      [extra.address]: '---\ntitle: "Extra laureate"\n---\n\nExtra\n',
    },
  };
  for (let index = 1; index <= EDITED_TILE_COUNT; index += 1) {
    const path = `laureates/tiles/t${index}.md`;
    const tile = buildStoredSeedEntry(path, "tile");
    seed.entries.push(tile);
    seed.files[tile.address] =
      `---\ntitle: "Laureate number ${index}, whose name is far too long to fit on one line of a phone"\n---\n`;
    lines.push(`    - path: "./tiles/t${index}.md"`);
  }
  seed.files[collection.address] = `${lines.join("\n")}\n`;
  return seed;
}

/** Seeds the edited collection, opens the collection viewer in edit mode for it, and waits for its titled rows. */
async function openEditedCollection(page: Page): Promise<FrameLocator> {
  await page.goto("/#/");
  const seed = buildEditedCollectionSeed();
  await seedUserCatalog(page, seed);
  await page.goto(
    `/#/run?mod=collection_viewer&target=${encodeURIComponent(seed.entries[0].address)}&mode=edit`,
  );
  const viewer = collectionViewerFrame(page);
  await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
    'Edit "Laureates"',
  );
  await expect(
    viewer.getByRole("button", { name: /^Move Laureate number 1,.* up$/ }),
  ).toBeVisible();
  return viewer;
}

/** What the phone test reads of the form's tile rows. */
interface TileRowsLayout {
  rowCount: number;
  narrowestRowRatio: number;
  smallestButton: number;
  scrollsSideways: boolean;
  wrapsLabels: boolean;
}

/** Runs in the collection viewer's frame: how its form's tile rows lay out. Self-contained. */
function readTileRowsLayout(): TileRowsLayout {
  const table = document.querySelector("#draft-form table");
  if (table === null) {
    throw new Error("Expected the form's tile table");
  }
  const tableWidth = table.getBoundingClientRect().width;
  let narrowestRowRatio = Number.POSITIVE_INFINITY;
  let smallestButton = Number.POSITIVE_INFINITY;
  let wrapsLabels = true;
  const rows = table.querySelectorAll("tbody > tr");
  for (const row of rows) {
    narrowestRowRatio = Math.min(
      narrowestRowRatio,
      row.getBoundingClientRect().width / tableWidth,
    );
    const label = row.querySelector("td");
    if (label !== null && label.scrollWidth > label.clientWidth) {
      wrapsLabels = false;
    }
    for (const button of row.querySelectorAll("button")) {
      const box = button.getBoundingClientRect();
      smallestButton = Math.min(smallestButton, box.width, box.height);
    }
  }
  const root = document.documentElement;
  const layout: TileRowsLayout = {
    rowCount: rows.length,
    narrowestRowRatio,
    smallestButton,
    scrollsSideways: root.scrollWidth > root.clientWidth,
    wrapsLabels,
  };
  return layout;
}

/** Runs in a mod's frame: the focused element's outline style and width. */
function readFocusedOutlineOf(): { style: string; width: string } {
  const focused = document.activeElement ?? document.body;
  const outline = {
    style: getComputedStyle(focused).outlineStyle,
    width: getComputedStyle(focused).outlineWidth,
  };
  return outline;
}

test.describe("Editing collections in the viewer", function describeCollectionEditing(): void {
  test("Tile rows on a phone", async function stacksTileRows({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await openEditedCollection(page);
    const frame = await findModFrame(page, "Collection Viewer");

    const layout = await frame.evaluate(readTileRowsLayout);

    expect(layout.rowCount).toBe(EDITED_TILE_COUNT);
    expect(layout.narrowestRowRatio).toBeGreaterThan(0.99);
    expect(layout.smallestButton).toBeGreaterThanOrEqual(32);
    expect(layout.scrollsSideways).toBe(false);
    expect(layout.wrapsLabels).toBe(true);
  });

  test("Save bar on a phone", async function keepsCollectionSaveInView({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const viewer = await openEditedCollection(page);
    const frame = await findModFrame(page, "Collection Viewer");
    const frameHeight = await frame.evaluate(readFrameHeight);

    const bar = viewer.locator('[data-tes-part="action-bar"]');
    await expect(bar.locator("output")).toHaveText(
      `${EDITED_TILE_COUNT} tiles`,
    );
    const barBox = await expectInFrame(bar, frameHeight);
    expect(barBox.bottom).toBeGreaterThan(frameHeight - 1);
    for (const name of ["Save", "Cancel"]) {
      const box = await expectInFrame(
        bar.getByRole("button", { name, exact: true }),
        frameHeight,
      );
      expect(box.height).toBeGreaterThanOrEqual(32);
    }
  });

  test("Icon buttons' focus ring in both schemes", async function ringsIconButtons({
    page,
  }): Promise<void> {
    await page.emulateMedia({ colorScheme: "light" });
    const viewer = await openEditedCollection(page);
    const frame = await findModFrame(page, "Collection Viewer");
    const moveUp = viewer.getByRole("button", {
      name: /^Move Laureate number 2,.* up$/,
    });

    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await expect(page.locator("html")).toHaveAttribute(
        "data-tes-color-scheme",
        scheme,
      );
      await moveUp.focus();
      const outline = await frame.evaluate(readFocusedOutlineOf);
      expect(outline.style).toBe("solid");
      expect(outline.width).toBe("3px");
    }
  });

  test("Move with the keyboard", async function movesWithEnter({
    page,
  }): Promise<void> {
    const viewer = await openEditedCollection(page);
    const moveUp = viewer.getByRole("button", {
      name: /^Move Laureate number 3,.* up$/,
    });

    await moveUp.focus();
    await page.keyboard.press("Enter");

    const labels = viewer.locator("#draft-form tbody > tr > td:first-child");
    await expect(labels.nth(1)).toHaveText(/^Laureate number 3,/);
    await expect(moveUp).toBeFocused();
    await expect(viewer.locator('textarea[name="content"]')).toHaveValue(
      /t3\.md"\n {4}- path: "\.\/tiles\/t2\.md/,
    );
  });

  test("Save that adds a tile", async function savesAddedTile({
    page,
  }): Promise<void> {
    await page.goto("/#/");
    const seed = buildEditedCollectionSeed();
    await seedUserCatalog(page, seed);
    await page.goto(
      `/#/run?mod=collection_viewer&target=${encodeURIComponent(seed.entries[0].address)}`,
    );
    const viewer = collectionViewerFrame(page);
    await viewer.getByRole("button", { name: "Edit", exact: true }).click();
    await viewer.getByRole("button", { name: "Add tiles…" }).click();
    await viewer.getByLabel("Search").fill("Extra");
    await viewer
      .getByRole("checkbox", { name: "Select Extra laureate" })
      .check();
    await viewer.getByRole("button", { name: "Add", exact: true }).click();
    await expect(
      viewer.getByRole("button", { name: "Add tiles…" }),
    ).toBeFocused();
    await expect(viewer.locator('textarea[name="content"]')).toHaveValue(
      /- path: "\.\/tiles\/extra\.md"\n$/,
    );

    await viewer.getByRole("button", { name: "Save", exact: true }).click();
    const dialog = page.locator("dialog[open]");
    await expect(
      dialog.getByRole("heading", { name: "Save collection" }),
    ).toBeVisible();
    await expect(dialog.locator("[data-tile-change=added]")).toHaveText(
      "AddedExtra laureate",
    );
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toHaveCount(0);
    await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
      "Laureates",
    );
    await expect(viewer.getByText(`Showing 11 of 11 tiles`)).toBeVisible();
  });
});

test.describe("Exporting and downloading mosaics", function describeExplorerExport(): void {
  test("Download a catalog mosaic from the explorer", async function downloadsFromCard({
    page,
  }): Promise<void> {
    await serveTestCatalog(page);
    await page.goto("/#/");
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);
    const card = mosaicCard(page, PINNED_MOSAIC_TITLE);
    await expect(card.getByRole("button")).toHaveText([
      "Open",
      "View",
      "Download",
    ]);

    await card
      .getByRole("button", { name: `Download ${PINNED_MOSAIC_TITLE}` })
      .click();

    const saved = await saveDownload(page);
    expect(saved.name).toBe(PINNED_MOSAIC_FILE_NAME);
    expect(saved.text).toBe(readServedPinnedText());
  });

  test("Download from the viewer", async function downloadsFromViewer({
    page,
  }): Promise<void> {
    await serveTestCatalog(page);
    await page.goto(buildMosaicViewerLink(PINNED_MOSAIC_REFERENCE));
    const viewer = mosaicViewerFrame(page);

    await viewer.getByRole("button", { name: "Download", exact: true }).click();

    const saved = await saveDownload(page);
    expect(saved.name).toBe(PINNED_MOSAIC_FILE_NAME);
    expect(saved.text).toBe(readServedPinnedText());
  });

  test("Card buttons on a phone", async function laysOutCardButtons({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    await serveTestCatalog(page);
    await page.goto("/#/");
    await seedUserCatalog(
      page,
      buildStoredTilesSeed(page, "Edited books", "edited_books.yaml"),
    );
    await openSection(page, "Mosaics");
    await waitForMosaicList(page);

    const stored = mosaicCard(page, "Edited books");
    const sample = mosaicCard(page, PINNED_MOSAIC_TITLE);
    await expect(stored.getByRole("button")).toHaveText([
      "Open",
      "View",
      "Export",
    ]);
    await expect(sample.getByRole("button")).toHaveText([
      "Open",
      "View",
      "Download",
    ]);
    await expectButtonsInsideCard(stored);
    await expectButtonsInsideCard(sample);
    expect(
      await mosaicExplorerFrame(page)
        .locator("body")
        .evaluate(canFrameScrollSideways),
    ).toBe(false);
  });
});

const TILE_EXPLORER_RUN_LINK = "/#/run?mod=tile_explorer";

function tileExplorerFrame(page: Page): FrameLocator {
  return visibleSandbox(page).frameLocator('iframe[title="Tiles"]');
}

/** The table row of the tile labeled `label`. */
function tileRow(page: Page, label: string): Locator {
  const frame = tileExplorerFrame(page);
  return frame
    .locator("tbody > tr")
    .filter({ has: frame.getByRole("cell", { name: label, exact: true }) });
}

/** Waits until the tile explorer has read every tile: its list is not busy and its progress line is empty. */
async function waitForTileList(page: Page): Promise<void> {
  const frame = tileExplorerFrame(page);
  await expect(
    frame.getByRole("region", { name: "Tiles" }),
  ).not.toHaveAttribute("aria-busy");
  await expect(
    frame.locator('[data-tes-part="tile-finder"] + [role="status"]'),
  ).toHaveText("");
}

/** A stored tile of no collection, whose title is `title`. */
function buildStoredTileSeed(title: string): UserCatalogSeed {
  const tile = buildStoredSeedEntry("notes/stored_tile.md", "tile");
  const seed: UserCatalogSeed = {
    entries: [tile],
    files: { [tile.address]: `---\ntitle: "${title}"\n---\n\nKept here.\n` },
  };
  return seed;
}

/** A long tile title, which must wrap on a phone. */
const LONG_TILE_TITLE =
  "A stored tile with a rather long title that wraps on a phone: Kallocainmedicineofthestate";

/** What the phone test reads of the tile explorer's layout. */
interface FinderLayout {
  finder: number;
  fields: number[];
  card: number;
  /** Each row's width, as a share of its table's. */
  rowShares: number[];
  /** Whether each row's cells sit one under the other. */
  stackedRows: boolean[];
}

/** Runs in the tile explorer's frame: the widths of the finder, its fields and the table's card, and how its rows lay out. Self-contained. */
function readFinderLayout(): FinderLayout {
  const finder = document.querySelector('[data-tes-part="tile-finder"]');
  const fields: number[] = [];
  for (const field of document.querySelectorAll(
    '[data-tes-part="tile-finder"] > search > [data-tes-part="field"]',
  )) {
    fields.push(field.getBoundingClientRect().width);
  }
  const table = document.querySelector("table");
  const tableWidth = table?.getBoundingClientRect().width ?? 1;
  const rowShares: number[] = [];
  const stackedRows: boolean[] = [];
  // Self-contained, since it runs in the frame: a row is stacked when each
  // cell with a box starts below the one before it.
  for (const row of document.querySelectorAll("tbody > tr")) {
    rowShares.push(row.getBoundingClientRect().width / tableWidth);
    let previousBottom = Number.NEGATIVE_INFINITY;
    let isStacked = true;
    for (const cell of row.children) {
      const box = cell.getBoundingClientRect();
      isStacked &&= box.height === 0 || box.top >= previousBottom - 0.5;
      previousBottom = box.height === 0 ? previousBottom : box.bottom;
    }
    stackedRows.push(isStacked);
  }
  const layout: FinderLayout = {
    finder: finder?.getBoundingClientRect().width ?? 0,
    fields,
    card:
      document
        .querySelector('section[aria-label="Tiles"] > article')
        ?.getBoundingClientRect().width ?? 0,
    rowShares,
    stackedRows,
  };
  return layout;
}

/** Runs in the tile explorer's frame: each place badge in the table, its text color and the fill behind it. */
function readTableBadgeColors(): {
  text: string;
  variant: string | null;
  color: string;
  fill: string;
}[] {
  const badges: {
    text: string;
    variant: string | null;
    color: string;
    fill: string;
  }[] = [];
  const card = document.querySelector('section[aria-label="Tiles"] > article');
  const cardFill = card === null ? "" : getComputedStyle(card).backgroundColor;
  for (const badge of document.querySelectorAll(
    "td > span[data-tes-variant]",
  )) {
    const badgeFill = getComputedStyle(badge).backgroundColor;
    const isTransparent = badgeFill === "rgba(0, 0, 0, 0)";
    badges.push({
      text: badge.textContent ?? "",
      variant: badge.getAttribute("data-tes-variant"),
      color: getComputedStyle(badge).color,
      fill: isTransparent ? cardFill : badgeFill,
    });
  }
  return badges;
}

/** The place badges of the tile explorer's table, with each one's contrast. */
async function readTableBadgeContrasts(page: Page): Promise<BadgeContrast[]> {
  const frame = await findModFrame(page, "Tiles");
  const contrasts: BadgeContrast[] = [];
  for (const badge of await frame.evaluate(readTableBadgeColors)) {
    contrasts.push({
      text: badge.text,
      variant: badge.variant,
      contrast: readContrastRatio(badge.color, badge.fill),
    });
  }
  return contrasts;
}

async function readLowestTableBadgeContrast(page: Page): Promise<number> {
  let lowest = Number.POSITIVE_INFINITY;
  for (const badge of await readTableBadgeContrasts(page)) {
    lowest = Math.min(lowest, badge.contrast);
  }
  return lowest;
}

/** Runs in the tile explorer's frame: the focused element's outline style and width. */
function readFocusedOutline(): { style: string; width: string } {
  const focused = document.activeElement ?? document.body;
  const outline = {
    style: getComputedStyle(focused).outlineStyle,
    width: getComputedStyle(focused).outlineWidth,
  };
  return outline;
}

/** Focuses `control` and expects the base stylesheet's focus ring on it. */
async function expectFocusRing(page: Page, control: Locator): Promise<void> {
  await control.focus();
  const frame = await findModFrame(page, "Tiles");
  const outline = await frame.evaluate(readFocusedOutline);
  expect(outline.style).toBe("solid");
  expect(outline.width).toBe("3px");
}

/** The search field and a "View" icon button each show their focus ring. */
async function expectFocusRings(page: Page, label: string): Promise<void> {
  const frame = tileExplorerFrame(page);
  await expectFocusRing(page, frame.getByLabel("Search"));
  await expectFocusRing(
    page,
    frame.getByRole("button", { name: `View ${label}` }),
  );
}

test.describe(
  "Tile explorer",
  { tag: "@frames" },
  function describeTileExplorer(): void {
    test("Tile imported behind the tile explorer", async function importsLooseTiles({
      page,
    }): Promise<void> {
      await page.goto(TILE_EXPLORER_RUN_LINK);
      await waitForTileList(page);
      const explorer = await findModFrame(page, "Tiles");
      await markFrame(explorer);

      await tileExplorerFrame(page)
        .getByRole("button", { name: "Import…" })
        .click();
      const dialog = page.locator("dialog[open]");
      await dialog.getByLabel("Files to import").setInputFiles([
        {
          name: "a.md",
          mimeType: "text/markdown",
          buffer: Buffer.from('---\ntitle: "Loose A"\n---\n\nA\n'),
        },
        {
          name: "b.md",
          mimeType: "text/markdown",
          buffer: Buffer.from('---\ntitle: "Loose B"\n---\n\nB\n'),
        },
      ]);
      await dialog.getByRole("button", { name: "Import" }).click();

      for (const title of ["Loose A", "Loose B"]) {
        const row = tileRow(page, title);
        await expect(row.getByText("Browser", { exact: true })).toBeVisible();
        await expect(row.getByText("Added by you")).toBeVisible();
        await expect(row.getByText("No collection")).toBeVisible();
      }
      expect(await isFrameMarked(explorer)).toBe(true);
    });

    test("Explorer on a phone", async function laysOutOnPhone({
      page,
    }): Promise<void> {
      await page.setViewportSize(SMALL_PHONE_VIEWPORT);
      await page.goto("/#/");
      await seedUserCatalog(page, buildStoredTileSeed(LONG_TILE_TITLE));

      await page.goto(TILE_EXPLORER_RUN_LINK);
      await waitForTileList(page);

      const explorer = await findModFrame(page, "Tiles");
      expect(await explorer.evaluate(canFrameScrollSideways)).toBe(false);
      const layout = await explorer.evaluate(readFinderLayout);
      expect(layout.fields).toHaveLength(4);
      for (const width of [...layout.fields, layout.card]) {
        expect(Math.abs(width - layout.finder)).toBeLessThanOrEqual(1);
      }
      expect(layout.rowShares.length).toBeGreaterThan(0);
      for (const share of layout.rowShares) {
        expect(share).toBeCloseTo(1, 2);
      }
      expect(layout.stackedRows).not.toContain(false);
      const frame = tileExplorerFrame(page);
      const controls = [
        frame.getByLabel("Search"),
        frame.getByLabel("Collection"),
        frame.getByLabel("Place"),
        frame.getByLabel("Field"),
        frame.getByRole("button", { name: "Import…" }),
        frame.getByRole("button", { name: "Add by URL…" }),
      ];
      for (const control of controls) {
        const box = await control.boundingBox();
        expect(box?.height).toBeGreaterThanOrEqual(32);
      }
      const viewBox = await frame
        .getByRole("button", { name: `View ${LONG_TILE_TITLE}` })
        .boundingBox();
      expect(viewBox?.height).toBeGreaterThanOrEqual(32);
      expect(viewBox?.width).toBe(viewBox?.height);
      const labelCell = tileRow(page, LONG_TILE_TITLE).getByRole("cell", {
        name: LONG_TILE_TITLE,
        exact: true,
      });
      expect(await labelCell.evaluate(countLines)).toBeGreaterThan(1);
    });

    test("Explorer in both schemes", async function checksColors({
      page,
    }): Promise<void> {
      await page.emulateMedia({ colorScheme: "light" });
      // The test catalog's collections, served, hold the "Remote" tiles.
      await serveTestCatalog(page);
      await page.goto("/#/");
      await seedUserCatalog(page, buildStoredTileSeed("Stored tile"));

      await page.goto(TILE_EXPLORER_RUN_LINK);
      await waitForTileList(page);

      const badges = await readTableBadgeContrasts(page);
      expect(badges).toContainEqual(
        expect.objectContaining({ text: "Browser", variant: "secondary" }),
      );
      expect(badges).toContainEqual(
        expect.objectContaining({ text: "Remote", variant: "outline" }),
      );
      await expect
        .poll(readLowestTableBadgeContrast.bind(undefined, page))
        .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
      await expectFocusRings(page, "Stored tile");
      await page.emulateMedia({ colorScheme: "dark" });
      await waitForFrameColorScheme(await findModFrame(page, "Tiles"), "dark");
      await expect
        .poll(readLowestTableBadgeContrast.bind(undefined, page))
        .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
      await expectFocusRings(page, "Stored tile");
    });
  },
);

/** A stored collection, "Laureates", listing one stored tile, and three stored tiles of no collection. */
function buildSelectionSeed(): UserCatalogSeed {
  const seed = buildStoredCollectionSeed("Laureates");
  for (const name of ["Loose one", "Loose two", "Loose three"]) {
    const fileName = name.toLowerCase().replace(" ", "_");
    const tile = buildStoredSeedEntry(`loose/${fileName}.md`, "tile");
    seed.entries.push(tile);
    seed.files[tile.address] = `---\ntitle: "${name}"\n---\n\n${name}.\n`;
  }
  return seed;
}

async function openSelectionExplorer(page: Page): Promise<FrameLocator> {
  await page.goto("/#/");
  await seedUserCatalog(page, buildSelectionSeed());
  await page.goto(TILE_EXPLORER_RUN_LINK);
  await waitForTileList(page);
  return tileExplorerFrame(page);
}

/** What the phone test reads of the stacked rows and their checkboxes. */
interface SelectionLayout {
  checkboxFirst: boolean[];
  smallestTarget: number;
}

/** Runs in the tile explorer's frame: whether each stacked row starts with its checkbox, and the smallest checkbox target. Self-contained. */
function readSelectionLayout(): SelectionLayout {
  const checkboxFirst: boolean[] = [];
  let smallestTarget = Number.POSITIVE_INFINITY;
  for (const row of document.querySelectorAll(
    '[data-tes-part="tile-table"] tbody > tr',
  )) {
    const first = row.firstElementChild;
    const target = first?.querySelector('[data-tes-part="tile-check"]');
    if (row.querySelector('[role="alert"]') !== null) {
      continue;
    }
    checkboxFirst.push(target !== null && target !== undefined);
    if (target !== null && target !== undefined) {
      const box = target.getBoundingClientRect();
      smallestTarget = Math.min(smallestTarget, box.width, box.height);
    }
  }
  const layout: SelectionLayout = { checkboxFirst, smallestTarget };
  return layout;
}

/** The colors of a selected and an unselected row. */
interface SelectedRowColors {
  selectedFill: string;
  unselectedFill: string;
  selectedText: string;
}

/** Runs in the tile explorer's frame: the background and text color of the first selected row and the first other one. Self-contained. */
function readSelectedRowColors(): SelectedRowColors {
  const selected = document.querySelector(
    '[data-tes-part="tile-table"] tbody > tr[data-selected]',
  );
  const unselected = document.querySelector(
    '[data-tes-part="tile-table"] tbody > tr:not([data-selected])',
  );
  if (selected === null || unselected === null) {
    throw new Error("Expected a selected row and an unselected one");
  }
  const colors: SelectedRowColors = {
    selectedFill: getComputedStyle(selected).backgroundColor,
    unselectedFill: getComputedStyle(unselected).backgroundColor,
    selectedText: getComputedStyle(selected.querySelector("td") as Element)
      .color,
  };
  return colors;
}

async function readSelectedRowContrast(page: Page): Promise<number> {
  const frame = await findModFrame(page, "Tiles");
  const colors = await frame.evaluate(readSelectedRowColors);
  return readContrastRatio(colors.selectedText, colors.selectedFill);
}

test.describe(
  "Tile explorer selection",
  { tag: "@frames" },
  function describeTileSelection(): void {
    test("Selection on a phone", async function laysOutSelection({
      page,
    }): Promise<void> {
      await page.setViewportSize(SMALL_PHONE_VIEWPORT);
      const explorer = await openSelectionExplorer(page);

      await explorer
        .getByRole("checkbox", { name: "Select Loose one" })
        .check();
      await explorer
        .getByRole("checkbox", { name: "Select Loose two" })
        .check();

      const frame = await findModFrame(page, "Tiles");
      const layout = await frame.evaluate(readSelectionLayout);
      expect(layout.checkboxFirst.length).toBeGreaterThan(2);
      expect(layout.checkboxFirst).not.toContain(false);
      expect(layout.smallestTarget).toBeGreaterThanOrEqual(32);
      expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
      const bar = explorer.locator('[data-tes-part="action-bar"]');
      await expect(bar.locator("output")).toHaveText("2 tiles selected");
      const frameHeight = await frame.evaluate(readFrameHeight);
      const barBox = await expectInFrame(bar, frameHeight);
      expect(barBox.bottom).toBeGreaterThan(frameHeight - 1);
    });

    test("Selected row in both schemes", async function colorsSelectedRow({
      page,
    }): Promise<void> {
      await page.emulateMedia({ colorScheme: "light" });
      const explorer = await openSelectionExplorer(page);
      const checkbox = explorer.getByRole("checkbox", {
        name: "Select Loose one",
      });

      await checkbox.check();

      for (const scheme of ["light", "dark"] as const) {
        await page.emulateMedia({ colorScheme: scheme });
        const frame = await findModFrame(page, "Tiles");
        await waitForFrameColorScheme(frame, scheme);
        await expect(checkbox).toBeChecked();
        const colors = await frame.evaluate(readSelectedRowColors);
        expect(colors.selectedFill).not.toBe(colors.unselectedFill);
        await expect
          .poll(readSelectedRowContrast.bind(undefined, page))
          .toBeGreaterThanOrEqual(MINIMUM_TEXT_CONTRAST);
      }
    });

    test("Collection from three tiles", async function makesCollection({
      page,
    }): Promise<void> {
      const explorer = await openSelectionExplorer(page);
      for (const name of ["Loose one", "Loose two", "Loose three"]) {
        await explorer
          .getByRole("checkbox", { name: `Select ${name}` })
          .check();
      }

      await explorer.getByRole("button", { name: "New collection…" }).click();
      await explorer
        .locator('[data-tes-part="action-bar"] input[name="title"]')
        .fill("Favourite laureates");
      await explorer.getByRole("button", { name: "Create" }).click();
      const dialog = page.locator("dialog[open]");
      await expect(
        dialog.getByRole("heading", { name: "Save collection" }),
      ).toBeVisible();
      await expect(dialog.locator("[data-tile-change=added]")).toHaveCount(3);
      await dialog.getByRole("button", { name: "Save" }).click();

      const viewer = collectionViewerFrame(page);
      await expect(viewer.getByRole("heading", { level: 1 })).toHaveText(
        "Favourite laureates",
      );
      await expect(viewer.getByText("Showing 3 of 3 tiles")).toBeVisible();
      await page.goto(TILE_EXPLORER_RUN_LINK);
      await waitForTileList(page);
      for (const name of ["Loose one", "Loose two", "Loose three"]) {
        await expect(tileRow(page, name).getByRole("cell").nth(2)).toHaveText(
          "Favourite laureates",
        );
      }
    });

    test("Two tiles added to a collection", async function addsToCollection({
      page,
    }): Promise<void> {
      const explorer = await openSelectionExplorer(page);
      await explorer
        .getByRole("checkbox", { name: "Select Loose one" })
        .check();
      await explorer
        .getByRole("checkbox", { name: "Select Loose two" })
        .check();

      await explorer
        .getByRole("button", { name: "Add to collection…" })
        .click();
      const bar = explorer.locator('[data-tes-part="action-bar"]');
      await expect(bar.locator('select[name="collection"]')).toHaveValue(
        /laureates\/collection\.yaml$/,
      );
      await bar.getByRole("button", { name: "Add", exact: true }).click();
      const dialog = page.locator("dialog[open]");
      await expect(dialog.locator("[data-tile-change=added]")).toHaveText([
        "AddedLoose one",
        "AddedLoose two",
      ]);
      await dialog.getByRole("button", { name: "Save" }).click();

      await expect(dialog).toHaveCount(0);
      for (const name of ["Loose one", "Loose two"]) {
        await expect(tileRow(page, name).getByRole("cell").nth(2)).toHaveText(
          "Laureates",
        );
      }
      await expect(
        explorer.locator('[data-tes-part="action-bar"]'),
      ).toHaveCount(0);
    });
  },
);
