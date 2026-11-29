# Tasks

The two failing e2e tests are the failing tests for this change: each fix starts by seeing its test fail in Firefox, and ends with it passing there.

## 1. Inline elements in `isFullyShown`

- [ ] 1.1 Verify that "Mark in a link on a phone viewport" fails in Firefox before the fix: `E2E_RUN=full npx playwright test e2e/app_pages.spec.ts -g "Mark in a link on a phone viewport" --project=firefox`.
- [ ] 1.2 In `isFullyShown` (`e2e/layout_probes.ts`), treat an element whose computed `display` is `inline` as fitting itself, and check only its box against the document's width. Extract the "fits itself" check into its own named function rather than nesting it. Its comment says why: `overflow` does not apply to inline boxes, and Firefox gives them a `scrollWidth` and `scrollHeight` while their `clientWidth` and `clientHeight` are 0. Update the doc comment of `isFullyShown` to match. Verify that the command of 1.1 passes in `--project=firefox`, `--project=chromium` and `--project=webkit`, 5 runs each (`--repeat-each=5`).
- [ ] 1.3 Verify that the other callers of `isFullyShown` still pass in all three engines: `npx playwright test e2e/app_sidebar.spec.ts e2e/stage_bar.spec.ts e2e/default_mods.spec.ts`.

## 2. Sub-pixel tolerance in `expectSideBySide`

- [ ] 2.1 Verify that "Wide frame keeps the columns" fails in Firefox before the fix: `npx playwright test e2e/default_mods.spec.ts -g "Wide frame keeps the columns" --project=firefox`.
- [ ] 2.2 In `e2e/default_mods.spec.ts`, add a named constant for the sub-pixel tolerance (0.5 px). Its comment says why: engines lay out in fractions of a pixel, so the edges of touching boxes differ by rounding. Then let `expectSideBySide` accept a box whose `left` is at least the previous box's `right` minus that tolerance. Verify that the command of 2.1 passes in all three engines, 5 runs each (`--repeat-each=5`).

## 3. Changeset and verification

- [ ] 3.1 Add `.changeset/fix-firefox-layout-checks.md` with a patch bump for `teselarium`, following the "Bump rule" of `docs/releasing.md`, and the summary "Two layout checks in the tests no longer fail in Firefox on sub-pixel measurements." Verify with `npx changeset status`.
- [ ] 3.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Verify that all pass.

## Workflow follow-up

- Archive the change after the user's review.
- Release 0.2.1 with `npm run version`, which runs the full release check (including `npm run test:e2e:full`) before `changeset version`.
