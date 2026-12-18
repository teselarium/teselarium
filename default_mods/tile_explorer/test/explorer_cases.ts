import type { CaseContext, CaseRequest } from "../../mod_api.d.ts";
import {
  ADDED_PROVENANCE,
  BOOKS_LOCATION,
  BROKEN_TILES_LOCATION,
  chooseOption,
  CONFIG_VIEWER,
  findButtonByText,
  findRow,
  findElement,
  findSettledRequest,
  findViewButton,
  LAUREATES_LOCATION,
  listRowLabels,
  listRequests,
  mountWithBooks,
  mountWithCatalog,
  readCollectionSource,
  readCountText,
  COLUMNS,
  readCell,
  readPlaceTexts,
  readProgressText,
  readStatusText,
  readTilePath,
  typeSearch,
  WE_LOCATION,
} from "./case_helpers.ts";
import { listOwnLookDeclarations, readTokenAs } from "./look_probes.ts";

/** Tiles of two collections and a loose tile. */
export async function listsEachTileOnce(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  context
    .expect(listRowLabels(context))
    .toEqual(["Kallocain", "Human Acts", "We", "notes.md"]);
  context.expect(readCountText(context)).toBe("4 of 4 tiles");
}

/** Tile that cannot be read. */
export async function listsUnreadableTileAsAlert(
  context: CaseContext,
): Promise<void> {
  await mountWithCatalog(context, {
    collections: [{ source: BROKEN_TILES_LOCATION }],
  });

  const alert = findElement(context, 'tbody [role="alert"]');
  const address = alert.querySelector("code")?.textContent ?? "";
  context.expect(address.endsWith(readTilePath("missing.md"))).toBe(true);
  context.expect(alert.textContent).toContain("404");
  const alertRow = alert.closest("tr") as HTMLElement;
  context
    .expect(readCell(alertRow, COLUMNS.actions).querySelector("button"))
    .toBe(null);
  context.expect(listRowLabels(context)).toEqual(["We"]);
}

/** Records each progress text the explorer shows, once, in order, until disconnected. */
function watchProgress(
  context: CaseContext,
  texts: string[],
): MutationObserver {
  const observer = new MutationObserver(
    recordProgress.bind(undefined, context, texts),
  );
  observer.observe(context.root, {
    childList: true,
    characterData: true,
    subtree: true,
  });
  return observer;
}

function recordProgress(context: CaseContext, texts: string[]): void {
  const text = readProgressText(context);
  if (text !== "" && texts[texts.length - 1] !== text) {
    texts.push(text);
  }
}

function countRequestedTiles(request: CaseRequest): number {
  const tiles = (request.params as { tiles?: unknown[] }).tiles ?? [];
  return tiles.length;
}

/** Large catalog: 180 tiles read 50 at a time, each batch shown once read. */
export async function readsTilesInBatches(context: CaseContext): Promise<void> {
  const tiles: { source: string }[] = [];
  for (let copy = 1; copy <= 180; copy += 1) {
    tiles.push({ source: `${WE_LOCATION}?copy=${copy}` });
  }
  const progressTexts: string[] = [];
  const observer = watchProgress(context, progressTexts);

  await mountWithCatalog(context, { tiles });
  observer.disconnect();

  const batchSizes: number[] = [];
  for (const request of listRequests(context, "tiles.inspect")) {
    batchSizes.push(countRequestedTiles(request));
  }
  context.expect(batchSizes).toEqual([50, 50, 50, 30]);
  context
    .expect(progressTexts)
    .toEqual([
      "Read 0 of 180 tiles",
      "Read 50 of 180 tiles",
      "Read 100 of 180 tiles",
      "Read 150 of 180 tiles",
    ]);
  context.expect(listRowLabels(context).length).toBe(180);
}

/** Tile of two collections, and Tile of no collection. */
export async function namesTheCollectionsOfEachTile(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);

  const lines: string[] = [];
  for (const title of ["Kallocain", "Human Acts", "We", "notes.md"]) {
    lines.push(
      readCell(findRow(context, title), COLUMNS.collections).textContent,
    );
  }
  context
    .expect(lines)
    .toEqual(["Laureates, Books", "Laureates", "Books", "No collection"]);
}

export async function marksUserTiles(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  context
    .expect(readPlaceTexts(findRow(context, "notes.md")))
    .toEqual(["Remote", "Added by you"]);
  context
    .expect(readPlaceTexts(findRow(context, "Kallocain")))
    .toEqual(["Remote"]);
}

function findOpenRequest(context: CaseContext): CaseRequest | undefined {
  return findSettledRequest(context, "mods.open");
}

/** Viewing a tile in a case. */
export async function opensViewerForSelectedTile(
  context: CaseContext,
): Promise<void> {
  await mountWithCatalog(context, {
    collections: [{ source: LAUREATES_LOCATION }],
  });
  context.answer("mods.open", null);
  const row = findRow(context, "Kallocain");

  findViewButton(row).click();

  const openRequest = await context.waitFor(
    findOpenRequest.bind(undefined, context),
  );
  const params = openRequest.params as { tile?: string };
  context
    .expect(params.tile?.endsWith(readTilePath("kallocain.md")))
    .toBe(true);
  context.expect(openRequest.params).toEqual({
    mod: CONFIG_VIEWER,
    tile: params.tile,
    params: { from: readCollectionSource(context, LAUREATES_LOCATION) },
  });
  context
    .expect(findViewButton(row).getAttribute("aria-label"))
    .toBe("View Kallocain");
  context.expect(findViewButton(row).dataset.tesSize).toBe("icon");
  context.expect(findViewButton(row).textContent).toBe("");
  context.expect(readStatusText(context)).toBe("");
}

export async function opensLooseTileWithoutCollection(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);
  context.answer("mods.open", null);

  findViewButton(findRow(context, "notes.md")).click();

  const openRequest = await context.waitFor(
    findOpenRequest.bind(undefined, context),
  );
  context.expect("params" in openRequest.params).toBe(false);
}

/** Search a metadata value. */
export async function searchesMetadata(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  typeSearch(context, "boye");

  context.expect(listRowLabels(context)).toEqual(["Kallocain"]);
  context.expect(readCountText(context)).toBe("1 of 4 tiles");
}

/** Search the body. */
export async function searchesBody(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  typeSearch(context, "table of hours");

  context.expect(listRowLabels(context)).toEqual(["We"]);
}

/** Tiles of no collection, and of one collection. */
export async function filtersByCollection(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  chooseOption(context, "Collection", "No collection");
  context.expect(listRowLabels(context)).toEqual(["notes.md"]);

  chooseOption(context, "Collection", "Laureates");
  context.expect(listRowLabels(context)).toEqual(["Kallocain", "Human Acts"]);
}

export async function filtersByPlace(context: CaseContext): Promise<void> {
  await mountWithBooks(context);

  chooseOption(context, "Place", "Browser");
  context.expect(listRowLabels(context)).toEqual([]);
  context
    .expect(findElement(context, '[data-tes-part="empty"]').textContent)
    .toBe("No tile matches the search and filters.");
  context.expect(readCountText(context)).toBe("0 of 4 tiles");

  chooseOption(context, "Place", "Remote");
  context.expect(listRowLabels(context).length).toBe(4);
}

/** Field and search together. */
export async function filtersByFieldAndSearch(
  context: CaseContext,
): Promise<void> {
  await mountWithBooks(context);

  chooseOption(context, "Field", "cover");
  typeSearch(context, "kang");

  context.expect(listRowLabels(context)).toEqual(["Human Acts"]);
}

export async function importsWhenAsked(context: CaseContext): Promise<void> {
  await mountWithBooks(context);
  context.answer("userCatalog.import", true);
  const importButton = findButtonByText(context, "Import…");

  importButton.click();

  const importRequest = await context.waitFor(
    findSettledRequest.bind(undefined, context, "userCatalog.import"),
  );
  context.expect(importRequest.result).toBe(true);
  context.expect(importButton.getAttribute("data-tes-variant")).toBe("outline");
  context.expect(findButtonByText(context, "Add by URL…")).toBeTruthy();
  context.expect(readStatusText(context)).toBe("");
}

export async function keepsOwnStylesToLayout(
  context: CaseContext,
): Promise<void> {
  await mountWithCatalog(context, {
    collections: [{ source: BROKEN_TILES_LOCATION }],
    tiles: [{ source: WE_LOCATION, provenance: ADDED_PROVENANCE }],
  });

  context.expect(listOwnLookDeclarations()).toEqual([]);
}

export async function drawsCardBackground(context: CaseContext): Promise<void> {
  await mountWithCatalog(context, {
    collections: [{ source: BOOKS_LOCATION }],
  });

  const card = findElement(context, 'section[aria-label="Tiles"] > article');
  context
    .expect(getComputedStyle(card).backgroundColor)
    .toBe(readTokenAs("--tes-card", "color"));
}
