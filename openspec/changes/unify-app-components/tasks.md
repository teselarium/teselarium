# Tasks

## 1. Vendored components

- [ ] 1.1 Generate `item`, `field` and `empty` with `npx shadcn@4.22.1 add item field empty`, review the diff, and list them in `src/vendor/shadcn/README.md`'s component table. If the registry lacks one, compose a project component of the same name from existing shadcn parts instead, and note it in design.md. Verify that `npm run build` and `npm run lint` pass and the files are byte-identical to the CLI's output.

## 2. Badge and Alert

- [ ] 2.1 Add the project `Badge` with the variants of design.md's table, move `StatusBadge`'s and every direct badge import's users to it, remove `StatusBadge`, and extend the lint rule to `badge.tsx`. Verify with unit tests of each variant's classes, and that `npm run lint` fails on a direct badge import.
- [ ] 2.2 Add the project `Alert` (small shadow on both variants, `border-destructive` on destructive), move every alert import to it, and extend the lint rule to `alert.tsx`. Verify with unit tests, and that the load-error e2e tests still pass.
- [ ] 2.3 Add every badge variant and both alerts to the component gallery (`src/test/gallery/ComponentGallery.tsx`) and the gallery test mod (`e2e/test_mods/gallery/`), and their pairs as `buildPair` entries in `PARITY_PAIRS` of `e2e/theme_parity.spec.ts`. Verify that the cases "Status badges in both color schemes" and "Error alert" pass in light and dark, and that the check fails when one override is removed.

## 3. Dialogs

- [ ] 3.1 Add `StageDialogTitle`, `StageDialogDescription` and `StageDialogFooter` and use them in `CatalogDialogFrame`, `ApiMismatchDialog`, `ActionDialog` and `PlayerDialog`. Verify that their unit tests and dialog e2e tests pass, including at 360×740.

## 4. Settings and lists

- [ ] 4.1 Add `SettingsSection` (a real `<h2>` inside the card's title) and use it for each Settings card, removing `role="heading"` patches. Verify with a unit test that each section's heading is an `h2` element, and that the Settings e2e tests pass.
- [ ] 4.2 Move the Settings rows, `UserCatalogRow` and `RecentlyUsedRow` to `Item`, the form rows to `Field` with `FieldDescription`, and empty-list messages to `Empty`. Verify that the Settings and user catalog unit and e2e tests pass, including at 360×740 in light and dark.

## 5. Utilities

- [ ] 5.1 Replace every `[overflow-wrap:anywhere]` with `wrap-anywhere`. Verify with `grep -rn 'overflow-wrap:anywhere' src/main` returning nothing, and that the long-word e2e tests pass.
- [ ] 5.2 Check why the four `min-h-8` button constants (`CatalogDialogFrame`, `UserCatalogRow`, `FilePickers`, `HistoryDialog`) use a minimum height, and replace them with one size of the project `Button`, leaving the non-button uses in `ReviewList` and `AddMosaicDialog` as they are. Verify with `grep -rn 'min-h-8' src/main` returning only the `Button` wrapper, `ReviewList.tsx` and `AddMosaicDialog.tsx`, and that the affected dialogs' e2e tests pass at 360×740.

## 6. Conventions and docs

- [ ] 6.1 Add the two rules of design.md to `docs/code_conventions.md`, "UI components", and the app components (`Badge`, `Alert`, `Item`, `Field`, `Empty`, `SettingsSection`, the dialog parts) to the theme README's vocabulary table. Verify that every component named exists in `src/main/` or `src/vendor/shadcn/ui/`.

## 7. Release

- [ ] 7.1 Add `.changeset/unify-app-components.md` with a patch bump and a one-line summary: the app's error alerts have a red border and alerts a small shadow, matching mods.
- [ ] 7.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`, and verify that each passes.
