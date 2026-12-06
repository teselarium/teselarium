# Proposal

## Why

The app and its mods are meant to share one look, but they have drifted apart. In light, a plain button in a mod has the page's own color, so it barely stands out. The app's shadcn buttons have a small shadow and a lighter fill in dark, and the mods' buttons have neither. `<fieldset>` and tabs have no styles, so the mosaic editor shows the browser's grey grooves. The same word means different things: `secondary` is a grey fill in shadcn, a teal fill in the app and a teal outline in mods. And nothing checks that a mod's elements still match the app's components, which is how the drift went unnoticed.

This change settles the shared look and its vocabulary before the default mods are redesigned on top of it (`add-default-mods-ui`, `rework-mosaic-editor`) and the app's components are tidied (`unify-app-components`). There are no users outside this repository yet, so names can still change at no cost.

## What Changes

- **Lighter page, distinct buttons**: in light, `--tes-background` becomes `#fdf9f0` and `--tes-muted` `#f6f1e7`, the page's former color. A plain button is filled with `--tes-muted` instead of `--tes-background`. In dark, `--tes-muted` stays `#141a25`, slightly lighter than the page. The app's outline buttons take the same fill.
- **Small shadow**: a new token `--tes-shadow-sm`, the panels' hard, unblurred shadow, which the app's panel shadow now uses too. Buttons (except ghost and link), cards (`<article>`), alerts, statuses and `<kbd>` get it. Pressed and active buttons drop it, and form fields don't get it.
- **BREAKING: `secondary` takes shadcn's meaning**: `--tes-secondary` becomes a quiet fill (light `#ece4d4`, dark `#222b3a`) with text in `--tes-secondary-foreground` (the foreground color). The teal moves to a new token, `--tes-link`, used by links, "important" alerts and highlighted code titles. A `secondary` button or badge is now a quiet fill; the green tag badge becomes `data-tes-variant="tag"`.
- **New base styles**: `<fieldset>` and `<legend>` as a field group; `role="tablist"` and `role="tab"` as a segmented control; a `link` button variant; icons inside buttons sized to the text; and `<dl data-tes-variant="data-list">`, terms and values in two columns in a wide frame and stacked in a narrow one.
- **One heading scale**: the app's page title (Settings) has the same size as the level 1 heading of pages and mods (2rem).
- **Parity with the app, checked**: each base-stylesheet element that mirrors an app component has the same computed colors, border, radius and shadow as the component in both color schemes, apart from named exceptions such as the focus ring. A test compares each pair. This change checks the buttons, the card and the input; `unify-app-components` adds the badges and alerts when it tidies those components.
- **Mod API `0.3.0`**: the token and variant renames break mods that used them, so the mod API takes a minor bump, and the shipped, sample and test mods move to `^0.3.0`. Specs and tests that used `^0.3.0` as "an API this app is not" move to `^1.0.0`.
- **Conventions**: `docs/code_conventions.md` gets the naming rule for interface patterns (shadcn's names first, HTML and ARIA hooks first, `data-tes-part` otherwise, `primary` for shadcn's `default`), shadows among the values that come from tokens, and the rule that a base-stylesheet rule mirroring an app component is a pair in the parity check.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `theme`: the token list gains `--tes-link` and `--tes-shadow-sm`, `--tes-link` takes `--tes-secondary`'s place among the text roles, the quiet surfaces must stand apart from the page, the app's page titles follow the mods' heading scale, and the app's components and the base stylesheet must match in pairs.
- `mod-theme`: plain buttons take `--tes-muted`, raised elements get the small shadow, field groups, tabs and data lists get styles, and the variants change (`secondary` as a quiet fill, new `link` and `tag`).
- `mod-api-version`: the mod API version becomes `0.3.0`, and the inspect scenario's "other API" range becomes `^1.0.0`.
- `default-mods`: the mod viewer's secondary run button has the muted fill, and its "other API" scenario uses `^1.0.0`.
- `mod-check`, `mod-stage`, `stage-bar`: their "other API" scenarios use `^1.0.0`. The behavior is unchanged.

## Impact

- **Code**: `src/lib/core/theme/` (token values and names, base stylesheet, contrast test), `src/main/app.css` (aliases, panel shadow, Tailwind's `--shadow-xs`/`--shadow-sm`), project wrappers in `src/main/` for shadcn's Button, Card and Input, which the app's imports of those components move to, the Settings title, `src/main/pages/page_sanitize_schema.ts` (the `tag` badge), `src/lib/core/engine/mod_api_version.ts` and the surface guard.
- **Mods**: every default mod and sample mod's `api` range, the book list sample's genre badges (`tag`), and `TEST_MOD_API_RANGE` in `src/test/fixture_mods.ts` and `e2e/mod_routes.ts`.
- **Docs**: the theme README (token table, base stylesheet, the vocabulary table, renamed tokens), the engine README's mod API version notes, `docs/code_conventions.md`.
- **Phones and color schemes**: every color and shadow requirement says what holds in light and in dark, and the parity check runs in both. The data list stacks its terms and values in a frame narrower than 30rem, checked at 360×740. The other changes don't depend on the viewport.
- **Mod API**: minor bump to `0.3.0`, because the renamed token (`--tes-secondary` → `--tes-link`) and the changed meaning of `secondary` break mods that use them. The app takes a minor bump too.
- **Dependencies**: none.
- **Out of scope**: the default mods' shared interface and redesign (`add-default-mods-ui`), the mosaic editor (`rework-mosaic-editor`), and the app's repeated class strings (`unify-app-components`).
