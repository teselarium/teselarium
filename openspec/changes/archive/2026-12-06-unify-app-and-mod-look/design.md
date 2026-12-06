# Design

## Context

The look lives in three places, kept in step by hand:

- the theme tokens (`src/lib/core/theme/theme_tokens.ts`), the single source of colors;
- the app's Tailwind setup (`src/main/app.css`), where shadcn's variables alias the tokens, and the vendored shadcn components (`src/vendor/shadcn/ui/`), which are never edited by hand;
- the mods' classless base stylesheet (`src/lib/core/theme/base_stylesheet.css`), which rebuilds the app's components for frames.

Each copy drifted in small ways, listed in proposal.md. Nothing compares them. The vendored shadcn classes can't be changed, so the app side can only be adjusted through aliases in `app.css` or through project components that wrap shadcn's.

## Goals / Non-Goals

**Goals:**

- One set of token values and one vocabulary for the app and the mods.
- Drift between the base stylesheet and the app's components fails a test.
- The new base styles the redesign of the default mods needs (field groups, tabs, data list, link button, icons in buttons) exist before that redesign.

**Non-Goals:**

- The default mods' layout and shared code (`add-default-mods-ui`).
- Badges and alerts in the parity check, and the app's repeated class strings (`unify-app-components`).
- A second axis for variants (tone × appearance): the naming rule keeps shadcn's single axis.

## Decisions

### Token values

| Token | Light | Dark | Note |
|---|---|---|---|
| `--tes-background` | `#fdf9f0` (was `#f6f1e7`) | `#0f141d` | lighter page in light |
| `--tes-muted` | `#f6f1e7` (was `#f9f5ee`) | `#141a25` | buttons and quiet fills, darker than the page in light, lighter in dark |
| `--tes-secondary` | `#ece4d4` (was teal) | `#222b3a` (was teal) | shadcn's quiet fill, one step beyond muted |
| `--tes-secondary-foreground` | `#1d2433` | `#f2ede3` | the foreground color |
| `--tes-link` (new) | `#0b6f6c` | `#4fc3bb` | the former `--tes-secondary` |
| `--tes-shadow-sm` (new) | `2px 2px 0 rgb(0 0 0 / 0.06)` | same | the panels' shadow |

Contrast was computed for the new pairs. In light: `--tes-muted-foreground` on `--tes-muted` is 5.50, `--tes-link` on the new `--tes-background` is 5.70 and on `--tes-muted` 5.32, `--tes-warning` on `--tes-muted` 5.27, the foreground on `--tes-secondary` 12.29. In dark, the foreground on `--tes-secondary` is 12.21. The contrast unit test checks them all.

**Buttons use `--tes-muted`, not a new token.** Muted already means "a quiet raised fill" in shadcn, and its dark value is already slightly lighter than the page, which is what dark buttons need. A dedicated button token would be one more name with the same value. *Alternative:* a `--tes-control` token. Rejected as a duplicate.

**`--tes-link` takes the teal, not a renamed `--tes-secondary-*` pair.** Teal is a text color (links, "important" alerts, code titles, the app's mosaic shape), so it needs no `-foreground`. `--tes-link` replaces `--tes-secondary` in the contrast requirement's text roles.

### The small shadow

`--tes-shadow-sm` is the hard, unblurred shadow the app's panels already use, because a blurred shadow next to a running frame slows WebKit down (comment in `app.css`). In `app.css`:

- `--shadow-panel` becomes `var(--tes-shadow-sm)`;
- Tailwind's `--shadow-xs` and `--shadow-sm` are set to `var(--tes-shadow-sm)` in `@theme inline`, so the vendored components' `shadow-xs` and `shadow-sm` (button, card, input, checkbox, switch, select) take the token without editing them.

Form fields carry no shadow in mods, so the app's field wrappers add `shadow-none`. The value is the same in both color schemes: 6% black is nearly invisible on the dark page, where the lighter surfaces give the depth, as `app.css` already says for the canvas.

*Alternative:* a blurred `shadow-xs` like stock shadcn. Rejected for the WebKit cost, and so that panels and controls share one shadow.

### App wrappers carry the overrides

The vendored classes differ from the base stylesheet in ways only an override can fix. Each override lives in one project component in `src/main/` that wraps the shadcn one, as the conventions ask:

| Wrapper | Override | Why |
|---|---|---|
| `Button` | outline: `bg-muted`, also in dark (in place of `dark:bg-input/30`) | buttons on `--tes-muted` |
| `Button` | all variants: `rounded-lg` | shadcn's `rounded-md` is 2px less than `--tes-radius` |
| `Button` | destructive: `text-destructive-foreground`, full `bg-destructive` in dark | shadcn uses white text and a 60% fill in dark; the base uses the role's foreground |
| `Button` | link: `text-link underline` | shadcn's link is `text-primary`, underlined on hover; links are teal and underlined everywhere else |
| `Card` | `rounded-lg` | shadcn's `rounded-xl` is 4px more than `--tes-radius` |
| `Input` | `bg-card rounded-lg shadow-none`, also in dark | the base's field is a `card` surface without a shadow |

`app.css` adds `--link: var(--tes-link)` and `--color-link` for the `text-link` utility. A `no-restricted-imports` rule in `.oxlintrc.json` makes project code import these three components from their wrappers only, so a new screen can't bypass the overrides. The 21 button imports, the Card import and the Input import move to the wrappers.

*Alternative:* overrides at each call site. Rejected: 21 copies of the same classes, and the next screen would forget them.

The table is a starting point. The parity check (below) is what decides when it's complete: any remaining difference fails it.

### The parity check

An e2e test, `e2e/theme_parity.spec.ts`, holds the list of pairs as data: for each pair, a locator in the app and a locator in a mod frame, and the list of exceptions with their reasons. It compares the computed background color, text color, border color, border width, border radius and box shadow of each pair, in the light and in the dark color scheme.

Both sides are rendered by a gallery that exists only in e2e builds:

- **App side:** a page, added through the e2e build's Vite aliases (`E2E_BASE_ALIASES` in `vite.config.ts`), that renders each wrapped component variant;
- **Mod side:** a test mod in the e2e test mods that renders the mirrored elements with no styles of its own.

The gallery doubles as a visual review of the pairs. *Alternative:* find the components in real screens (Settings, the stage bar). Rejected: several variants (ghost, link, destructive) appear in no stable screen, and screen changes would break the check.

The only exception in this change is the focus ring: the mods' ring is a solid 3px `--tes-ring` outline, because shadcn's translucent ring would need a color literal. It's named in the theme README with that reason.

### New base styles

- **Field groups:** `fieldset` gets a 1px `--tes-border` border, `--tes-radius`, padding `--tes-space-4`, and `min-width: 0` so it can shrink in a narrow frame. `legend` gets weight 600 and horizontal padding `--tes-space-2`.
- **Tabs:** `[role="tablist"]` is an inline flex row on `--tes-muted` with `--tes-radius` and a small inner padding. `[role="tab"]` loses its border and fill, and `[role="tab"][aria-selected="true"]` takes `--tes-card` and `--tes-shadow-sm`. The rule that gives `[role="tab"][aria-selected="true"]` the pressed outline is removed. Keyboard focus keeps the ordinary focus ring.
- **Data list:** `dl[data-tes-variant="data-list"]` is a grid with `max-content minmax(0, 1fr)` columns and `dd` margins removed. Below 30rem it's one column. It uses the same 30rem breakpoint as the viewers' stacking tables (`@media (max-width: 29.99rem)`). Terms take `--tes-muted-foreground`.
- **Link button:** `button[data-tes-variant="link"]` has no border, fill, shadow or padding, is in `--tes-link`, and is underlined like `<a>`.
- **Icons in buttons:** `button svg { width: 1rem; height: 1rem; flex-shrink: 0; }` with `stroke: currentColor` left to the icon, which follows the button's `color`.
- **Shadows:** `--tes-shadow-sm` on the elements the spec lists; `button[aria-pressed="true"]` and `button:active` get `box-shadow: none`. Ghost and link buttons have none.

### Settings title

The base stylesheet's `h1` stays 2rem. `app.css` adds a `--text-page-title` size to `@theme` (2rem, line height 1.25), with a comment pointing to the base stylesheet's `h1`. The Settings title uses `text-page-title font-semibold tracking-tight` in place of `text-2xl`. The `theme` requirement "App page titles follow the heading scale" tests it against a mod's `<h1>`.

### Mod API 0.3.0

`MOD_API_VERSION` becomes `0.3.0`. The surface guard gets a `0.3.0` entry repeating `0.2.0`'s: it records method, event and key names, not token names, as the `0.2.0` note already explains. The engine README gets a version note: the renamed token and the changed `secondary`, a minor bump because mods using them break, with every shipped, sample and test mod moved to `^0.3.0` in the same change. Specs and tests that used `^0.3.0` as "an API this app is not" move to `^1.0.0`, which stays a later API until the project reaches 1.0.

### Conventions and docs

- **`docs/code_conventions.md`, "UI components":**
  - the naming rule: pattern names are shadcn's, or a consensus name where shadcn has none; hooks in mods are an HTML element or an ARIA role when one exists, otherwise `data-tes-part="<name>"`, with `data-tes-variant` for variants; `primary` names shadcn's `default`, because a button without a variant is already the outline button;
  - shadows join colors, fonts, radius and spacing among the values that come from tokens.
- **`docs/code_conventions.md`, "Docs":** a base-stylesheet rule that mirrors an app component is a pair in the parity check, and a change to either side updates the other in the same change.
- **Theme README:** token table and contrast note, renamed tokens (`--tes-secondary` → `--tes-link` for teal), base stylesheet coverage, the vocabulary table (name, app component, mod hook) replacing the HTML-comment mapping, the parity check and its exceptions.

## Risks / Trade-offs

- **[Tailwind may not accept a `var()` for `--shadow-xs`]** Tailwind v4 composes shadow utilities with `--tw-shadow-color`. → The first task checks the generated CSS for `shadow-xs` and `shadow-sm`. If the value isn't used as is, the wrappers set `shadow-(--tes-shadow-sm)` instead.
- **[The new shadow is nearly invisible in dark]** → Accepted: dark depth comes from lighter surfaces. A per-scheme value can come later without changing names.
- **[Breaking renames]** Mods using `--tes-secondary` as teal, or the `secondary` badge as a tag, change look. → No mod exists outside this repository. The book list sample moves to `tag`, and the mod API's minor bump makes any other `^0.2.0` mod ask before it starts.
- **[The parity check can be noisy]** Computed colors can differ only in format (`rgb` versus `rgba` with alpha 1). → The check normalizes colors before comparing them.
- **[Pages change too]** Markdown pages use the base stylesheet, so they get the lighter page and the new button fill. → Intended. The page sanitizer's badge list gains `tag`.

## Migration Plan

A single change, no data migration. Stored theme choices are unaffected. Rollback is reverting the change.
