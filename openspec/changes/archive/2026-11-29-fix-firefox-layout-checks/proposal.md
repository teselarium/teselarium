# Proposal

## Why

The release check before 0.2.1 (`npm run release:check`) fails on two Firefox e2e tests, and they fail on every run. The app lays out correctly in both cases. Two layout checks in the tests read Firefox's measurements more strictly than the layout rules allow:

- "Tinted images in pages › Mark in a link on a phone viewport" (`e2e/app_pages.spec.ts`) calls `isFullyShown` (`e2e/layout_probes.ts`) on an inline `<a>`. For an inline box, `clientWidth` and `clientHeight` are 0 in every engine, as CSSOM says. Chromium also gives 0 for `scrollWidth` and `scrollHeight`, but Firefox gives the box's real size (110 × 19 at 360 px wide). So "fits itself" (`scrollWidth <= clientWidth`) is false in Firefox, though the link lies inside the viewport (left 146, right 256).
- "Viewer tables stack in a narrow frame › Wide frame keeps the columns" (`e2e/default_mods.spec.ts`) uses `expectSideBySide`, which requires each box's `left` to be at least the previous box's `right`, exactly. Firefox lays out in 1/60 px units, so two touching columns read `right = 551.1333312988281` and `left = 551.13330078125`, a difference of 3e-6 px.

## What Changes

- **`isFullyShown` and inline elements.** An element whose computed `display` is `inline` counts as fitting itself, and only its box is checked against the document's width. `overflow` does not apply to inline boxes, so they cannot clip what they hold, and this does not depend on the engine. This fixes the helper for every caller, not just this test.
- **A sub-pixel tolerance in `expectSideBySide`.** A box may start up to a named tolerance (0.5 px) before the previous box ends. This hides rounding, but a real overlap of a pixel or more still fails. The `top` check in the same function already rounds (`toBeCloseTo(..., 0)`).
- No spec-level behavior changes: only e2e test helpers change. So the change declares `skip_specs: true`.

Phone viewport and color schemes: no interface or layout changes, so this does not apply. The first fixed test runs at a phone viewport (360×740) and keeps doing so.

Mod API version: **none**. No mod API spec changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None (`skip_specs: true`).

## Impact

- `e2e/layout_probes.ts` (`isFullyShown`) and its callers in `e2e/app_pages.spec.ts`, `e2e/app_sidebar.spec.ts`, `e2e/stage_bar.spec.ts` and `e2e/default_mods.spec.ts`.
- `e2e/default_mods.spec.ts` (`expectSideBySide`).
- No change to the app, its mods' behavior or the mod API. A patch changeset.
