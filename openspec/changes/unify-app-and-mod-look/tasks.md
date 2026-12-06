# Tasks

## 1. Tokens

- [ ] 1.1 In `src/lib/core/theme/theme_tokens.ts`, set the light `--tes-background` to `#fdf9f0` and `--tes-muted` to `#f6f1e7`; give `--tes-secondary` the quiet fill (`#ece4d4` / `#222b3a`) and `--tes-secondary-foreground` the foreground color; add `--tes-link` (`#0b6f6c` / `#4fc3bb`) after `--tes-secondary-foreground` and `--tes-shadow-sm` (`2px 2px 0 rgb(0 0 0 / 0.06)`) after `--tes-shadow`. Verify that `theme_tokens.test.ts` passes with the new token list and the twenty-four color tokens differing between schemes.
- [ ] 1.2 Update the contrast test so `--tes-link` replaces `--tes-secondary` among the text roles, and add the "Quiet surfaces stand apart from the page" checks (muted and secondary luminance against the background, in both schemes). Verify that `npm run test` passes the contrast and luminance cases.

## 2. Base stylesheet

- [ ] 2.1 Fill plain buttons and the `outline` variant with `--tes-muted`, and give buttons (except ghost and link), `<article>`, non-empty alerts and statuses, and `<kbd>` the `--tes-shadow-sm` shadow; remove it on `button[aria-pressed="true"]` and `button:active`. Verify with e2e cases in `e2e/mod_theme.spec.ts` for "Buttons look like the app's buttons", "Plain button stands out from the page" (light and dark), "Shadows on raised elements", "Pressed button" and "No shadow".
- [ ] 2.2 Make the `secondary` button and badge a quiet fill in `--tes-secondary` / `--tes-secondary-foreground`; add the `tag` badge (the former secondary badge, in `--tes-highlight`) and the `link` button variant in `--tes-link`; move the other teal uses (links, the "important" alert, highlighted code titles) to `--tes-link`. Verify with e2e cases "Secondary button is a quiet fill", "Link button", "Tag badge", "Secondary badge is a quiet fill" and "Outline submit button", in light and dark.
- [ ] 2.3 Add the field group (`fieldset`, `legend`), tabs (`[role="tablist"]`, `[role="tab"]`, removing the pressed outline from the selected tab) and icon-in-button rules. Verify with e2e cases "Fieldset and legend" and "Selected tab" in light and dark, "Tabs on a phone" at 360×740, and "Icon in a button".
- [ ] 2.4 Add `dl[data-tes-variant="data-list"]`: two columns from 30rem, stacked below. Verify with e2e cases "Wide frame" at 1280×800 and "Data list on a phone" at 360×740, including that the document cannot scroll sideways.

## 3. App side

- [ ] 3.1 In `src/main/app.css`, add `--link` / `--color-link`, make `--shadow-panel` and Tailwind's `--shadow-xs` / `--shadow-sm` use `var(--tes-shadow-sm)`, and set `--mosaic-shape` to `--tes-link`. Verify in the built CSS (`npm run build`) that the `shadow-xs`, `shadow-sm` and `shadow-panel` utilities resolve to the token. If Tailwind rewrites the value, switch the wrappers of 3.2 to `shadow-(--tes-shadow-sm)` and note it in design.md.
- [ ] 3.2 Add the `Button`, `Card` and `Input` wrappers in `src/main/` with the overrides of design.md's table, move every project import of those three vendored components to the wrappers, give the app's other field components (`Checkbox`, `Switch`, `NativeSelect`) `shadow-none` at their call sites, and add the `no-restricted-imports` rule. Verify with unit tests of the wrappers' classes, and that `npm run lint` fails on a direct import of `@/vendor/shadcn/ui/button.tsx` outside its wrapper.
- [ ] 3.3 Add `--text-page-title` to `app.css` and use it for the Settings title. Verify with e2e cases "Settings title" (against a test mod's `<h1>`) and "Settings title on a phone" at 360×740.
- [ ] 3.4 Add `tag` to the badge variants of `src/main/pages/page_sanitize_schema.ts`. Verify with a unit test that a page's `<span data-tes-variant="tag">` keeps its attribute.

## 4. Parity check

- [ ] 4.1 Add the e2e-only gallery page through the e2e build's aliases, rendering each wrapped Button variant, a Card and an Input, and a test mod rendering the mirrored plain elements with no styles of its own. Verify that both open in `npm run test:e2e` without browser errors.
- [ ] 4.2 Add `e2e/theme_parity.spec.ts` with the pairs and the focus-ring exception as data, comparing normalized computed background, text color, border color and width, radius and box shadow in light and in dark. Fix any remaining difference in the wrappers or the base stylesheet until it passes. Verify that it passes, and that it fails when one wrapper override is removed.

## 5. Mod API 0.3.0

- [ ] 5.1 Set `MOD_API_VERSION` to `0.3.0`, add the surface guard's `0.3.0` entry repeating `0.2.0`'s, and add the version note to the engine README's "Mod API version". Verify that `mod_api_surface.test.ts` passes.
- [ ] 5.2 Move every default, sample and test mod's `api` range and `TEST_MOD_API_RANGE` (in `src/test/fixture_mods.ts` and `e2e/mod_routes.ts`) to `^0.3.0`, and every test and fixture that uses `^0.3.0` as "an API this app is not" to `^1.0.0`. Verify with `grep -rn '0\.2\.0\|\^0\.3\.0'` that no range is left behind, and that the API-mismatch tests of `mod-check`, `mod-stage`, `stage-bar` and the mod viewer pass.

## 6. Mods and samples

- [ ] 6.1 Update the default mods' look cases and e2e expectations that read the plain button's fill (the mod viewer's "Run without tiles"), and change the default mods' remaining `secondary` badges, if any, to the variant that keeps their meaning. Verify that "Default mods ship their tests" passes in `npm run test:e2e`.
- [ ] 6.2 Change the book list sample's genre badges to `data-tes-variant="tag"` and its doc comment. Verify with `npm run test:instance-content` and `npm run test:e2e:instance-content` that the sample's card shows its genre badges in the tag colors.

## 7. Docs and conventions

- [ ] 7.1 Update the theme README: token table and contrast note, renamed tokens (`--tes-secondary` → `--tes-link`), the new base styles, the vocabulary table (name, app component, mod hook) in place of the HTML-comment mapping, and the parity check with its focus-ring exception. Verify that every token, variant and hook in the README exists in `theme_tokens.ts` or `base_stylesheet.css`.
- [ ] 7.2 Add to `docs/code_conventions.md` the naming rule and shadows among the token values ("UI components"), and the parity rule ("Docs"). Verify that each rule points to the theme README instead of repeating the vocabulary.

## 8. Release

- [ ] 8.1 Add `.changeset/unify-app-and-mod-look.md` with a minor bump (the mod API takes a minor bump) and a one-line summary: a lighter page, buttons and cards with a small shadow, new styles for field groups, tabs and data lists, and `secondary` renamed (teal is now `--tes-link`).
- [ ] 8.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify that each passes.
