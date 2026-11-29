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
- No test waits for a duration or a number of turns, unless D6 lists it.
- Each bound is set once, in the config, or next to the test with the reason it needs more.
- The rules are checked against every case, and the cases they cannot handle are reported.

**Non-Goals:**
- Changing the mod test API, such as giving cases a clock. A need for one is a case of D6.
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

`vi.useFakeTimers` is a clock, not a wait, and is covered by D4. The real `setTimeout` that `src/test/fake_frames.ts` keeps for fake-timer tests is a clock too, but `waitForMessages` uses it to wait a real 20 ms, which is a wait (D2).

These results of the search are none of the three kinds, and stay:

- Awaiting a promise the code under test gives, such as `runtime.settled` in `settleStage` (`src/test/test_stages.ts`, `stage_controller.test.ts`) and `settleSandbox` (`stage_sandboxes.test.ts`): a condition.
- The `waitFor(…, 100)` calls in `src/lib/core/sandbox/sandbox_assertions.test.ts`, under fake timers: test input of the tests of the mod test API's `waitFor`.
- `recordPaints` in `e2e/theme_probes.ts` and `logPaint` in `e2e/tile_body_diagrams.spec.ts`: recorders that log paints, not waits.
- The `setTimeout` in `src/lib/core/sandbox/sandbox_test_runner.js`: app code, not a test.

### D2. The waits and their conditions

| Where | Wait | Condition to wait for |
|---|---|---|
| `src/main/stage/CombinationLists.test.tsx` | `settleLoads` (20 turns), `waitForSettling` (`SETTLE_INTERVAL_MS`) | The state the test checks: for example, the list shows no "Counting" image, or the recording saw the request. For the settle interval, fake `Date.now` and `setTimeout`, and serve files from memory (D4). |
| `src/main/stage/CombinationList.test.tsx` | `flushTurns` (3 turns) | The rendered state the test checks, with `findBy*` or `vi.waitFor` |
| `src/lib/core/combinations/fetch_limit.test.ts` | `flushPromises` (5 microtasks) | `vi.waitFor` on the held requests' count |
| `src/lib/tile/collection_loader.test.ts`, `src/lib/core/storage/browser_database.test.ts` | `waitForNextTask` | The state the test checks |
| `e2e/mod_engine_api.spec.ts` | `waitBriefly` (300 ms), proving a window message is ignored | A marker on the same channel: a listener the test adds to the app's window, after the app's own, answers the frame's message with a marker. A reply of the app would be posted before it, on the same window channel, so the frame receives only the marker. (A request on the private channel would not do: window and port messages are not ordered with each other.) |
| `e2e/tile_bodies.spec.ts` | 500 ms, proving no player is requested before a click | A sign the body finished: its placeholders, which the test already awaits, then a request the body makes after them, if one exists. If none does, this is a case of D6. |
| `e2e/sample_flashcards.spec.ts:607` | 3000 ms, proving a diagram is not drawn before the answer | The loader queues a diagram when its `IntersectionObserver` reports the block in view, and marks it busy (`aria-busy`) then; drawing is work, not a timer, so `page.clock` cannot stand for it. The sign: an `IntersectionObserver` made by the test reports the block, which it does after the loader's, made first. The block is then not busy, and no drawing shows. |
| `e2e/sample_flashcards.spec.ts:763`, `:772` | 600 ms, the "Show answer" pause | `page.clock`, installed before the page and paused before "Show answer", then run for the pause. It moves `event.timeStamp` in the three engines once paused (an installed clock that is not paused also follows real time), so the sample's `main.js` does not change. |
| `public/samples/mods/flashcards/test.js` | `waitMilliseconds(550)`, the same pause | The mod test API has no clock. Unless the `main.js` change above also lets the case control the pause without a duration, this is a case of D6. |
| `src/test/fake_frames.ts` and its users: `src/lib/core/engine/mod_session.test.ts`, `src/lib/core/stage/stage_checks.test.ts`, `stage_controller.test.ts`, `stage_sandboxes.test.ts`, `src/main/stage/StageView.test.tsx`, `src/main/pages/MarkdownPage.test.tsx`, `src/test/check_stages.ts` | `waitForMessages` (a real 20 ms, about 70 calls), and `waitForReceived` in `check_stages.ts` (up to 50 of them) | The message the test expects on the port, or the state it caused, with `vi.waitFor`. Under fake timers `vi.waitFor` moves the clock on each try, so a test that checks the clock's timing waits on its port's messages without it. If neither works, this is a case of D6. |
| `src/main/stage/MoreActionsMenu.test.tsx`, `src/main/stage/ListDetails.test.tsx`, `src/main/stage/StageView.test.tsx`, `src/main/user_catalog/user_catalog_store.test.ts` | `await Promise.resolve()` (1 or 2 microtasks), most inside `act` | The rendered state or the call the test checks, with `findBy*` or `vi.waitFor` |
| `e2e/layout_probes.ts` (`waitForLayout`), `e2e/stage_bar.spec.ts` (`waitTwoFrames`) | Two animation frames after a resize | A sign the resize was laid out: a `ResizeObserver` entry for the resized element, which the browser delivers after layout |
| `e2e/tile_body_diagrams.spec.ts` (`waitForQuietFrame`, 5 calls) | Two paints and 500 ms, proving a queued diagram did not start | A sign that it would have started by then, such as a later diagram that did start, or `page.clock` as for `sample_flashcards.spec.ts:607`. If neither exists, this is a case of D6. |

*Alternative:* Longer fixed waits. Rejected: they still fail on a slow enough machine, and slow down every run.

### D3. Bounds

- `vite.config.ts` sets `testTimeout` and the timeout of `vi.waitFor` and `expect.poll`. `playwright.config.ts` sets `timeout` and `expect.timeout`. Each value is the tool's default, unless a test shows it is too short on a loaded machine. The run of task 7.2 is that test.
- `playwright.config.ts` also sets `workers` to 40% of the CPUs, below Playwright's default of 50%: each worker runs a browser with its mod frames while the machine also builds the app. It keeps `fullyParallel`, which spreads the long files over the run and runs a file's tests in a different order each time.
- The per-test bounds:

| Where | Bound | What happens |
|---|---|---|
| `sample_flashcards.spec.ts:347`, `:354`; `sample_country_map.spec.ts:1312`, `:1326`; `sample_mosaics.spec.ts:154`, `:322`, `:334` | 170 s to 180 s for a sample's full check | Stay, as one named constant, `SAMPLE_CHECK_TIMEOUT` in a shared e2e module, with its reason. Each test then adds the same margin to it. |
| `default_mods.spec.ts:831`, `:2184` (`DEFAULT_MOD_CHECK_TIMEOUT`) | A default mod's check | Stays, with its reason next to the constant |
| `default_mods.spec.ts:456`, `site_consent.spec.ts:139` | 10 s | Removed if the config's bound is enough. Otherwise a comment says why. |
| `build/default_mods_plugin.test.ts:221` | 5 s for `expect.poll` on the dev server's file watcher | Removed if the config's bound is enough. Otherwise a comment says why. |

### D4. Fake clocks without real I/O

A test that fakes timers serves its files from memory. `src/test/test_files.ts` already serves test texts and falls back to `fetchAppFile`. The fake-timer tests get a variant with no fallback: the files a test needs are read before its clock is faked, and served from memory afterward.

The tests of `mods.check` read their fixtures this way (12 files, read many times). If moving them goes far beyond the tests' own files, this is a case of D6 instead. The rule may be stricter than it needs to be: faking only `setTimeout` leaves I/O promises running.

### D5. A flaky test is skipped with its cause

As the user decided: a flaky test is skipped until it is fixed. In e2e it uses `test.fixme(title, …)`, and in unit tests `it.skip(title, …)`. The line before it is a comment `// Flaky: <cause>`, which says what races and what was seen. The runners' summaries count the skipped tests, so they stay visible.

A unit test, `src/test/flaky_marks.test.ts`, reads the test files of D4 in `tidy-instance-content-tests` (`src/**/*.test.{ts,tsx}`, `build/**/*.test.ts`, `e2e/**`). It fails when a `test.fixme`, `it.skip`, `test.skip`, `describe.skip` or `describe.fixme` has neither a `// Flaky: <cause>` comment on the line before it nor a reason in its call, such as the WebKit redirect skip. A skip with only a reason is a platform limit, not a flake. Its matching function has its own cases.

The "Tests" section of `docs/code_conventions.md` gains one item saying this, and `docs/releasing.md`'s "A flaky test stops it too: rerun it, or fix the flake." becomes "A flaky test stops it too: fix it, or skip it with its cause (see "Tests" in code_conventions.md)."

"Stored mosaics › Exported folder" in `e2e/user_catalog.spec.ts`, flaky in WebKit, is the first test this applies to. Its cause is found first. If the cause is a fixed wait or a missing condition, it is fixed. Otherwise it is skipped in WebKit with its cause.

*Alternatives:* run flaky tests in a separate non-blocking run, or keep them blocking with only a note. Rejected by the user: the first lets a regression pass unnoticed, and the second keeps blocking releases.

### D6. Cases the rules cannot fix

A case that the rules cannot fix, or can fix only with a workaround they do not allow, is never worked around. It stays as it is and is listed here, with what would fix it, so the user can decide whether the principles or conventions change. The user reviewed these cases and decided that the rules stay as they are for now.

| Case | Rule it runs into | What would fix it |
|---|---|---|
| `vite.config.ts`: `vi.waitFor` keeps its fixed 1 s bound, which no Vitest option sets | "Bounds are set in one place"; "Timeouts are set in `playwright.config.ts` and `vite.config.ts`" | A convention that names the tools' fixed defaults, or one project wait whose bound the config sets |
| `src/main/stage/StageView.test.tsx`, "keeps the popover open when the window loses the focus elsewhere": still `waitForMessages` (20 ms). The focus check (`frame_focus.ts`) does nothing when the focus did not go to a frame, and the stage reads its files from disk | "To prove that something did not happen, a test first waits for a sign that it would have happened by then"; "A test that uses a fake clock does no real I/O" | A way to see the check run (`listenForFrameFocus` taking its scheduler), or `startTestStage` serving its files from memory |
| The tests of `mods.check`: `vi.waitFor` and `expect.poll` move a fake clock by 50 ms on each try | "A test owns the time and the state it depends on" | A convention for fake-clock tests to wait for events with a wait that does not move the clock |
| `e2e/tile_bodies.spec.ts`, "Nothing requested before a click": still 500 ms. No request of the body surely comes after a player's | "To prove that something did not happen, a test first waits for a sign…"; "never with `page.waitForTimeout`" | A rule that a test may show nothing could cause it, or a body that announces its placeholders and then makes a request |
| `public/samples/mods/flashcards/test.js`: still `waitMilliseconds(550)` for the sample's pause | "A test waits for a condition, not for a duration" | A clock in the mod test API (a mod API bump), or a rule for waiting out a duration the mod defines |
| `e2e/tile_body_diagrams.spec.ts`, "New tile while drawing": still `waitForQuietFrame`. A dropped drawing leaves no sign | "To prove that something did not happen, a test first waits for a sign…" | A probe that holds a second body whose drawing is the sign, or the loader announcing a dropped drawing |
| `e2e/stage_bar.spec.ts`, `foldsAt`: still two animation frames. The bar folds in a render after its `ResizeObserver` | "A test waits for a condition, not for a duration or a number of turns" | The bar keeping the width it last measured in a data attribute |

## Risks / Trade-offs

- [`page.clock` may not move `event.timeStamp` in every engine] → The flashcards tests are `@instance-content` and run in three engines in that run. A case that works in only some of them is a case of D6.
- [Condition waits hide a slow regression that a fixed wait would have caught as a failure] → Bounds stay at the tools' defaults, not raised to fit. A test that needs more says why.
- [Skipped flaky tests lose coverage] → The `// Flaky:` cause is required, the summaries count skips, and the release notes can list them.
- [Moving the check tests' fixtures to memory is large] → D4 allows reporting it instead of forcing it.
