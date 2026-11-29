# Design

## Context

See proposal.md, "Why". The facts that shape the approach:

- OpenSpec 2.2.0 refuses a MODIFIED requirement that drops a scenario, at validation and at archive. `rename-sample-scenarios` edited the main specs directly for the same reason, with `skip_specs: true`.
- The explorers' generic requirements ("Mod explorer", "Collection explorer", "Mosaic explorer") say they list each catalog entry in catalog order. Today only their vanilla scenarios state it, and those are `@instance-content` tests that run against the vanilla build. So the default run does not check the listing itself: in `e2e/default_mods.spec.ts`, the mod explorer's default-run test is only "Select a mod".
- The guards: `fetchAppFile` in `src/test/app_files.ts` refuses `/samples/` and `/pages/`, and `e2e/instance_content_guard.ts` watches the page's requests. Neither sees a `readFile` of `public/`. The files that read `public/` or the vanilla catalog from disk today are `src/test/app_files.ts`, `e2e/sample_mod.ts`, `e2e/vanilla_catalog.ts` and `e2e/sample_country_map.spec.ts`, all of them helpers or tests of instance content.

## Goals / Non-Goals

**Goals:**
- Each behavior of the explorers and of the vanilla catalog has one scenario and one test. The generic listing runs in the default run, on the test catalog, and the vanilla list in the instance-content run.
- The conventions say which tests may check what instance content says.
- No test title or test helper comment names a sample for a fixture.
- A test file outside the instance-content tests cannot read instance content from disk.

**Non-Goals:**
- Data strings in test-owned fixtures and fake rows, such as a fake list row titled "Country Map". They are data, as decided in `rename-sample-scenarios`.
- The flaky WebKit test "Stored mosaics › Exported folder".

## Decisions

### D1. The scenario edits

The tasks edit only these scenarios, in `openspec/specs/`. Requirement texts do not change.

| Spec / requirement | Scenario | Edit |
|---|---|---|
| `default-mods` / Mod explorer | Vanilla mod explorer lists the catalog's mods | Rename to "Explorer lists the catalog's mods". WHEN the mod explorer runs with a catalog that lists several mods. THEN its frame lists each of them, in catalog order, with its title and description. |
| `default-mods` / Mod explorer | Vanilla mod explorer lists no other mod | Remove: "Vanilla config lists the vanilla catalog's mods" says it. |
| `default-mods` / Mod explorer vanilla config | Select a mod of the vanilla catalog | Remove: "Select a mod" says it, and the vanilla config's viewer is in the next scenario. |
| `default-mods` / Mod explorer vanilla config | Vanilla mod explorer keeps the catalog's order | Rename to "Vanilla config lists the vanilla catalog's mods". WHEN the mod explorer runs in the vanilla app. THEN its frame lists exactly the vanilla catalog's mods, in its order, and selecting one shows it in the mod viewer. |
| `default-mods` / Collection explorer | Vanilla collection explorer lists the catalog's collections | Rename to "Explorer lists the catalog's collections". WHEN the collection explorer runs with a catalog that lists several collections. THEN its frame lists each of them, in catalog order, with its title, its description and its number of tiles. |
| `default-mods` / Collection explorer | Explorer requests no tile | WHEN the collection explorer runs, in place of "runs in the vanilla app". |
| `default-mods` / Collection explorer vanilla config | Vanilla collection explorer keeps the catalog's order | Rename to "Vanilla config lists the vanilla catalog's collections". WHEN the collection explorer runs in the vanilla app. THEN its frame lists exactly the vanilla catalog's collections, in its order, and selecting one shows it in the collection viewer. |
| `default-mods` / Mosaic explorer | Vanilla mosaic explorer lists the catalog's mosaics | Rename to "Explorer lists the catalog's mosaics". WHEN the mosaic explorer runs with a catalog that lists several mosaics, with "List the default mosaics of mods" off. THEN its frame lists each of them, in catalog order, each with its description, AND no mod file, collection file or tile file is requested. |
| `default-mods` / Mosaic explorer vanilla config | Vanilla mosaic explorer lists no default mosaic | Rename to "Vanilla config lists the vanilla catalog's mosaics". WHEN the mosaic explorer runs in the vanilla app, with "List the default mosaics of mods" off. THEN its frame lists exactly the vanilla catalog's mosaics, in its order, and "View" shows one in the mosaic viewer. |
| `catalog` / Vanilla instance catalog | Vanilla lists | THEN: "none is a default mod, a fixture or a mod's collection", without "or a default mosaic", which "No default mosaic listed" says. |
| `sample-mosaics` / Samples in the vanilla catalog | No sample default mosaic | Remove: `catalog`'s "No default mosaic listed" says it for any vanilla catalog. |

The new names are unique across the specs. The tests follow:
- the three "Explorer lists the catalog's …" tests run in the default run, untagged, on the test catalog (the test catalog lists three mods, two collections and three mosaics);
- the three "Vanilla config lists …" tests stay `@instance-content` and compare with the vanilla catalog, read from it;
- the tests of the removed scenarios are removed, after checking that what they asserted is in a kept test;
- in `src/main/instance_catalog.instance_content.test.ts`, "No sample default mosaic" is removed, and "Vanilla lists" no longer checks default mosaics.

*Alternative:* REMOVED and ADDED deltas under new requirement names. Rejected for the reasons of `rename-sample-scenarios`, design D1.

### D2. The convention says whose tests check wording

The "Tests" section of `docs/code_conventions.md` becomes, in its two last items:

> - The default test runs never read instance content. Their tests serve their own files. Guards fail a test that requests instance content, and a check fails a test file that reads it from disk.
> - A test of the app that uses instance content checks its structure, not its wording. Only the content's own tests, such as a sample's, check what it says. Both are tagged `@instance-content` in e2e, or named `*.instance_content.test.ts` in unit tests, and run only when that content changes, and before a release.

### D3. The test titles and comments

| File | Old title | New title |
|---|---|---|
| `src/main/stage/CombinationLists.test.tsx` | Open Book List's page: Back named after it, then its mosaic, then Without a mosaic, and nothing opened | Open a mod's page: Back named after it, then its mosaic, then Without a mosaic, and nothing opened |
| `src/main/stage/list_rows.test.ts` | Badge in the collection list: a sandbox of Country Map without a collection | Badge in the collection list: a sandbox of a mod without a collection |
| `src/main/stage/list_search.test.ts` | Found by its mosaic: \`laureates on\` matches Country Map through its mosaic | Found by its mosaic: text that only a mosaic's title holds matches its mod |
| `src/main/stage/list_search.test.ts` | Found by its own title: \`country\` matches Country Map by title, and its page opens with no search | Found by its own title: text in a mod's title matches it, and its page opens with no search |
| `src/main/stage/StageView.test.tsx` | No question for the sample mod | No question for the book list fixture mod |
| `src/lib/tile/tile_type_schema.test.ts` | reads the sample book type | reads the book fixture type |
| `src/lib/mod/mod_format.test.ts` | reads the sample book list mod | reads the book list fixture mod |
| `src/lib/core/stage/stage_controller.test.ts` | asks nothing for the sample mod, from the app's origin | asks nothing for the book list fixture mod, from the app's origin |
| `src/lib/core/engine/mod_launch.test.ts` | matches the sample mod's range with no file issue | matches an untyped mod's range with no file issue |
| `src/lib/files/yaml_parser.test.ts` | parses the sample collection | parses the books fixture collection |
| `src/lib/tile/collection_format.test.ts` | reads the sample collection | reads the books fixture collection |

The test functions' names follow, such as `asksNothingForSample` becoming `asksNothingForFixture`.

The comments:
- `src/test/app_files.ts`: "the files unit tests read, apart from the shipped sample" becomes "the files unit tests read".
- `src/test/test_launches.ts`: "How a test launch differs from the sample defaults" becomes "How a test launch differs from `TEST_DEFAULTS`".
- `src/test/fixtures/mods/book_list/main.js`: "Sample mod:" becomes "Book list fixture mod:".

### D4. The disk guard is a unit test that reads the test files

`src/test/instance_content_reads.test.ts` lists the test files and test helpers:
- `src/**/*.test.{ts,tsx}` and `src/test/**`;
- `build/**/*.test.ts`;
- `e2e/**`.

It fails when one of them names a path to instance content on disk: `public` followed by `samples` or `pages`, written as one path or as path segments, or the vanilla catalog's file `main/instance_catalog.ts`. It does not match the engine's `lib/core/engine/instance_catalog.ts` or the test catalog `src/test/registries/test_instance_catalog.ts`, which are not instance content. Its message names each file and the convention.

Allowed:
- the instance-content tests: `*.instance_content.test.{ts,tsx}` and `e2e/sample_*.spec.ts`;
- their helpers: `e2e/sample_mod.ts` and `e2e/vanilla_catalog.ts`;
- `src/test/app_files.ts`, which serves `public/` and holds the request guard;
- the guards' own tests: `src/test/app_files.test.ts` and `e2e/instance_content_guard.spec.ts`.

The matching is a function with its own cases, among them a path written as `join(PUBLIC, "samples")`, so the test tests the check, not only today's files.

`e2e/default_mods.spec.ts` imports `e2e/vanilla_catalog.ts` for its `@instance-content` tests, and does not read from disk itself, so it is not allowed and passes.

*Alternatives:*
- An `oxlint` rule. Rejected: `no-restricted-imports` sees imports, not path strings, and the project's lint has no rule for string contents.
- A runtime guard on `fs` in Vitest. Rejected: e2e helpers run in Node outside Vitest, and patching `fs` would hide the reads of the allowed helpers.

## Risks / Trade-offs

- [The disk check matches by text, so a path built in an unusual way slips through] → It catches the forms used in the repository today, and its cases document them. The convention line names the rule, so a reviewer sees an unusual form.
- [The generic explorer tests depend on the test catalog's size] → They compare with the test catalog's entries, read from `src/test/registries/test_instance_catalog.ts`, not with fixed counts.
- [Removing a scenario loses an assertion its test had] → D1 asks to check each removed test's assertions against a kept test before removing it.
