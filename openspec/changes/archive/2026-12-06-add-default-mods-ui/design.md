# Design

## Context

Each default mod is a folder under `default_mods/`, built by `build/default_mod_build.ts` into self-contained `main.js` and `test.js` bundles. Today the build:

- treats every subfolder of `default_mods/` as a mod (`listDefaultModNames`), so a new subfolder would be served as a mod;
- fails when a bundle loads a file outside the mod folder and `node_modules/` (`findOutsideFile`), a rule stated in `default_mods/README.md` and enforced again by the `default_mods/**` override in `.oxlintrc.json`.

So shared code is impossible today. The mods duplicate it instead: `buildBadge` ×3, `buildErrorAlert` ×3, `buildStatusMessage` ×4, `buildButton` and `buildCell` ×2, and the stacking-table CSS copied between the mod viewer and the mosaic viewer. Each mod injects its own layout CSS from a string (`addViewerStyle()` and equivalents).

`unify-app-and-mod-look` provides the base styles this change builds on: the data list, the `link` variant, tabs, icons in buttons, the small shadow.

## Goals / Non-Goals

**Goals:**

- One source for every interface piece two default mods share.
- The viewers and explorers redesigned on it, as the specs describe.
- The shared parts tested once, at the lowest level that can prove them.

**Non-Goals:**

- Offering the parts to other mods (no `theme` value, no docs for authors, no mod API change).
- The mosaic viewer's edit mode (`rework-mosaic-editor`).
- A part no default mod uses yet, such as the item (list row): it's added by the first change that needs it.

## Decisions

### `default_mods/ui/`, organized by part

| Module | Part | Hook | Replaces |
|---|---|---|---|
| `ui/part_styles.ts` | adds the parts' CSS to the frame, once | — | each mod's copy of shared CSS |
| `ui/page_header.ts` | page header card | `<article data-tes-part="page-header">` with a `<header>` | three viewer layouts |
| `ui/actions.ts` | action row, action buttons | `[data-tes-part="actions"]` | `buildButton` copies, ad-hoc `<p>`/`<form>` rows |
| `ui/card_grid.ts` | grid of cards, actions at the bottom | `[data-tes-part="card-grid"]` | the explorers' own grids |
| `ui/data_list.ts` | data list | `<dl data-tes-variant="data-list">` (base) | `addDefinition`, `buildMetadataList` |
| `ui/empty_state.ts` | empty state | `[data-tes-part="empty"]` | "(none)" paragraphs |
| `ui/badges.ts`, `ui/alerts.ts` | badge, alert, status, failure | `data-tes-variant`, `role` (base) | `buildBadge` ×3, `buildErrorAlert` ×3, `buildStatusMessage` ×4 |
| `ui/stacking_table.ts` | table that stacks below 30rem, with explicit roles | `<table>` (base) | `buildCell` ×2 and the copied CSS |
| `ui/icons.ts` | action icons | `<svg aria-hidden="true">` | — |

Names follow the conventions' naming rule (shadcn's names first, `data-tes-part` only where HTML and ARIA have none). The folder is named `ui`: it holds interface code, and inside `default_mods/` the name reads as "the default mods' interface". *Alternative:* `look/`. Rejected because the folder holds structure and behavior too, not only appearance, which is what "look" means in the docs and the look tests.

### CSS in the `teselarium` layer, from TypeScript strings

Each part module exports its CSS as a string, and `ui/part_styles.ts` appends one `<style>` with `@layer teselarium { … }` holding the CSS of the parts the mod uses. In the frame, the base stylesheet declares the layer first, so:

- the parts come after the base rules in the same layer, and win where both style an element;
- any unlayered rule of the mod still wins over both, as the base stylesheet's contract promises.

That also keeps the existing spec scenario true: a mod's own styles (outside the layer) are still layout only.

*Alternatives:* `.css` files imported as text need a loader in the default-mod build, more machinery for the same result. Rejected for now. Unlayered CSS would make the parts beat the mods' own rules on specificity alone. Rejected.

### Build, lint, types

- **`listDefaultModNames`** skips `ui`. The name `ui` is reserved: no default mod can be called that, and `default_mods/README.md` says so.
- **`findOutsideFile`** accepts files under `default_mods/ui/`. Its error message names the allowed places (the mod's folder, `default_mods/ui/`, npm packages).
- **Dev server:** when a file of `default_mods/ui/` changes, the plugin rebuilds every default mod. That's simpler than tracking which mod imports what, and the mods are small.
- **Lint:** the `default_mods/**` override in `.oxlintrc.json` allows imports of `default_mods/ui/` and keeps forbidding the app's `src/`, `e2e/` and `build/`. The `ui/` folder itself imports only npm packages and `mod_api.d.ts` types.
- **Types:** `tsconfig.default_mods.json` already covers `default_mods/`. A task confirms `ui/` is included.

### Tests at the lowest level

- **Unit tests** in `default_mods/ui/*.test.ts`, in a new Vitest project `default-mods-ui` (jsdom), part of `npm run test`, since default mods are parts of the app. They cover each builder's structure, roles, hooks and accessible names, with their own fixtures.
- **Look cases** in each mod's `test/` keep checking colors and the theme in both color schemes, through `mods.check`.
- **E2E**, in `e2e/default_mods.spec.ts`: the layout scenarios that need real layout (cards on one row, actions lined up, phone viewports, no sideways scroll).

Behaviors the unit tests prove aren't re-tested per mod.

### Icons

`ui/icons.ts` imports from `lucide` (`createElement` and each icon by name, so the bundler keeps only those) and exposes a fixed map from action to icon. Where the app already shows the same action, the mods use the app's icon, so the same action looks the same in both:

| Action | Icon | In the app |
|---|---|---|
| Open, Open mosaic, Open default mosaic | `Play` | — |
| View | `Eye` | — |
| Edit, Edit a copy | `Pencil` | `Pencil` |
| Check, Check mod, Check mosaic | `ShieldCheck` | `ShieldCheck` |
| Download | `Download` | — |
| Import | `Upload` | — |
| Add, Add by URL | `Plus` | — |
| Remove | `Trash2` | — |

Each icon gets `aria-hidden="true"`, so the button's accessible name doesn't change. `lucide` and `lucide-react` are both declared with the exact version `1.61.0`, without a caret: `lucide-react` was `^1.61.0`, so `npm update` could have moved it alone. `default_mods/README.md` says the two are updated together.

### Page layouts

- **Viewers:** a page-header card first, then content cards. In the mod viewer, the title and version badge move into the card. "Run with this collection" becomes its own card after the header. In the mosaic viewer, the actions move from the page's end into the header, and "Mod" and "Collection" become a card pair (two columns from 40rem, the same `@media` style as the stacking tables), followed by "Details" (config and aliases) and "Permissions" cards. Section headings inside cards are `h2` at the base size. Each card is a `<section aria-labelledby>` pointing at its heading, instead of repeating the text in `aria-label`.
- **Explorers:** cards in a card grid. Each card is a flex column whose action row has `margin-top: auto`, so the rows line up at the bottom of equal-height cards.
- **Renames:** the explorers' `buildModItem`, `buildCollectionItem` and `buildMosaicItem`, which build a grid cell holding a card, become `buildModCell`, `buildCollectionCell` and `buildMosaicCell`.

## Risks / Trade-offs

- **[A change in `ui/` affects every default mod]** → That's the point. The unit tests and the mods' cases run in the default test runs, so a break shows up at once.
- **[Each mod bundles its own copy of the parts]** A few KB repeated across seven bundles. → Accepted: bundles stay self-contained, so a default mod can still be replaced alone.
- **[The default mods stop being plain-HTML examples]** → The book list sample stays one, and the theme README points to it.
- **[Phase-two lock-in]** If the parts are offered to other mods later, their names become API. → They're internal now, and renaming is free until then. The hooks already follow the naming rule.
- **[`lucide` and `lucide-react` drift]** → Both are pinned to the same exact version, so neither moves without an edit to `package.json`, and the edit that updates one updates the other.

## Migration Plan

No data migration. Mods are rebuilt from source. Rollback is reverting the change.
