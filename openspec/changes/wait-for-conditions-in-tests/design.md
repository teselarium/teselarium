# Design

## Context

See proposal.md, "Why". The rules applied are the "Tests" items of `docs/code_principles.md` and `docs/code_conventions.md` on waiting, bounds, fake clocks and flaky tests.

The current state, from a search of the test files:

- No timeout is set in `vite.config.ts` or `playwright.config.ts`, so the tools' defaults apply: Vitest 5 s per test and 1 s for `vi.waitFor` and `expect.poll`, Testing Library 1 s for `findBy*`, Playwright 30 s per test and 5 s per assertion, no retries.
- Eleven per-test timeouts are written in e2e tests (D3).
- The tests of `mods.check` (`stage_checks.test.ts`, `stage_check_cases.test.ts`, two tests of `stage_controller.test.ts`) fake `setTimeout` and also read fixtures from disk through `fetchAppFile`, against the rule that a fake clock does no real I/O.
- The mod test API (`mod-tests`) gives a case `waitFor(fn, timeout)`, but no clock. The flashcards sample's "Show answer" pause compares `event.timeStamp` with the time the answer was shown (`GRADE_CLICK_PAUSE`, 500 ms).
- One test is skipped today, for a platform limit rather than a flake: "Tile link that redirects" in WebKit (`e2e/mod_sandbox.spec.ts`, `test.skip(browserName === "webkit", reason)`).

## Goals / Non-Goals

**Goals:**
- No test waits for a duration or a number of turns, unless the gap report lists it.
- Each bound is set once, in the config, or next to the test with the reason it needs more.
- The rules are checked against every case, and the cases they cannot handle are reported.

**Non-Goals:**
- Changing the mod test API, such as giving cases a clock. A need for one goes in the gap report.
- Changing what the app or a mod does. A sample's `main.js` may only gain a way for its tests to control time, as D2 says.
- Making the tests faster. Bounds are ceilings, not expected durations.

## Decisions

### D1. What counts as a wait

A search of `src/`, `e2e/`, `build/`, `default_mods/*/test/` and `public/**/test.js` for `setTimeout`, `waitForTimeout`, loops of `await` turns and `timeout:` finds three kinds:

| Kind | Example | What happens |
|---|---|---|
| A wait for a duration or for turns | `settleLoads`, `flushTurns`, `waitBriefly` | Replaced (D2) |
| A fake that answers late on purpose | `SLOW_MOUNT_MS` in `e2e/mod_routes.ts`, the delayed diagram in `e2e/tile_body_diagrams.spec.ts` | Stays: it is test input |
| A bound | `test.setTimeout(180000)` | D3 |

`vi.useFakeTimers` and the real `setTimeout` that `src/test/fake_frames.ts` keeps for fake-timer tests are clocks, not waits. They are covered by D4.

### D2. The waits and their conditions

| Where | Wait | Condition to wait for |
|---|---|---|
| `src/main/stage/CombinationLists.test.tsx` | `settleLoads` (20 turns), `waitForSettling` (`SETTLE_INTERVAL_MS`) | The state the test checks: for example, the list shows no "Counting" image, or the recording saw the request. For the settle interval, fake `Date.now` and `setTimeout`, and serve files from memory (D4). |
| `src/main/stage/CombinationList.test.tsx` | `flushTurns` (3 turns) | The rendered state the test checks, with `findBy*` or `vi.waitFor` |
| `src/lib/core/combinations/fetch_limit.test.ts` | `flushPromises` (5 microtasks) | `vi.waitFor` on the held requests' count |
| `src/lib/tile/collection_loader.test.ts`, `src/lib/core/storage/browser_database.test.ts` | `waitForNextTask` | The state the test checks |
| `e2e/mod_engine_api.spec.ts` | `waitBriefly` (300 ms), proving a window message is ignored | Send a valid request after the ignored one, and wait for its answer. The channel answers in order, so the ignored message would have been answered first. |
| `e2e/tile_bodies.spec.ts` | 500 ms, proving no player is requested before a click | A sign the body finished: its placeholders, which the test already awaits, then a request the body makes after them, if one exists. If none does, this goes in the gap report. |
| `e2e/sample_flashcards.spec.ts:607` | 3000 ms, proving a diagram is not drawn before the answer | Playwright's `page.clock`: install it, run the time a drawing takes, check there is no drawing |
| `e2e/sample_flashcards.spec.ts:763`, `:772` | 600 ms, the "Show answer" pause | `page.clock`, if it moves `event.timeStamp`. If it does not, the sample's `main.js` may read the time from `performance.now()` instead, which the clock controls. If neither works, this goes in the gap report. |
| `public/samples/mods/flashcards/test.js` | `waitMilliseconds(550)`, the same pause | The mod test API has no clock. Unless the `main.js` change above also lets the case control the pause without a duration, this goes in the gap report. |

*Alternative:* Longer fixed waits. Rejected: they still fail on a slow enough machine, and slow down every run.

### D3. Bounds

- `vite.config.ts` sets `testTimeout` and the timeout of `vi.waitFor` and `expect.poll`. `playwright.config.ts` sets `timeout` and `expect.timeout`. Each value is the tool's default, unless a test shows it is too short on a loaded machine. The run of task 5.2 is that test.
- The per-test bounds:

| Where | Bound | What happens |
|---|---|---|
| `sample_flashcards.spec.ts:347`, `:354`; `sample_country_map.spec.ts:1312`, `:1326`; `sample_mosaics.spec.ts:154`, `:322`, `:334` | 170 s to 180 s for a sample's full check | Stay, as one named constant, `SAMPLE_CHECK_TIMEOUT` in a shared e2e module, with its reason. Each test then adds the same margin to it. |
| `default_mods.spec.ts:831`, `:2184` (`DEFAULT_MOD_CHECK_TIMEOUT`) | A default mod's check | Stays, with its reason next to the constant |
| `default_mods.spec.ts:456`, `site_consent.spec.ts:139` | 10 s | Removed if the config's bound is enough. Otherwise a comment says why. |

### D4. Fake clocks without real I/O

A test that fakes timers serves its files from memory. `src/test/test_files.ts` already serves test texts and falls back to `fetchAppFile`. The fake-timer tests get a variant with no fallback: the files a test needs are read before its clock is faked, and served from memory afterward.

The tests of `mods.check` read 51 fixtures this way. If moving them goes far beyond the tests' own files, this case goes in the gap report instead, with what it would take. The rule may be stricter than it needs to be: faking only `setTimeout` leaves I/O promises running.

### D5. A flaky test is skipped with its cause

As the user decided: a flaky test is skipped until it is fixed. In e2e it uses `test.fixme(title, …)`, and in unit tests `it.skip(title, …)`. The line before it is a comment `// Flaky: <cause>`, which says what races and what was seen. The runners' summaries count the skipped tests, so they stay visible.

A unit test, `src/test/flaky_marks.test.ts`, reads the test files of D4 in `tidy-instance-content-tests` (`src/**/*.test.{ts,tsx}`, `build/**/*.test.ts`, `e2e/**`). It fails when a `test.fixme`, `it.skip`, `test.skip`, `describe.skip` or `describe.fixme` has neither a `// Flaky: <cause>` comment on the line before it nor a reason in its call, such as the WebKit redirect skip. A skip with only a reason is a platform limit, not a flake. Its matching function has its own cases.

The "Tests" section of `docs/code_conventions.md` gains one item saying this, and `docs/releasing.md`'s "A flaky test stops it too: rerun it, or fix the flake." becomes "A flaky test stops it too: fix it, or skip it with its cause (see "Tests" in code_conventions.md)."

"Stored mosaics › Exported folder" in `e2e/user_catalog.spec.ts`, flaky in WebKit, is the first test this applies to. Its cause is found first. If the cause is a fixed wait or a missing condition, it is fixed. Otherwise it is skipped in WebKit with its cause.

*Alternatives:* run flaky tests in a separate non-blocking run, or keep them blocking with only a note. Rejected by the user: the first lets a regression pass unnoticed, and the second keeps blocking releases.

### D6. The gap report

`rule_gaps.md`, in this change's folder, gets one entry per case that the rules cannot fix, or can fix only with a workaround they do not allow:

- the case (file and test);
- the rule it runs into, quoted;
- what was tried;
- what would fix it: a change to the rule, to a tool (such as a clock for mod tests), or to the code under test.

A case is never worked around to keep the report empty. Task 5.1 shows the report to the user and pauses, so the user decides whether to update the principles or conventions before the change is archived. An empty report is also an answer, and says so.

## Risks / Trade-offs

- [`page.clock` may not move `event.timeStamp` in every engine] → The flashcards tests are `@instance-content` and run in three engines in that run. A case that works in only some of them goes in the gap report.
- [Condition waits hide a slow regression that a fixed wait would have caught as a failure] → Bounds stay at the tools' defaults, not raised to fit. A test that needs more says why.
- [Skipped flaky tests lose coverage] → The `// Flaky:` cause is required, the summaries count skips, and the release notes can list them.
- [Moving the check tests' fixtures to memory is large] → D4 allows reporting it instead of forcing it.
