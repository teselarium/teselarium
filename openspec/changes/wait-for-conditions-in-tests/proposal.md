# Proposal

## Why

The "Tests" sections of `docs/code_principles.md` and `docs/code_conventions.md` now say how a test waits: for a condition the action caused, within a bound set in one place, never for a duration or a number of turns. The existing tests predate these rules, and the tests that break them are the ones that fail on a loaded machine. For example, "Opened after hovering: every mod shows its score at once" failed in the verification of `tidy-instance-content-tests` because `settleLoads` waits a fixed 20 timer turns while fixtures load from disk.

The rules are new, so applying them is also their first test. A case the rules cannot fix shows a gap in them. This change lists such cases instead of working around them.

## What Changes

- **Condition waits.** Each wait in the unit tests, the e2e tests and the mods' test files that waits for a duration or a number of turns is replaced by a wait for a condition the action caused. A fake that answers late on purpose stays: it is test input, not a wait.
- **Bounds in one place.** `vite.config.ts` and `playwright.config.ts` set the timeouts of tests and of their waits. Each per-test timeout that stays says why in a comment. The others are removed.
- **Fake clocks without real I/O.** A test that uses fake timers serves its files from memory.
- **Flaky tests are marked.** A flaky test is skipped with its cause, and a unit check fails when a skipped test names no cause. The known WebKit flake "Stored mosaics › Exported folder" is fixed, or marked this way. `docs/releasing.md` no longer says to rerun a flaky test.
- **Cases the rules cannot fix.** Each case that cannot be fixed under the rules, or only with a workaround the rules do not allow, is listed in the design (D6), with the rule it runs into and what would fix it. The user then decides whether to update the principles or conventions again.
- No spec-level behavior changes: only tests, test helpers, test configuration and docs change. So the change declares `skip_specs: true`. A sample's own `test.js` may change. A sample's `main.js` may change only to let its tests control time, without changing what it does.

Phone viewport and color schemes: no interface or layout changes, so this does not apply.

Mod API version: **none**. No mod API spec changes. The mod test API (`mod-tests`) is not changed. If a mod's tests need something it lacks, such as a clock, that is listed with the cases the rules cannot fix.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None (`skip_specs: true`).

## Impact

- Unit tests: `src/main/stage/CombinationLists.test.tsx`, `src/main/stage/CombinationList.test.tsx`, `src/lib/core/combinations/fetch_limit.test.ts`, `src/lib/tile/collection_loader.test.ts`, `src/lib/core/storage/browser_database.test.ts`, and the fake-timer tests that read fixtures from disk (`src/lib/core/stage/stage_checks.test.ts`, `stage_check_cases.test.ts`, `stage_controller.test.ts`), the users of `waitForMessages` (`src/test/fake_frames.ts`, `src/test/check_stages.ts`, `src/lib/core/engine/mod_session.test.ts`, `stage_sandboxes.test.ts`, `src/main/stage/StageView.test.tsx`, `src/main/pages/MarkdownPage.test.tsx`), the microtask turns of `src/main/stage/MoreActionsMenu.test.tsx`, `ListDetails.test.tsx` and `src/main/user_catalog/user_catalog_store.test.ts`, and the bound of `build/default_mods_plugin.test.ts`.
- E2E tests: `e2e/mod_engine_api.spec.ts`, `e2e/tile_bodies.spec.ts`, `e2e/sample_flashcards.spec.ts`, `e2e/user_catalog.spec.ts`, the frame waits of `e2e/layout_probes.ts`, `e2e/stage_bar.spec.ts` and `e2e/tile_body_diagrams.spec.ts`, and the per-test timeouts in `e2e/default_mods.spec.ts`, `e2e/sample_*.spec.ts` and `e2e/site_consent.spec.ts`.
- Mods' test files: `public/samples/mods/flashcards/test.js`.
- `vite.config.ts`, `playwright.config.ts`, a new unit check for flaky marks, `docs/code_conventions.md` ("Tests": how a flaky test is marked), `docs/releasing.md`.
- No change to the app, its mods' behavior or the mod API. A patch changeset.
