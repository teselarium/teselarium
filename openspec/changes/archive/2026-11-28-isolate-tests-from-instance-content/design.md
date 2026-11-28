# Design

## Context

See proposal.md, "Why". The current state that shapes the approach:

- **Builds.** The default e2e run previews four builds: the plain build on port 4173 (`PREVIEW_URL`), and the modes `e2e-home-mod`, `e2e-explorer-off` and `e2e-test-catalog` on 4174 to 4176 (`vite.config.ts`, `E2E_INSTANTIATIONS`). Each mode replaces one module through an alias. Only `e2e-test-catalog` replaces `src/main/instance_catalog.ts`, with `src/test/registries/test_instance_catalog.ts`, which lists the tiles mod and the labels mosaic and no collection.
- **Runs.** `playwright.config.ts` picks the run from `E2E_RUN` (`default`, `samples`, `full`) and filters by the tags `@sample`, `@frames`, `@storage` and `@mobile`. All projects share `baseURL: PREVIEW_URL`.
- **Instance content in `public/`.** `pages/` and `samples/`. `favicon.svg` and `icons/` are app parts.
- **The existing guard.** An `oxlint` `no-restricted-imports` rule lets only `e2e/sample_*.spec.ts` import `e2e/sample_mod.ts`. Tests that came later write `./samples/...` addresses directly, and the rule cannot see that.
- **Unit tests.** `src/test/sample_files.ts` `fetchAppFile` serves `src/test/fixtures/`, the built default mods, and anything under `public/`. The Vitest projects `build`, `lib` and `main` are in `vite.config.ts`.
- **Test fixtures that exist.** `e2e/test_mods/tiles/`: the "Tiles" mod (type `item`, a required `title`), its "Three items" collection and its default mosaic. `e2e/test_mods.ts`: the "Labelled items" mosaic, which renames `label` to `title`, and the probes.
- **Precedence.** A `page.route` handler takes precedence over a `browserContext.route` handler for the same request.

## Goals / Non-Goals

**Goals:**
- A test in the default runs cannot read instance content, whatever address or name it uses. A test that tries fails at once, with a message that names the address and the rule.
- A test in the default runs cannot depend on what the vanilla catalog lists.
- Each kept e2e test checks only what a unit test cannot see.

**Non-Goals:**
- Rewording the scenarios of specs outside this change's deltas (see the proposal's "Out of scope").
- Changing the samples, the pages or the vanilla catalog.
- Removing the `e2e/sample_mod.ts` lint rule. It still stops core tests from importing the samples' helpers. The run guards cover what it cannot.

## Decisions

### D1. Instance content is a fixed list of places, in one module per test kind

The guards treat these as instance content: the app origin's `/samples/` and `/pages/`, and the vanilla instance catalog. The e2e list lives in the guard's module, and the unit list lives in `src/test/sample_files.ts`. The docs give the general term and no paths, so a new kind of instance content means one line in each guard.

*Alternative:* list the paths in `docs/code_conventions.md`. Rejected: the docs would go stale, and a list invites reading it as complete.

### D2. The e2e guard is a shared `test` with an automatic fixture

A new `e2e/instance_content_guard.ts` exports `test` and `expect`: Playwright's `test` extended with an automatic fixture. Before each test, the fixture adds `context.route` handlers on the app's origins, with one behavior for each kind of instance content:

- `/samples/`: the request is recorded and answered with HTTP 404, so the page does not hang. After the test, the fixture fails the test when a request was recorded, naming each address and pointing to `docs/code_conventions.md`, "Tests". With the test catalog in every default-run build (D3), nothing loads a sample unless a test asks for one.
- `/pages/`: the request is answered with a neutral page from `e2e/test_pages/`, the one for that path, or HTTP 404 when there is none. Every test that opens a section loads its page, so failing these requests would fail most tests. Serving test-owned pages means no test can see the shipped wording, which is what the guard is for.

- Tests tagged `@instance-content` skip the guard. The fixture reads the test's tags.
- A test that serves an address itself, with `page.route`, takes precedence over the guard, so serving a fixture at any address keeps working. `servePage` keeps working the same way, and "Cases without the samples" keeps its own 404 route.
- Every spec file imports `test` from this module. The `oxlint` rule for `e2e/**` gains a restriction on the `test` import from `@playwright/test`, so a new spec file cannot skip the guard. Type imports and `expect` from Playwright stay allowed in helpers.

*Alternatives:*
- A Playwright `globalSetup`. Rejected: it cannot add routes to each test's context.
- Aborting the request without failing the test. Rejected: the app shows load failures gracefully, so a test that only checks layout would still pass.

### D3. The default run never sees the vanilla catalog

The test catalog moves into every e2e build of the default run:

```
  run                 build (port)                  catalog
  ------------------  ----------------------------  ------------------
  default, full       e2e (4173, PREVIEW_URL)       test catalog
  default, full       e2e-home-mod (4174)           test catalog
  default, full       e2e-explorer-off (4175)       test catalog
  instance-content,   vanilla (4176,                vanilla catalog
  full                VANILLA_PREVIEW_URL)
```

- `E2E_INSTANTIATIONS` gets a base alias list with the test catalog, and the home-mod and explorer-off modes add theirs to it. The `e2e-test-catalog` mode and `TEST_CATALOG_PREVIEW_URL` go away, and their tests use `PREVIEW_URL`.
- The plain build, with nothing replaced, is previewed only for the runs that hold `@instance-content` tests, on port 4176.
- `playwright.config.ts` gets an `instance-content` project per engine, with `baseURL: VANILLA_PREVIEW_URL` and `grep: /@instance-content/`. The other projects exclude that tag. So the full run runs both kinds, each against its own build, and the build count stays at four.

*Alternative:* keep the vanilla catalog and move only the tests that borrow a catalog address. Rejected: nothing would stop a new test from borrowing one, and the guard cannot see it, since the test serves the file itself.

### D4. The unit guard is in `fetchAppFile`

`fetchAppFile` throws for a requested pathname under `/samples/` or `/pages/`. The error names the address and points to `docs/code_conventions.md`, "Tests". It doesn't throw in the `instance-content` Vitest project:
- that project sets `UNIT_RUN=instance-content` in its `test.env`, and the helper reads it. The name follows `E2E_RUN`;
- the project includes `src/**/*.instance_content.test.{ts,tsx}`, and the `build`, `lib` and `main` projects exclude that pattern.

The two unit test files of instance content move to that pattern: `src/lib/mod/sample_mod.instance_content.test.ts` and `src/main/instance_catalog.instance_content.test.ts`.

- `npm run test` runs the default projects.
- `npm run test:instance-content` runs the `instance-content` project.
- `release:check` runs both.

*Alternative:* split the projects by file name only, with no variable. Rejected: `fetchAppFile` could not tell which project runs it.

### D5. Names

- Tag `@instance-content`.
- E2E run `instance-content`, which replaces `samples`.
- Scripts `test:e2e:instance-content` and `test:instance-content`.

The `instance-content` runs also run when a change touches the mod API specs, as the `samples` run does. The samples are real mods that use the API, so they show when an API change breaks a mod.

### D6. Fixtures

The fixtures grow from the existing tiles mod. Each one has a purpose that a test names:

```
  fixture                         kind        purpose
  ------------------------------  ----------  --------------------------------
  Tiles (tiles/)                  mod         type `item`: needs `title`.
                                              Matches every tile of Three items.
  Notes (notes/)                  mod         type `note`: needs `title` and
                                              `text`. Matches 1 of Three items.
  Pins (pins/)                    mod         type `pin`: needs `place`.
                                              Matches 0 of Three items, and all
                                              of them with `place <- title`.
  Three items                     collection  three tiles, one with `text`
  Labelled tiles                  collection  tiles with `label` (exists)
  Labelled items                  mosaic      Tiles + Labelled tiles, alias
                                              `title <- label` (exists)
  Pinned items                    mosaic      Pins + Three items, alias
                                              `place <- title`, two `show` lines
  long_titles/                    mod and     the tiles mod's files with a long
                                  collection  title, and Three items' tiles in a
                                              collection with a long title
  long_titles.yaml                mosaic      the long-titled mod and collection,
                                              with a long title of its own, for
                                              the folding and phone tests
```

- The pair Notes + Three items has no mosaic. It is the "unsaved combination" of the tests.
- The test catalog lists the three mods, both collections, and the mosaics Labelled items, Pinned items and the long-titled mosaic.
- The long titles are measured once, and the folding tests read the widths from the bar, not from fixed numbers. So a fixture's wording can change without moving a breakpoint.
- The mods' files are served by `serveAppOriginMod`, as the tiles mod's are. The catalog's other files sit in `e2e/test_mods/`.

### D7. The test plan

Based on the audit in the exploration. "Unit" names the unit test that already proves the dropped part.

| e2e test | Plan |
|---|---|
| Country Map's page: its mosaic with aliases, then Without a mosaic | drop (unit: `list_rows.test.ts`, "Open Country Map's page…") |
| Search through mosaics: laureates on | drop (unit: `list_search.test.ts`, `CombinationLists.test.tsx` "1 of 1 mosaics match") |
| Without a mosaic: Country Map with the laureates, and no mosaic | drop once a unit test checks that the run link has no `mosaic`; add that check if missing |
| Hovering the mod capsule requests the tile type files | drop (unit: `CombinationLists.test.tsx`, `hoverCapsule`) |
| Home link opens the repository, About link opens the repository | drop: the pages' wording is the owner's (unit: `page_markdown.test.tsx`, `target` and `rel`) |
| Default order and columns | keep only the pixel alignment of the columns |
| Sort by Name: kept for the next sandbox, reset by a reload | keep only "kept" and "reset" |
| Open the mosaic in its viewer | keep only "the viewer opens on that mosaic", on Labelled items |
| Edit the combination | keep only "New mosaic opens, back returns", on Notes + Three items |
| the other coupled stage bar, sidebar, user catalog and settings tests, and the `default_mods.spec.ts` tests that borrow a catalog address or point at a sample mod | keep, on the fixtures |
| About mark tests (light, dark, phone) | keep, on a page the test serves |
| `@sample` tests | retag `@instance-content` |

A kept test keeps its name, which is its scenario's name.

## Risks / Trade-offs

- [The full run previews four builds as now, but the default run loses the plain build] → The default run no longer starts the app with its real catalog. The `@instance-content` "Vanilla pages" and vanilla explorer tests cover it, and they run in every full run before a release.
- [A spec file imports `test` from Playwright and skips the guard] → The lint rule of D2 fails it. `npm run lint` is in every verification task.
- [A test serves its own file at a `/samples/` address and passes] → The test is then honest: it doesn't read instance content. The rewording in this change's deltas, and the conventions line, remove the reason to use such addresses.
- [Scenario names keep naming samples, such as "Laureates on the map"] → A modified requirement keeps its scenarios' names, so this change cannot rename them. The follow-up change can rename them with REMOVED and ADDED requirements if wanted. The tests keep the scenarios' names.
- [Some layout tests depended on the samples' title lengths, such as "they fold at about 594px"] → The long-titled fixture and widths read from the bar (D6).
- [A unit test reaches `public/samples/` through another helper than `fetchAppFile`] → Only `fetchAppFile` reads `public/` today. The convention line covers new helpers, and the follow-up change can add a lint rule if one appears.

## Migration Plan

The order inside the change: fixtures first, then the tests move to them, then the builds and runs, the rename and the docs. The guards come last, because a guard turned on earlier fails every test that has not moved yet. Rollback is reverting the change. Nothing in the app or its data changes.
