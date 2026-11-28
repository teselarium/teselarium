import { expect, test } from "./instance_content_guard.ts";
import type { Page, Request } from "@playwright/test";
import {
  answerSiteConsent,
  buildProbeFiles,
  COVER_HOST,
  expectMessageCount,
  expectMessages,
  expectNoIssues,
  findModFrame,
  findSandboxFrame,
  followLink,
  FOREIGN_HOST,
  isFrameMarked,
  LINKED_COVER_URL,
  LINKED_TILE_URL,
  markFrame,
  MEDIA_HOST,
  readMessages,
  readProbeContext,
  reloadTiles,
  routeImages,
  serveAppOriginMod,
  serveForeignMod,
  serveLinkedTiles,
  showImage,
  stageBar,
  visibleSandbox,
  waitForProbe,
} from "./mod_routes.ts";
import {
  buildLabelsCollection,
  buildLabelsMosaicFiles,
  buildNoteCollection,
  buildNoteTile,
  buildTilesModFiles,
  buildTypedProbeFiles,
  LABELS_COLLECTION_FILE,
  LABELS_MOSAIC_HASH,
  LABELS_MOSAIC_PATH,
  MISSING_TEST_MOD_FILE_PATH,
  MISSING_TEST_MOD_REFERENCE,
  openProbe,
  openTypedProbe,
  PROBE_LINK,
  readTilesModSource,
  serveExplorerOfTilesMod,
  serveTilesMod,
  TILES_COLLECTION_RUN_HASH,
  TILES_ITEM_TITLES,
  TILES_RUN_HASH,
  TILES_TITLE,
  TILES_VERSION,
} from "./test_mods.ts";
import { openModsSection, openSection, pageBody } from "./app_layout.ts";
import { servePage } from "./page_routes.ts";

const VIEWER_LINK = "#/run?mod=mod_viewer";
const EXPLORER_LINK = "#/run?mod=mod_explorer";
/** `#/run?mod=./test-mods/probe/`: the probe's run link, as a hash to follow. */
const PROBE_HASH = PROBE_LINK.slice(1);

/** `./test-mods/tiles/items/second.md`: the second item of the tiles mod, as a run link names it. */
const SECOND_ITEM_REFERENCE = "./test-mods/tiles/items/second.md";

/** The tiles mod opened with its second item as the link's `tile`. */
const TILES_TILE_RUN_HASH = `${TILES_RUN_HASH}&tile=${SECOND_ITEM_REFERENCE}`;

/**
 * `uncatalogued_tiles`: a copy of the tiles mod in a folder the test catalog
 * does not list, so the stage bar's lists never request its collection, and
 * a request for it can only come from the mod's launch.
 */
const UNCATALOGUED_TILES_FOLDER = "uncatalogued_tiles";

/** The run link of the uncatalogued tiles mod, without tiles. */
const UNCATALOGUED_TILES_RUN_HASH = `#/run?mod=./test-mods/${UNCATALOGUED_TILES_FOLDER}/`;

/** The collection of the uncatalogued tiles mod's default mosaic. */
const UNCATALOGUED_COLLECTION_PATH = `/test-mods/${UNCATALOGUED_TILES_FOLDER}/item_collection.yaml`;

/** Serves the uncatalogued tiles mod on the app's origin, and answers its images. */
async function serveUncataloguedTilesMod(page: Page): Promise<void> {
  await serveTilesMod(page, buildTilesModFiles(UNCATALOGUED_TILES_FOLDER));
}

/** Whether a request asked for the uncatalogued tiles mod's collection. */
function hasRequestedUncataloguedCollection(requestedUrls: string[]): boolean {
  for (const url of requestedUrls) {
    if (new URL(url).pathname === UNCATALOGUED_COLLECTION_PATH) {
      return true;
    }
  }
  return false;
}

/** `#/run?mod=./test-mods/other/`: the run link of a second probe, `other`. */
const OTHER_PROBE_HASH = "#/run?mod=./test-mods/other/";

function collectRequestedUrls(page: Page): string[] {
  const requestedUrls: string[] = [];
  page.on("request", recordRequestUrl.bind(undefined, requestedUrls));
  return requestedUrls;
}

function recordRequestUrl(requestedUrls: string[], request: Request): void {
  requestedUrls.push(request.url());
}

/** Serves the probe and a second probe, `other`, on the app's origin. */
async function serveTwoProbes(page: Page): Promise<void> {
  await serveAppOriginMod(page, {
    ...buildProbeFiles("probe"),
    ...buildProbeFiles("other"),
  });
}

function readVisibleId(page: Page): Promise<string | null> {
  return visibleSandbox(page).getAttribute("data-sandbox-id");
}

/** Stores a value in the frame's memory, so a test can tell that the frame kept its state. */
function rememberValue(): void {
  (globalThis as { remembered?: number }).remembered = 42;
}

function readRememberedValue(): number | undefined {
  return (globalThis as { remembered?: number }).remembered;
}

test.describe("Open a mod from a run link", function describeRunLinks(): void {
  test("Link with a mod and a collection", async function opensWithCollection({
    page,
  }): Promise<void> {
    await serveTilesMod(page);

    await page.goto(`/${TILES_COLLECTION_RUN_HASH}`);

    await expect(stageBar(page)).toContainText(TILES_TITLE);
    await expect(stageBar(page)).not.toContainText(TILES_VERSION);
    const frame = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
    await expect(frame.getByRole("listitem")).toHaveText(TILES_ITEM_TITLES);
  });

  test("Link without a collection", async function opensWithoutCollection({
    page,
  }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveUncataloguedTilesMod(page);

    await page.goto(`/${UNCATALOGUED_TILES_RUN_HASH}`);

    await expect(
      page
        .frameLocator(`iframe[title="${TILES_TITLE}"]`)
        .getByText("There are no tiles to show."),
    ).toBeVisible();
    expect(hasRequestedUncataloguedCollection(requestedUrls)).toBe(false);
  });

  test("Encoded values", async function opensEncodedLink({
    page,
  }): Promise<void> {
    await serveTilesMod(page);
    await page.goto(`/${EXPLORER_LINK}`);
    const source = readTilesModSource(page);

    await followLink(page, `#/run?mod=${encodeURIComponent(source)}`);

    await expect(stageBar(page)).toContainText(TILES_TITLE);
    expect(new URL(page.url()).hash).toBe(
      `#/run?mod=${encodeURIComponent(source)}`,
    );
  });
});

test.describe("Open a single tile", function describeSingleTile(): void {
  test("Link with a tile", async function opensWithTile({
    page,
  }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveUncataloguedTilesMod(page);

    await page.goto(
      `/${UNCATALOGUED_TILES_RUN_HASH}&tile=./test-mods/${UNCATALOGUED_TILES_FOLDER}/items/second.md`,
    );

    const frame = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
    await expect(frame.getByRole("listitem")).toHaveText(["Second item"]);
    expect(hasRequestedUncataloguedCollection(requestedUrls)).toBe(false);
  });

  test("Media of the tile", async function loadsTileMedia({
    page,
  }): Promise<void> {
    await serveLinkedTiles(page, [`image: "${LINKED_COVER_URL}"`]);
    const seenUrls = await routeImages(page, `${MEDIA_HOST}/**`);
    await serveAppOriginMod(page, buildProbeFiles("probe"));
    await page.goto(
      `${PROBE_LINK}&tile=${encodeURIComponent(LINKED_TILE_URL)}`,
    );
    const frame = await findModFrame(page, "probe");
    await waitForProbe(frame);

    expect(await frame.evaluate(showImage, LINKED_COVER_URL)).toBe(true);
    expect(seenUrls).toEqual([LINKED_COVER_URL]);
    await expectNoIssues(page);
  });

  test("Shared tile link after a reload", async function opensSharedTileLink({
    page,
    context,
  }): Promise<void> {
    await serveTilesMod(page);
    await page.goto(`/${TILES_TILE_RUN_HASH}`);
    const frame = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
    await expect(frame.getByRole("listitem")).toHaveText(["Second item"]);
    const sharedLink = page.url();

    const newPage = await context.newPage();
    await serveTilesMod(newPage);
    await newPage.goto(sharedLink);

    const newFrame = newPage.frameLocator(`iframe[title="${TILES_TITLE}"]`);
    await expect(newFrame.getByRole("listitem")).toHaveText(["Second item"]);
  });
});

test.describe("A link has a collection or a tile", function describeConflict(): void {
  test("Both in a link", async function refusesBoth({ page }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveTilesMod(page);

    await page.goto(
      `/${TILES_COLLECTION_RUN_HASH}&tile=${SECOND_ITEM_REFERENCE}`,
    );

    await expect(page.getByRole("alert")).toContainText(
      "A link cannot have both a collection and a tile.",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    for (const url of requestedUrls) {
      expect(url).not.toContain("item_collection.yaml");
      expect(url).not.toContain("second.md");
    }
  });
});

test.describe("Open a mosaic from a run link", function describeMosaicLinks(): void {
  test("Mosaic of the tiles mod", async function opensMosaic({
    page,
  }): Promise<void> {
    await serveTilesMod(page, buildLabelsMosaicFiles());

    await page.goto(`/${LABELS_MOSAIC_HASH}&from=x`);

    const frame = page.frameLocator(`iframe[title="${TILES_TITLE}"]`);
    await expect(frame.getByRole("listitem")).toHaveText(["First label"]);
    const address = new URL(page.url());
    expect(address.hash).toBe(`${LABELS_MOSAIC_HASH}&from=x`);
  });
});

const IMAGES_HOST = "https://images.example.net";

/** `./test-mods/mosaics/images.yaml`: a mosaic of the probe that declares `show` for `IMAGES_HOST`. */
const SITES_MOSAIC_REFERENCE = "./test-mods/mosaics/images.yaml";

/** The second probe opened with the images mosaic as `sites`. */
const SITES_HASH = `${OTHER_PROBE_HASH}&sites=${SITES_MOSAIC_REFERENCE}`;

/** Serves the probe, the second probe and the images mosaic of the probe, and answers the images. */
async function serveSitesMosaic(page: Page): Promise<void> {
  await routeImages(page, `${IMAGES_HOST}/**`);
  await serveAppOriginMod(page, {
    ...buildProbeFiles("probe"),
    ...buildProbeFiles("other"),
    "mosaics/images.yaml": [
      "mosaic:",
      '  title: "Images"',
      '  mod: "../probe/"',
      "  permissions:",
      "    show:",
      `      - host: "${IMAGES_HOST}"`,
      '        reason: "Shows the images"',
    ].join("\n"),
  });
}

test.describe("Sites of a mosaic in a run link", function describeSitesLinks(): void {
  test("Shared link after a reload", async function opensSharedSitesLink({
    page,
    context,
  }): Promise<void> {
    await serveSitesMosaic(page);
    await page.goto(`/${SITES_HASH}`);
    const frame = await findModFrame(page, "other");
    await waitForProbe(frame);
    const granted = await frame.evaluate(readProbeContext);
    const sharedLink = page.url();

    const newPage = await context.newPage();
    await serveSitesMosaic(newPage);
    await newPage.goto(sharedLink);
    const newFrame = await findModFrame(newPage, "other");
    await waitForProbe(newFrame);

    expect(sharedLink).toContain("sites=");
    const newContext = await newFrame.evaluate(readProbeContext);
    expect(newContext.permissions).toEqual(granted.permissions);
    expect(newContext.permissions).toMatchObject({
      granted: [{ category: "show", host: IMAGES_HOST }],
    });
    expect(await newFrame.evaluate(showImage, `${IMAGES_HOST}/a.jpg`)).toBe(
      true,
    );
  });

  test("Missing sites mosaic", async function warnsMissingSites({
    page,
  }): Promise<void> {
    await serveAppOriginMod(page, buildProbeFiles("other"));

    await page.goto(
      `/${OTHER_PROBE_HASH}&sites=./test-mods/mosaics/missing.yaml`,
    );
    const frame = await findModFrame(page, "other");
    await waitForProbe(frame);
    const mosaicSource = new URL("/test-mods/mosaics/missing.yaml", page.url())
      .href;

    await expectMessageCount(page, "Warnings", 1);
    const warnings = await readMessages(page, "Warnings");
    expect(warnings[0].producer).toBe("App");
    expect(warnings[0].source).toBe(mosaicSource);
    expect(warnings[0].text).toContain("404");
    expect(warnings[0].text).toContain("Its sites were not granted.");
  });
});

test.describe("A mosaic link has no mod, collection or tile", function describeMosaicConflict(): void {
  test("Mosaic and mod", async function refusesMosaicWithMod({
    page,
  }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveTilesMod(page, buildLabelsMosaicFiles());

    await page.goto(`/${LABELS_MOSAIC_HASH}&mod=mod_viewer`);

    await expect(page.getByRole("alert")).toContainText(
      "A link to a mosaic cannot also have a mod, a collection, a tile or sites.",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    for (const url of requestedUrls) {
      expect(url).not.toContain("labels.yaml");
      expect(url).not.toContain("mod_viewer");
    }
  });

  test("Mosaic and collection", async function refusesMosaicWithCollection({
    page,
  }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveTilesMod(page, buildLabelsMosaicFiles());

    await page.goto(
      `/${LABELS_MOSAIC_HASH}&collection=./test-mods/tiles/item_collection.yaml`,
    );

    await expect(page.getByRole("alert")).toContainText(
      "A link to a mosaic cannot also have a mod, a collection, a tile or sites.",
    );
    await expect(page.locator("iframe")).toHaveCount(0);
    for (const url of requestedUrls) {
      expect(url).not.toContain("labels.yaml");
      expect(url).not.toContain("item_collection.yaml");
    }
  });
});

test.describe(
  "Several sandboxes, at most one visible",
  { tag: "@frames" },
  function describeSandboxes(): void {
    test("Second link hides the first mod", async function hidesFirstMod({
      page,
    }): Promise<void> {
      const firstFrame = await openProbe(page);
      await markFrame(firstFrame);

      await followLink(page, EXPLORER_LINK);
      await expect(stageBar(page)).toContainText("Mods");

      await expect(page.locator("[data-sandbox-id] iframe")).toHaveCount(2);
      expect(await readVisibleId(page)).toBe("sandbox-2");
      await expect(page.locator('[data-sandbox-id="sandbox-1"]')).toBeHidden();
      expect(await isFrameMarked(firstFrame)).toBe(true);
    });
  },
);

test.describe(
  "Back and forward keep the sandbox state",
  { tag: "@frames" },
  function describeHistory(): void {
    test("Back to the previous mod", async function goesBack({
      page,
    }): Promise<void> {
      const firstFrame = await openProbe(page);
      await firstFrame.evaluate(rememberValue);
      await markFrame(firstFrame);
      await followLink(page, EXPLORER_LINK);
      await expect(stageBar(page)).toContainText("Mods");

      await page.goBack();

      await expect(stageBar(page)).toContainText("probe");
      expect(await readVisibleId(page)).toBe("sandbox-1");
      expect(await isFrameMarked(firstFrame)).toBe(true);
      expect(await firstFrame.evaluate(readRememberedValue)).toBe(42);
    });

    test("Forward again", async function goesForward({ page }): Promise<void> {
      await openProbe(page);
      await followLink(page, EXPLORER_LINK);
      const secondFrame = await findSandboxFrame(page, "sandbox-2");
      await markFrame(secondFrame);
      await page.goBack();
      await expect(stageBar(page)).toContainText("probe");

      await page.goForward();

      await expect(stageBar(page)).toContainText("Mods");
      expect(await readVisibleId(page)).toBe("sandbox-2");
      expect(await isFrameMarked(secondFrame)).toBe(true);
    });

    test("Back after a page reload", async function reopensAfterReload({
      page,
    }): Promise<void> {
      await openProbe(page);
      await followLink(page, EXPLORER_LINK);
      await expect(stageBar(page)).toContainText("Mods");

      await page.reload();
      await expect(stageBar(page)).toContainText("Mods");
      await page.goBack();

      await expect(stageBar(page)).toContainText("probe");
      expect(await readVisibleId(page)).toBe("sandbox-2");
      await expect(
        page.locator('[data-sandbox-id="sandbox-2"] iframe[title="probe"]'),
      ).toBeAttached();
    });
  },
);

test.describe("Opening after going back drops the forward entries", function describeForwardEntries(): void {
  test("New link after going back", async function dropsForwardSandbox({
    page,
  }): Promise<void> {
    await openProbe(page);
    await followLink(page, VIEWER_LINK);
    await expect(stageBar(page)).toContainText("Mod Viewer");
    await page.goBack();
    await expect(stageBar(page)).toContainText("probe");

    await followLink(page, EXPLORER_LINK);
    await expect(stageBar(page)).toContainText("Mods");

    await expect(page.locator('[data-sandbox-id="sandbox-2"]')).toHaveCount(0);
    await expect(page.locator('iframe[title="Mod Viewer"]')).toHaveCount(0);
    await expect(page.locator("[data-sandbox-id] iframe")).toHaveCount(2);
  });
});

test.describe("Close a sandbox", function describeClose(): void {
  test("Close the viewer", async function closesViewer({
    page,
  }): Promise<void> {
    await serveExplorerOfTilesMod(page);
    await page.goto(`/${EXPLORER_LINK}`);
    const explorer = await findModFrame(page, "Mods");
    await markFrame(explorer);
    await explorer.getByRole("button", { name: /Tiles/ }).click();
    await expect(stageBar(page)).toContainText("Mod Viewer");

    await stageBar(page).getByRole("button", { name: "Close" }).click();

    await expect(page.locator('iframe[title="Mod Viewer"]')).toHaveCount(0);
    await expect(stageBar(page)).toContainText("Mods");
    expect(await isFrameMarked(explorer)).toBe(true);
    expect(new URL(page.url()).hash).toBe(EXPLORER_LINK);
  });
});

test.describe("Pages in the history", function describePagesInHistory(): void {
  test("A page hides the mods", async function hidesModsForPage({
    page,
  }): Promise<void> {
    const frame = await openProbe(page);
    await markFrame(frame);

    await openSection(page, "Settings");

    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();
    await expect(page.locator('iframe[title="probe"]')).toBeHidden();
    await expect(page.locator('iframe[title="probe"]')).toHaveCount(1);
    expect(await isFrameMarked(frame)).toBe(true);
  });

  test("Back from a page to a mod", async function goesBackToMod({
    page,
  }): Promise<void> {
    const frame = await openProbe(page);
    await frame.evaluate(rememberValue);
    await openSection(page, "Settings");
    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();

    await page.goBack();

    await expect(page.locator('iframe[title="probe"]')).toBeVisible();
    expect(await frame.evaluate(readRememberedValue)).toBe(42);
  });

  test("Forward to a page", async function goesForwardToPage({
    page,
  }): Promise<void> {
    await openProbe(page);
    await openSection(page, "Settings");
    await page.goBack();
    await expect(page.locator('iframe[title="probe"]')).toBeVisible();

    await page.goForward();

    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();
  });

  test("Reload on a page", async function reloadsOnPage({
    page,
  }): Promise<void> {
    await openProbe(page);
    await openSection(page, "About");
    await expect(
      pageBody(page).getByRole("heading", { level: 1, name: "About" }),
    ).toBeVisible();

    await page.reload();
    await expect(
      pageBody(page).getByRole("heading", { level: 1, name: "About" }),
    ).toBeVisible();
    await page.goBack();

    await expect(stageBar(page)).toContainText("probe");
  });

  test("New section after going back", async function dropsForwardSandbox({
    page,
  }): Promise<void> {
    await serveAppOriginMod(page, buildProbeFiles("probe"));
    await servePage(page, "home/index", "# Fixture page\n");
    await page.goto("/");
    await followLink(page, PROBE_HASH);
    await expect(stageBar(page)).toContainText("probe");
    await openSection(page, "Settings");
    await expect(
      page.getByRole("heading", { level: 1, name: "Settings" }),
    ).toBeVisible();
    await page.goBack();
    await expect(stageBar(page)).toContainText("probe");
    await page.goBack();
    await expect(
      pageBody(page).getByRole("heading", { level: 1, name: "Fixture page" }),
    ).toBeVisible();

    await openModsSection(page);

    await expect(page.locator('iframe[title="probe"]')).toHaveCount(0);
  });
});

test.describe("Show the mod issues", function describeIssues(): void {
  test("Foreign mod permission issue is listed", async function listsForeignIssue({
    page,
  }): Promise<void> {
    await serveForeignMod(
      page,
      buildProbeFiles("probe", [
        "  permissions:",
        "    show:",
        `      - host: "${COVER_HOST}"`,
        '        reason: "Shows the book covers"',
      ]),
    );

    await page.goto(
      `/#/run?mod=${encodeURIComponent(`${FOREIGN_HOST}/probe/`)}`,
    );
    await answerSiteConsent(page, "Show without them");

    await expectMessageCount(page, "Warnings", 1);
    const warnings = await readMessages(page, "Warnings");
    expect(warnings[0].producer).toBe("App");
    expect(warnings[0].source).toBe(`${FOREIGN_HOST}/probe/mod_conf.yaml`);
    expect(warnings[0].text).toContain(`show content from ${COVER_HOST}`);
  });

  test("Blocked request is listed while the mod runs", async function listsBlock({
    page,
  }): Promise<void> {
    await serveAppOriginMod(page, buildProbeFiles("probe"));
    await page.goto("/#/run?mod=./test-mods/probe/");
    const frame = await findModFrame(page, "probe");
    await waitForProbe(frame);
    await expectNoIssues(page);

    await frame.evaluate(showImage, "https://images.example.net/cover.jpg");

    await expectMessages(
      page,
      "Warnings",
      "https://images.example.net",
      "permissions.show",
    );
  });

  test("Issues stay with their sandbox", async function keepsIssues({
    page,
  }): Promise<void> {
    await serveTwoProbes(page);
    await page.goto(PROBE_LINK);
    const frame = await findModFrame(page, "probe");
    await waitForProbe(frame);
    await frame.evaluate(showImage, "https://images.example.net/cover.jpg");
    await expectMessages(page, "Warnings", "https://images.example.net");

    await followLink(page, OTHER_PROBE_HASH);
    await expect(stageBar(page)).toContainText("other");
    await expectNoIssues(page);
    await page.goBack();

    await expect(stageBar(page)).toContainText("probe");
    await expectMessages(page, "Warnings", "https://images.example.net");
  });
});

test.describe("Show load failures", function describeLoadFailures(): void {
  test("Load failure in the errors popover", async function listsLoadFailure({
    page,
  }): Promise<void> {
    await serveAppOriginMod(page, {});
    await page.goto(`/#/run?mod=${MISSING_TEST_MOD_REFERENCE}`);
    const missingSource = new URL(MISSING_TEST_MOD_FILE_PATH, page.url()).href;
    await expectMessageCount(page, "Errors", 1);

    const errors = await readMessages(page, "Errors");

    expect(errors).toHaveLength(1);
    expect(errors[0].producer).toBe("App");
    expect(errors[0].source).toBe(missingSource);
    expect(errors[0].text).toContain("404");
  });

  test("Missing tile", async function showsMissingTile({
    page,
  }): Promise<void> {
    await serveTilesMod(page);
    await page.goto(
      `/${TILES_RUN_HASH}&tile=./test-mods/tiles/items/missing.md`,
    );
    const missingSource = new URL(
      "/test-mods/tiles/items/missing.md",
      page.url(),
    ).href;

    await expect(page.getByRole("alert")).toContainText(missingSource);
    await expect(page.getByRole("alert")).toContainText("404");
    await expect(page.locator("iframe")).toHaveCount(0);
  });

  test("Missing mosaic file", async function showsMissingMosaic({
    page,
  }): Promise<void> {
    const requestedUrls = collectRequestedUrls(page);
    await serveTilesMod(page);
    await page.goto(`/${LABELS_MOSAIC_HASH}`);
    const mosaicSource = new URL(LABELS_MOSAIC_PATH, page.url()).href;

    await expect(page.getByRole("alert")).toContainText(mosaicSource);
    await expect(page.getByRole("alert")).toContainText("404");
    await expect(page.locator("iframe")).toHaveCount(0);
    const errors = await readMessages(page, "Errors");
    expect(errors[0].source).toBe(mosaicSource);
    for (const url of requestedUrls) {
      expect(url).not.toContain("mod_conf.yaml");
    }
  });

  test("Mosaic without a title", async function showsUntitledMosaic({
    page,
  }): Promise<void> {
    const files = buildLabelsMosaicFiles();
    files["mosaics/labels.yaml"] = 'mosaic:\n  mod: "../tiles/"\n';
    await serveTilesMod(page, files);
    await page.goto(`/${LABELS_MOSAIC_HASH}`);
    const mosaicSource = new URL(LABELS_MOSAIC_PATH, page.url()).href;

    await expect(page.getByRole("alert")).toContainText(mosaicSource);
    await expect(page.getByRole("alert")).toContainText(
      '"title" must be a non-empty string',
    );
    await expect(page.locator("iframe")).toHaveCount(0);
  });
});

interface ChangedTilesGlobal {
  probe: {
    engine: { on: (event: string, handler: (params: unknown) => void) => void };
  };
  changedTitles?: string[][];
}

interface ChangedTiles {
  tiles: { metadata: { title?: string } }[];
}

/** Runs in a probe frame: records the tile titles of each `tiles.changed` on `globalThis.changedTitles`. */
function recordChangedTiles(): void {
  const probeGlobal = globalThis as unknown as ChangedTilesGlobal;
  probeGlobal.changedTitles = [];
  function recordTitles(params: unknown): void {
    const titles: string[] = [];
    for (const tile of (params as ChangedTiles).tiles) {
      titles.push(String(tile.metadata.title));
    }
    probeGlobal.changedTitles?.push(titles);
  }
  probeGlobal.probe.engine.on("tiles.changed", recordTitles);
}

/** How many of the URLs a route saw are the labels mosaic's file. */
function countMosaicRequests(seenUrls: string[]): number {
  let count = 0;
  for (const url of seenUrls) {
    if (url.endsWith(LABELS_MOSAIC_PATH)) {
      count += 1;
    }
  }
  return count;
}

/** Runs in a probe frame: the tile titles `recordChangedTiles` recorded. */
function readChangedTitles(): string[][] {
  return (globalThis as unknown as ChangedTilesGlobal).changedTitles ?? [];
}

test.describe("Reload the tiles", function describeReloadTiles(): void {
  test("Reload after the collection changed", async function reloadsTiles({
    page,
  }): Promise<void> {
    const files = buildTypedProbeFiles();
    files["collection.yaml"] = buildNoteCollection([]);
    const frame = await openTypedProbe(page, files);
    await markFrame(frame);
    await frame.evaluate(recordChangedTiles);
    files["collection.yaml"] = buildNoteCollection(["./second.md"]);

    await reloadTiles(page);

    await expect
      .poll(frame.evaluate.bind(frame, readChangedTitles))
      .toEqual([["First note", "Second note"]]);
    expect(await isFrameMarked(frame)).toBe(true);
  });

  test("Reloaded mosaic tiles keep their aliases", async function reloadsMosaicTiles({
    page,
  }): Promise<void> {
    const files = { ...buildTilesModFiles(), ...buildLabelsMosaicFiles() };
    const seenUrls = await serveAppOriginMod(page, files);
    await page.goto(`/${LABELS_MOSAIC_HASH}`);
    const frame = await findModFrame(page, TILES_TITLE);
    await waitForProbe(frame);
    await frame.evaluate(recordChangedTiles);
    files[LABELS_COLLECTION_FILE] = buildLabelsCollection(["./second.md"]);
    const mosaicRequests = countMosaicRequests(seenUrls);

    await reloadTiles(page);

    await expect
      .poll(frame.evaluate.bind(frame, readChangedTitles))
      .toEqual([["First label", "Second label"]]);
    expect(countMosaicRequests(seenUrls)).toBe(mosaicRequests);
  });

  test("Reload a tile", async function reloadsTile({ page }): Promise<void> {
    const files = buildTypedProbeFiles();
    await serveAppOriginMod(page, files);
    await page.goto(`${PROBE_LINK}&tile=./test-mods/first.md`);
    const frame = await findModFrame(page, "probe");
    await waitForProbe(frame);
    await markFrame(frame);
    await frame.evaluate(recordChangedTiles);
    files["first.md"] = buildNoteTile("Changed note");

    await reloadTiles(page);

    await expect
      .poll(frame.evaluate.bind(frame, readChangedTitles))
      .toEqual([["Changed note"]]);
    expect(await isFrameMarked(frame)).toBe(true);
  });
});
