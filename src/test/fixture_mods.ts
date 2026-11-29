import {
  APP_BASE_URL,
  FIXTURES_BASE_URL,
  FIXTURES_REFERENCE,
} from "./app_files.ts";
import type { ResolvedInstanceCatalog } from "../lib/core/engine/instance_catalog.ts";
import type {
  ModSiteDecision,
  SiteDecision,
} from "../lib/core/permissions/index.ts";
import { buildTypeText, testTexts } from "./test_files.ts";

/** The app's origin in tests. Mods under `APP_BASE_URL` are on it and get their permissions. */
export const APP_ORIGIN = "https://example.org";

/** An origin that is not the app's, so the book list fixture counts as a foreign mod. */
export const OTHER_APP_ORIGIN = "https://other.example";

export const BOOK_LIST_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/book_list/mod_conf.yaml`;
export const BOOK_LIST_ENTRYPOINT = `${FIXTURES_BASE_URL}mods/book_list/main.js`;
export const BOOK_TYPE_SOURCE = `${FIXTURES_BASE_URL}types/book.md`;
/** The default mosaic of the book list fixture, next to its mod file. */
export const BOOK_LIST_DEFAULT_MOSAIC_SOURCE = `${FIXTURES_BASE_URL}mods/book_list/mosaic.yaml`;
export const BOOKS_COLLECTION_SOURCE = `${FIXTURES_BASE_URL}tiles/books_collection.yaml`;
export const BOOK_TILE_SOURCES = [
  `${FIXTURES_BASE_URL}tiles/books/farenheit_451.md`,
  `${FIXTURES_BASE_URL}tiles/books/kallocain.md`,
  `${FIXTURES_BASE_URL}tiles/books/fictions.md`,
];

/** `./fixtures/mods/book_list`: the book list fixture as a run link names it. It resolves to `BOOK_LIST_MOD_SOURCE`. */
export const BOOK_LIST_MOD_REFERENCE = `${FIXTURES_REFERENCE}mods/book_list`;

/** `./fixtures/tiles/books_collection.yaml`: the books fixture collection as a run link names it. It resolves to `BOOKS_COLLECTION_SOURCE`. */
export const BOOKS_COLLECTION_REFERENCE = `${FIXTURES_REFERENCE}tiles/books_collection.yaml`;

export const BOOKS_MOSAIC_SOURCE = `${FIXTURES_BASE_URL}mosaics/books/mosaic.yaml`;

/** `./fixtures/mosaics/books`: the fixture mosaic of the book list fixture and the books fixture collection, as a run link names it. It resolves to `BOOKS_MOSAIC_SOURCE`. */
export const BOOKS_MOSAIC_REFERENCE = `${FIXTURES_REFERENCE}mosaics/books`;

export const ALIASED_MOSAIC_SOURCE = `${FIXTURES_BASE_URL}mosaics/test/mosaic.yaml`;

/** `./fixtures/mosaics/test`: the mosaic `serveAliasedMosaic` serves, as a run link names it. */
export const ALIASED_MOSAIC_REFERENCE = `${FIXTURES_REFERENCE}mosaics/test`;

export const NAMED_BOOKS_SOURCE = `${FIXTURES_BASE_URL}tiles/named_books/collection.yaml`;
export const NAMED_BOOK_SOURCE = `${FIXTURES_BASE_URL}tiles/named_books/named_book.md`;

/** `./fixtures/mods/missing`: a mod folder that does not exist. It resolves to `MISSING_MOD_SOURCE`. */
export const MISSING_MOD_REFERENCE = `${FIXTURES_REFERENCE}mods/missing`;

/** `https://example.org/fixtures/mods/missing/mod_conf.yaml`: the mod file of `MISSING_MOD_REFERENCE`, which answers `404 Not Found`. */
export const MISSING_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/missing/mod_conf.yaml`;

/**
 * `#/run?mod=.%2Ffixtures%2Fmods%2Fbook_list`: the run link of the book list fixture,
 * as the stage writes it. Written by hand, so tests of the encoding compare
 * against an independent value.
 */
export const BOOK_LIST_RUN_HASH = "#/run?mod=.%2Ffixtures%2Fmods%2Fbook_list";

/**
 * `#/run?mod=.%2Ffixtures%2Fmods%2Fbook_list&collection=.%2Ffixtures%2Ftiles%2Fbooks_collection.yaml`:
 * the run link of the book list fixture on the books fixture collection, as the stage writes it.
 * Written by hand, like `BOOK_LIST_RUN_HASH`.
 */
export const BOOK_LIST_COLLECTION_RUN_HASH =
  "#/run?mod=.%2Ffixtures%2Fmods%2Fbook_list&collection=.%2Ffixtures%2Ftiles%2Fbooks_collection.yaml";

/**
 * `#/run?mod=mod_viewer&target=https%3A%2F%2Fexample.org%2Ffixtures%2Fmods%2Fbook_list%2Fmod_conf.yaml`:
 * the run link of the mod viewer on `BOOK_LIST_MOD_SOURCE`, as the stage writes it.
 * Written by hand, like `BOOK_LIST_RUN_HASH`.
 */
export const BOOK_LIST_VIEWER_RUN_HASH =
  "#/run?mod=mod_viewer&target=https%3A%2F%2Fexample.org%2Ffixtures%2Fmods%2Fbook_list%2Fmod_conf.yaml";

export const BOOK_LIST_COVERS_PERMISSION = {
  category: "show",
  host: "https://upload.wikimedia.org",
  reason: "Shows the book covers",
} as const;

/**
 * The user's answer about the covers of the book list fixture, which counts for it
 * as a foreign mod on `OTHER_APP_ORIGIN`.
 */
export function buildBookListCoversDecision(allowed: boolean): ModSiteDecision {
  const decision: ModSiteDecision = {
    mod: BOOK_LIST_MOD_SOURCE,
    title: "Book List",
    category: BOOK_LIST_COVERS_PERMISSION.category,
    host: BOOK_LIST_COVERS_PERMISSION.host,
    allowed,
  };
  return decision;
}

/**
 * The npm host of the test stages and method contexts. It is not the vanilla
 * app's host, so tests show that the engine uses the host it is given.
 */
export const TEST_NPM_HOST = "https://npm.example.net/npm/";

/**
 * The instance catalog of test stages: the fixture book list mod, its collection and
 * its fixture mosaic, resolved. The mod declares a default mosaic, so with
 * "List the default mosaics of mods" on, the mosaics also hold
 * `BOOK_LIST_DEFAULT_MOSAIC_SOURCE`.
 */
export const TEST_INSTANCE_CATALOG: ResolvedInstanceCatalog = {
  mods: [BOOK_LIST_MOD_SOURCE],
  collections: [BOOKS_COLLECTION_SOURCE],
  mosaics: [BOOKS_MOSAIC_SOURCE],
};

/** The vanilla default mod settings, resolved for the app at `APP_BASE_URL`. */
export const TEST_DEFAULTS = {
  folder: `${APP_BASE_URL}default_mods/`,
  switchedOff: [] as { name: string; source: string }[],
};

/** A mod without `type_path`, served by `fetchTestFile` once `serveUntypedMod` ran. */
export const UNTYPED_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/untyped/mod_conf.yaml`;

/** A collection with the three fixture books and a fourth tile without `country`. */
export const FOUR_BOOKS_SOURCE = `${FIXTURES_BASE_URL}tiles/four_books.yaml`;
export const NO_COUNTRY_TILE_SOURCE = `${FIXTURES_BASE_URL}tiles/books/no_country.md`;

/** A collection with two of the fixture books. */
export const TWO_BOOKS_SOURCE = `${FIXTURES_BASE_URL}tiles/two_books.yaml`;

/** `./fixtures/tiles/two_books.yaml`: `TWO_BOOKS_SOURCE` as a request names it, relative to the app. */
export const TWO_BOOKS_REFERENCE = `${FIXTURES_REFERENCE}tiles/two_books.yaml`;

/**
 * `^0.2.0`: the `api` range the test mods declare unless a test asks for
 * another one, so they match the mod API version and get no missing-range
 * warning. A breaking bump of the mod API updates it with the shipped mods.
 */
export const TEST_MOD_API_RANGE = "^0.2.0";

const MOUNT_CODE = "export default function mount() {}\n";

/** The text of a mod file with `modLines` under `mod`, after an `api` line unless `apiRange` is `null`. */
function buildTestModText(modLines: string[], apiRange: string | null): string {
  const lines = ["mod:"];
  if (apiRange !== null) {
    lines.push(`  api: "${apiRange}"`);
  }
  lines.push(...modLines);
  const text = lines.join("\n");
  return text;
}

/** Serves the mod at `UNTYPED_MOD_SOURCE`, declaring `apiRange` unless it is `null`. */
export function serveUntypedMod(
  apiRange: string | null = TEST_MOD_API_RANGE,
): void {
  testTexts.set(
    UNTYPED_MOD_SOURCE,
    buildTestModText(
      ['  title: "untyped"', '  version: "0.1.0"', '  entrypoint: "./main.js"'],
      apiRange,
    ),
  );
  testTexts.set(`${FIXTURES_BASE_URL}mods/untyped/main.js`, MOUNT_CODE);
}

/**
 * Serves an inline mod file at `source`, with a `main.js` next to it. The
 * file declares `apiRange` as its first line under `mod`, unless it is `null`.
 */
export function serveTestMod(
  source: string,
  modLines: string[],
  apiRange: string | null = TEST_MOD_API_RANGE,
): void {
  testTexts.set(source, buildTestModText(modLines, apiRange));
  testTexts.set(new URL("./main.js", source).href, MOUNT_CODE);
}

/** `^0.3.0`: an `api` range for a later mod API, which the mod API version does not match. */
export const OTHER_API_RANGE = "^0.3.0";

/** A mod written for `OTHER_API_RANGE`, served by `fetchTestFile` once `serveOtherApiMod` ran. */
export const OTHER_API_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/other_api/mod_conf.yaml`;

export function serveOtherApiMod(): void {
  serveTestMod(
    OTHER_API_MOD_SOURCE,
    ['  title: "Other API"', '  version: "2.0.0"', '  entrypoint: "./main.js"'],
    OTHER_API_RANGE,
  );
}

/** A mod on another origin than the app's, served by `fetchTestFile` once `serveProbeMod` ran. */
export const PROBE_MOD_SOURCE = "https://mods.example.net/probe/mod_conf.yaml";

export const PROBE_CONNECT_PERMISSION = {
  category: "connect",
  host: "https://api.example.net",
  reason: "Reads the prices",
} as const;

/**
 * Serves the probe mod, titled "Probe": it declares the book list fixture's covers
 * permission (`BOOK_LIST_COVERS_PERMISSION`) and, with `withConnect`,
 * `PROBE_CONNECT_PERMISSION`. It declares `apiRange` as `api`.
 */
export function serveProbeMod(
  withConnect = false,
  apiRange: string = TEST_MOD_API_RANGE,
): void {
  const lines = [
    '  title: "Probe"',
    '  version: "1.0.0"',
    '  entrypoint: "./main.js"',
    "  permissions:",
    "    show:",
    `      - host: "${BOOK_LIST_COVERS_PERMISSION.host}"`,
    `        reason: "${BOOK_LIST_COVERS_PERMISSION.reason}"`,
  ];
  if (withConnect) {
    lines.push(
      "    connect:",
      `      - host: "${PROBE_CONNECT_PERMISSION.host}"`,
      `        reason: "${PROBE_CONNECT_PERMISSION.reason}"`,
    );
  }
  serveTestMod(PROBE_MOD_SOURCE, lines, apiRange);
}

/** The user's answer about one declared permission of the probe mod. */
export function buildProbeDecision(
  permission: { category: SiteDecision["category"]; host: string },
  allowed: boolean,
): ModSiteDecision {
  const decision: ModSiteDecision = {
    mod: PROBE_MOD_SOURCE,
    title: "Probe",
    category: permission.category,
    host: permission.host,
    allowed,
  };
  return decision;
}

/** A mod of the book fixture type that declares no `api` range, served by `fetchTestFile` once `serveNoApiBookMod` ran. */
export const NO_API_BOOK_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/no_api_books/mod_conf.yaml`;

export function serveNoApiBookMod(): void {
  serveTestMod(
    NO_API_BOOK_MOD_SOURCE,
    [
      '  title: "no_api_books"',
      '  version: "0.1.0"',
      '  entrypoint: "./main.js"',
      '  type_path: "../../types/book.md"',
    ],
    null,
  );
}

export function serveFourBooks(): void {
  testTexts.set(
    FOUR_BOOKS_SOURCE,
    [
      "collection:",
      '  title: "Four books"',
      "  tiles:",
      '    - path: "./books/farenheit_451.md"',
      '    - path: "./books/kallocain.md"',
      '    - path: "./books/fictions.md"',
      '    - path: "./books/no_country.md"',
    ].join("\n"),
  );
  testTexts.set(
    NO_COUNTRY_TILE_SOURCE,
    buildTypeText([
      'title: "No country"',
      'date: "2001-01-01"',
      "authors:",
      '  - "Anonymous"',
      "genres:",
      '  - "Mystery"',
    ]),
  );
}

export function serveTwoBooks(): void {
  testTexts.set(
    TWO_BOOKS_SOURCE,
    [
      "collection:",
      '  title: "Two books"',
      "  tiles:",
      '    - path: "./books/kallocain.md"',
      '    - path: "./books/fictions.md"',
    ].join("\n"),
  );
}

/** A collection with one book tile whose `image` is `./cover.jpg`, a path next to the tile. */
export const COVER_BOOK_COLLECTION_SOURCE = `${FIXTURES_BASE_URL}tiles/cover_book.yaml`;
export const COVER_BOOK_TILE_SOURCE = `${FIXTURES_BASE_URL}tiles/books/cover_book.md`;

/** `./cover.jpg` of the tile at `COVER_BOOK_TILE_SOURCE`, resolved against it. Written by hand. */
export const COVER_BOOK_IMAGE_URL =
  "https://example.org/fixtures/tiles/books/cover.jpg";

export function serveCoverBook(): void {
  testTexts.set(
    COVER_BOOK_COLLECTION_SOURCE,
    [
      "collection:",
      '  title: "Cover book"',
      "  tiles:",
      '    - path: "./books/cover_book.md"',
    ].join("\n"),
  );
  testTexts.set(
    COVER_BOOK_TILE_SOURCE,
    buildTypeText([
      'title: "Cover book"',
      'date: "2001-01-01"',
      "authors:",
      '  - "Anonymous"',
      'country: "Sweden"',
      "genres:",
      '  - "Mystery"',
      'image: "./cover.jpg"',
    ]),
  );
}

/** A mod whose entrypoint answers `404 Not Found`, served by `fetchTestFile` once `serveMissingEntrypointMod` ran. */
export const MISSING_ENTRYPOINT_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/missing_entrypoint/mod_conf.yaml`;
export const MISSING_ENTRYPOINT_SOURCE = `${FIXTURES_BASE_URL}mods/missing_entrypoint/missing.js`;

export function serveMissingEntrypointMod(): void {
  serveTestMod(MISSING_ENTRYPOINT_MOD_SOURCE, [
    '  title: "missing_entrypoint"',
    '  version: "0.1.0"',
    '  entrypoint: "./missing.js"',
  ]);
}

/** A mod whose tile type file answers `404 Not Found`, served by `fetchTestFile` once `serveMissingTypeMod` ran. */
export const MISSING_TYPE_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/missing_type/mod_conf.yaml`;
export const MISSING_TYPE_SOURCE = `${FIXTURES_BASE_URL}mods/missing_type/book_type.md`;

export function serveMissingTypeMod(): void {
  serveTestMod(MISSING_TYPE_MOD_SOURCE, [
    '  title: "missing_type"',
    '  version: "0.1.0"',
    '  entrypoint: "./main.js"',
    '  type_path: "./book_type.md"',
    '  default_mosaic: "./mosaic.yaml"',
  ]);
  serveTestMosaic(`${FIXTURES_BASE_URL}mods/missing_type/mosaic.yaml`, [
    'title: "Missing type"',
    'mod: "./"',
    'collection: "../../tiles/books_collection.yaml"',
  ]);
}

/**
 * A mod of the book fixture type whose default mosaic's collection is `FOUR_BOOKS_SOURCE`,
 * where the tile at `NO_COUNTRY_TILE_SOURCE` misses `country`. Served by
 * `fetchTestFile` once `serveMismatchedDefaultMosaicMod` ran, declaring `apiRange`
 * unless it is `null`.
 */
export const MISMATCHED_DEFAULT_MOSAIC_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/mismatched_default_mosaic/mod_conf.yaml`;

export function serveMismatchedDefaultMosaicMod(
  apiRange: string | null = TEST_MOD_API_RANGE,
): void {
  serveTestMod(
    MISMATCHED_DEFAULT_MOSAIC_MOD_SOURCE,
    [
      '  title: "mismatched_default_mosaic"',
      '  version: "0.1.0"',
      '  entrypoint: "./main.js"',
      '  type_path: "../../types/book.md"',
      '  default_mosaic: "./mosaic.yaml"',
    ],
    apiRange,
  );
  serveTestMosaic(
    `${FIXTURES_BASE_URL}mods/mismatched_default_mosaic/mosaic.yaml`,
    [
      'title: "Mismatched default mosaic"',
      'mod: "./"',
      'collection: "../../tiles/four_books.yaml"',
    ],
  );
  serveFourBooks();
}

/**
 * A mod with `test_path: "./test.js"` and `open` for `"*"`, served by
 * `fetchTestFile` once `serveTestedMod` ran. Unit tests play its frames, so
 * its test file's text is never run.
 */
export const TESTED_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/tested/mod_conf.yaml`;
export const TESTED_MOD_TEST_SOURCE = `${FIXTURES_BASE_URL}mods/tested/test.js`;
export const TESTED_MOD_TEST_CODE =
  'export default function registerTests(t) { t.test("lists books", function listsBooks() {}); }\n';

/** Serves `TESTED_MOD_SOURCE`, with `testCode` as its test file, or no test file (`404 Not Found`) for `null`. */
export function serveTestedMod(
  testCode: string | null = TESTED_MOD_TEST_CODE,
): void {
  serveTestMod(TESTED_MOD_SOURCE, [
    '  title: "tested"',
    '  version: "0.1.0"',
    '  entrypoint: "./main.js"',
    '  test_path: "./test.js"',
    "  permissions:",
    "    open:",
    '      - host: "*"',
    '        reason: "Opens mods"',
  ]);
  if (testCode !== null) {
    testTexts.set(TESTED_MOD_TEST_SOURCE, testCode);
  }
}

/**
 * A mod that declares `leaflet` (`npm: "leaflet@1.9.4"`, a script and a
 * stylesheet) and `helper` (a script next to the mod), served by
 * `fetchTestFile` once `serveLibraryMod` ran. Its library files are not served.
 */
export const LIBRARY_MOD_SOURCE = `${FIXTURES_BASE_URL}mods/with_libraries/mod_conf.yaml`;
export const LEAFLET_SCRIPT_SOURCE = `${TEST_NPM_HOST}leaflet@1.9.4/dist/leaflet.js`;
export const LEAFLET_STYLE_SOURCE = `${TEST_NPM_HOST}leaflet@1.9.4/dist/leaflet.css`;
export const HELPER_SCRIPT_SOURCE = `${FIXTURES_BASE_URL}mods/with_libraries/vendor/helper.js`;

export function serveLibraryMod(): void {
  serveTestMod(LIBRARY_MOD_SOURCE, [
    '  title: "with_libraries"',
    '  version: "0.1.0"',
    '  entrypoint: "./main.js"',
    "  libraries:",
    "    leaflet:",
    '      npm: "leaflet@1.9.4"',
    '      files: ["dist/leaflet.js", "dist/leaflet.css"]',
    "    helper:",
    '      files: ["./vendor/helper.js"]',
  ]);
}

/** Serves a mosaic file at `source` from the lines of its `mosaic` mapping. */
export function serveTestMosaic(source: string, mosaicLines: string[]): void {
  const lines = ["mosaic:"];
  for (const mosaicLine of mosaicLines) {
    lines.push(`  ${mosaicLine}`);
  }
  testTexts.set(source, `${lines.join("\n")}\n`);
}

/** Serves a collection of one book whose title is under `name` and whose country is under `birth_country`. */
export function serveNamedBooks(): void {
  testTexts.set(
    NAMED_BOOKS_SOURCE,
    [
      "collection:",
      '  title: "Named books"',
      "  tiles:",
      '    - path: "./named_book.md"',
    ].join("\n"),
  );
  testTexts.set(
    NAMED_BOOK_SOURCE,
    buildTypeText([
      'name: "Kallocain"',
      'date: "1940-01-01"',
      "authors:",
      '  - "Karin Boye"',
      'birth_country: "Sweden"',
      "genres:",
      '  - "Dystopia"',
    ]),
  );
}

/**
 * Serves the mosaic `ALIASED_MOSAIC_SOURCE` of the book list fixture with the named
 * books, whose `name` and `birth_country` its aliases rename to `title` and `country`.
 */
export function serveAliasedMosaic(): void {
  serveNamedBooks();
  serveTestMosaic(ALIASED_MOSAIC_SOURCE, [
    'title: "Named books on the shelf"',
    'mod: "../../mods/book_list"',
    'collection: "../../tiles/named_books"',
    "aliases:",
    '  title: ["name"]',
    '  country: ["birth_country"]',
  ]);
}
