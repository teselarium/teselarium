import type {
  CaseCatalogAnswer,
  CaseContext,
  CaseRequest,
} from "../../mod_api.d.ts";

/**
 * The fixtures the cases list, by their address in the default mods folder:
 * a case has no mod source to resolve against (default_mods/README.md).
 */
const FIXTURES = "./default_mods/tile_explorer/fixtures/";

/** Lists Kallocain and Human Acts. */
export const LAUREATES_LOCATION = `${FIXTURES}laureates.yaml`;
/** Lists Kallocain and We. */
export const BOOKS_LOCATION = `${FIXTURES}books.yaml`;
/** Lists a tile with no file, then We. */
export const BROKEN_TILES_LOCATION = `${FIXTURES}broken_tiles.yaml`;
/** A tile with no title, which no fixture collection lists. */
export const NOTES_LOCATION = `${FIXTURES}tiles/notes.md`;
/** A tile with a title, for the large catalog's copies. */
export const WE_LOCATION = `${FIXTURES}tiles/we.md`;

/** The end of a fixture tile's resolved address, whatever the app's address. */
export function readTilePath(name: string): string {
  const path = `/default_mods/tile_explorer/fixtures/tiles/${name}`;
  return path;
}

/** A provenance a case answers a user tile added by URL with. */
export const ADDED_PROVENANCE = { addedAt: "2026-12-01T10:00:00.000Z" };

/** The viewer of the explorer's own config. */
export const CONFIG_VIEWER = "tile_viewer";

/** Answers `catalog.list` with `catalog`, mounts the explorer, and waits until every tile is read. */
export async function mountWithCatalog(
  context: CaseContext,
  catalog: CaseCatalogAnswer,
): Promise<void> {
  context.answer("catalog.list", catalog);
  await context.mount({ config: { viewer: CONFIG_VIEWER } });
  await context.waitFor(isListDrawn.bind(undefined, context));
}

/** The two collections that share Kallocain, and the loose notes added by the user. */
export function mountWithBooks(context: CaseContext): Promise<void> {
  const mounting = mountWithCatalog(context, {
    collections: [{ source: LAUREATES_LOCATION }, { source: BOOKS_LOCATION }],
    tiles: [{ source: NOTES_LOCATION, provenance: ADDED_PROVENANCE }],
  });
  return mounting;
}

/** Whether every tile is read and the list is drawn: it is no longer busy and the progress line is empty. */
function isListDrawn(context: CaseContext): boolean {
  const list = context.root.querySelector('section[aria-label="Tiles"]');
  const isDrawn =
    list !== null &&
    !list.hasAttribute("aria-busy") &&
    readProgressText(context) === "";
  return isDrawn;
}

export function findElement(
  context: CaseContext,
  selector: string,
): HTMLElement {
  const element = context.root.querySelector<HTMLElement>(selector);
  if (element === null) {
    throw new Error(`The explorer draws no element matching "${selector}".`);
  }
  return element;
}

/** The reading progress: the status region right after the tile finder. */
export function readProgressText(context: CaseContext): string {
  const progress = context.root.querySelector(
    '[data-tes-part="tile-finder"] + [role="status"]',
  );
  return progress?.textContent ?? "";
}

/** The refusals and errors region: the last status region of the page. */
export function readStatusText(context: CaseContext): string {
  const regions = context.root.querySelectorAll('body > [role="status"]');
  return regions[regions.length - 1]?.textContent ?? "";
}

/** The rows of the tile table, in list order. */
function listTileRows(context: CaseContext): HTMLElement[] {
  const rows = context.root.querySelectorAll<HTMLElement>(
    'section[aria-label="Tiles"] tbody > tr',
  );
  return [...rows];
}

/** The index of each column of the tile table: the selection column comes first. */
export const COLUMNS = {
  selection: 0,
  tile: 1,
  collections: 2,
  place: 3,
  actions: 4,
};

/** The cell of a row in the column at `index`, one of `COLUMNS`. */
export function readCell(row: HTMLElement, index: number): HTMLElement {
  const cell = row.children[index];
  if (!(cell instanceof HTMLElement)) {
    throw new Error(`The tile row has no cell ${index + 1}.`);
  }
  return cell;
}

/** The labels of the rows of read tiles, in list order: rows of tiles that cannot be read are left out. */
export function listRowLabels(context: CaseContext): string[] {
  const labels: string[] = [];
  for (const row of listTileRows(context)) {
    const tileCell = readCell(row, COLUMNS.tile);
    if (tileCell.querySelector('[role="alert"]') === null) {
      labels.push(tileCell.textContent);
    }
  }
  return labels;
}

/** The row of the read tile whose label is `label`. */
export function findRow(context: CaseContext, label: string): HTMLElement {
  for (const row of listTileRows(context)) {
    if (readCell(row, COLUMNS.tile).textContent === label) {
      return row;
    }
  }
  throw new Error(`The explorer draws no row labeled "${label}".`);
}

/** The texts of a row's Place cell: its badge and its mark. */
export function readPlaceTexts(row: HTMLElement): string[] {
  const texts: string[] = [];
  for (const item of readCell(row, COLUMNS.place).children) {
    texts.push(item.textContent);
  }
  return texts;
}

/** The control of the finder's field named `name`. */
export function findControl<Control extends HTMLElement>(
  context: CaseContext,
  name: string,
): Control {
  for (const field of context.root.querySelectorAll(
    '[data-tes-part="field"]',
  )) {
    if (field.querySelector("span")?.textContent === name) {
      return field.querySelector("input, select") as Control;
    }
  }
  throw new Error(`The explorer draws no field named "${name}".`);
}

/** Types `text` in the search field, as the user does. */
export function typeSearch(context: CaseContext, text: string): void {
  const search = findControl<HTMLInputElement>(context, "Search");
  search.value = text;
  search.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Chooses the option whose text is `text` in the select named `name`. */
export function chooseOption(
  context: CaseContext,
  name: string,
  text: string,
): void {
  const select = findControl<HTMLSelectElement>(context, name);
  for (const option of select.options) {
    if (option.textContent === text) {
      select.value = option.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      return;
    }
  }
  throw new Error(`The ${name} select offers no option "${text}".`);
}

export function readCountText(context: CaseContext): string {
  return findElement(context, '[data-tes-part="tile-finder"] > output')
    .textContent;
}

function findButtonIn(root: Element, text: string): HTMLButtonElement {
  for (const button of root.querySelectorAll("button")) {
    if (button.textContent === text) {
      return button;
    }
  }
  throw new Error(`The explorer draws no button reading "${text}".`);
}

export function findButtonByText(
  context: CaseContext,
  text: string,
): HTMLButtonElement {
  return findButtonIn(context.root, text);
}

/** The "View" icon button of a row, in its Actions cell. */
export function findViewButton(row: HTMLElement): HTMLButtonElement {
  const button = readCell(row, COLUMNS.actions).querySelector("button");
  if (button === null) {
    throw new Error("The tile row has no View button.");
  }
  return button;
}

/** The requests the explorer sent with `method`, in order. */
export function listRequests(
  context: CaseContext,
  method: string,
): CaseRequest[] {
  const requests: CaseRequest[] = [];
  for (const request of context.requests) {
    if (request.method === method) {
      requests.push(request);
    }
  }
  return requests;
}

/** The first request with `method` once it settled, or `undefined`. */
export function findSettledRequest(
  context: CaseContext,
  method: string,
): CaseRequest | undefined {
  const request = listRequests(context, method)[0];
  if (request === undefined || !("result" in request || "error" in request)) {
    return undefined;
  }
  return request;
}

/** The source `collections.inspect` answered for a fixture collection, whose location ends with `location`'s file name. */
export function readCollectionSource(
  context: CaseContext,
  location: string,
): string {
  const fileName = location.slice(location.lastIndexOf("/"));
  for (const request of listRequests(context, "collections.inspect")) {
    const source = (request.result as { source?: unknown } | undefined)?.source;
    if (typeof source === "string" && source.endsWith(fileName)) {
      return source;
    }
  }
  throw new Error(`The explorer did not inspect ${location}.`);
}
