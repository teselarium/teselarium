# Tasks

Each task that meets a case the rules cannot fix adds it to `rule_gaps.md` (design D6) and goes on. It does not work around the case.

## 1. Inventory and bounds

- [ ] 1.1 Run the search of design D1 and compare its results with the tables of D2 and D3. Add a case that is not in them to D2 or D3 before fixing it, and classify each result as a wait, a fake that answers late, or a bound. Create `rule_gaps.md` with a heading and no entries.
- [ ] 1.2 Set the bounds of D3 in `vite.config.ts` (`testTimeout`, and the timeout of `vi.waitFor` and `expect.poll`) and in `playwright.config.ts` (`timeout`, `expect.timeout`), each with a comment on what it bounds. Verify that `npm run test` and `npm run test:e2e` pass.

## 2. Unit test waits

- [ ] 2.1 Replace `settleLoads` and `waitForSettling` in `src/main/stage/CombinationLists.test.tsx` with waits for the conditions of D2. The tests of the settle interval fake `Date.now` and `setTimeout` and serve their files from memory (D4). Verify that the file passes 20 runs in a row (`npx vitest run src/main/stage/CombinationLists.test.tsx --repeat 20` or a loop), and passes while `npm run build` runs.
- [ ] 2.2 Replace `flushTurns` in `src/main/stage/CombinationList.test.tsx`, `flushPromises` in `src/lib/core/combinations/fetch_limit.test.ts`, and `waitForNextTask` in `src/lib/tile/collection_loader.test.ts` and `src/lib/core/storage/browser_database.test.ts`, as D2 says. Verify that `npm run test` passes with the same number of tests.

## 3. Fake clocks without real I/O

- [ ] 3.1 Give `src/test/test_files.ts` a way to serve, from memory only, files read before the clock is faked (D4). Use it in `src/lib/core/stage/stage_checks.test.ts`, `stage_check_cases.test.ts`, and the two fake-timer tests of `stage_controller.test.ts`. If that goes far beyond those tests' own files, add the case to `rule_gaps.md` with what it would take, and leave these tests as they are. Verify that `npm run test` passes.

## 4. E2E waits and bounds

- [ ] 4.1 Replace `waitBriefly` in `e2e/mod_engine_api.spec.ts` and the wait in "Nothing requested before a click" in `e2e/tile_bodies.spec.ts`, as D2 says. Verify with `npx playwright test e2e/mod_engine_api.spec.ts e2e/tile_bodies.spec.ts`.
- [ ] 4.2 Replace the three waits of `e2e/sample_flashcards.spec.ts` and `waitMilliseconds` in `public/samples/mods/flashcards/test.js` with `page.clock` or a clock the sample's `main.js` reads, as D2 says, without changing what the sample does. Verify with `E2E_RUN=instance-content npx playwright test e2e/sample_flashcards.spec.ts` in all three engines, and with the sample's own check.
- [ ] 4.3 Apply D3 to the per-test bounds: one shared `SAMPLE_CHECK_TIMEOUT` with its reason, a reason next to `DEFAULT_MOD_CHECK_TIMEOUT`, and the two 10 s bounds removed or explained. Verify with `npm run test:e2e` and `npm run test:e2e:instance-content`.

## 5. Flaky tests

- [ ] 5.1 Add `src/test/flaky_marks.test.ts` (design D5). Its matching function's cases are:
  - a `test.fixme` and an `it.skip` with `// Flaky: <cause>` on the line before: allowed;
  - the same without the comment, or with `// Flaky:` and no cause: refused;
  - `test.skip(browserName === "webkit", "<reason>")`: allowed, as a platform limit.

  Verify that `npm run test` passes, and that a scratch test file with an `it.skip` and no cause makes it fail, naming the file and line (then delete it).
- [ ] 5.2 Add the D5 item on marking flaky tests to "Tests" in `docs/code_conventions.md`, and change the flaky-test sentence of `docs/releasing.md` as D5 says.
- [ ] 5.3 Find the cause of the WebKit flake "Stored mosaics › Exported folder" in `e2e/user_catalog.spec.ts`, for example with `npx playwright test e2e/user_catalog.spec.ts -g "Exported folder" --project webkit --repeat-each 30`. Fix it if the cause is a fixed wait or a missing condition. Otherwise skip it in WebKit with `// Flaky: <cause>`. Verify with the same command.

## 6. Gap report

- [ ] 6.1 Complete `rule_gaps.md`: each entry has the case, the rule it runs into (quoted), what was tried, and what would fix it (D6). If it has no entries, say so. Show it to the user and pause until the user decides whether the principles or conventions change. Any change to them is made by the user's decision, not by this task.

## 7. Changeset and verification

- [ ] 7.1 Add `.changeset/wait-for-conditions-in-tests.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "Tests wait for what they check instead of for a fixed time, and flaky tests are skipped with their cause." Verify with `npx changeset status`.
- [ ] 7.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change touches instance-content tests (the flashcards sample's tests), also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass.

## Workflow follow-up

- Archive the change once it is reviewed and the gap report is decided. With `skip_specs: true`, archiving applies no delta.
