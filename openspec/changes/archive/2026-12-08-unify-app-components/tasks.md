# Tasks

## 1. Vendored components

- [x] 1.1 Generate `item`, `field` and `empty` with `npx shadcn@4.22.1 add item field empty`, review the diff, and list them in `src/vendor/shadcn/README.md`'s component table. If the registry lacks one, compose a project component of the same name from existing shadcn parts instead, and note it in design.md. Verify that `npm run build` and `npm run lint` pass and the files are byte-identical to the CLI's output.

## 2. Badge and Alert

- [x] 2.1 Add the project `Badge` with the variants of design.md's table, move `StatusBadge`'s and every direct badge import's users to it, remove `StatusBadge`, and extend the lint rule to `badge.tsx`. Verify with unit tests that each variant renders a badge holding its content (not its class names), that `npm run lint` fails on a direct badge import, and that `grep -rn 'StatusBadge' src` returns nothing.
- [x] 2.2 Write the unit tests of "App alerts announce by urgency" first, and see them fail against shadcn's `Alert`. Then add the project `Alert` (small shadow on both variants, `border-destructive` and `role="alert"` on destructive, `role="status"` on default), move every alert import to it, and extend the lint rule to `alert.tsx`. Verify that the role tests pass, that `npm run lint` fails on a direct alert import, and that the load-error e2e tests still pass.
- [x] 2.3 Add every badge variant and both alerts to the component gallery (`src/test/gallery/ComponentGallery.tsx`) and the gallery test mod (`e2e/test_mods/gallery/`), and their pairs as `buildPair` entries in `PARITY_PAIRS` of `e2e/theme_parity.spec.ts`. Verify that the cases "Status badges in both color schemes" and "Error alert" pass in light and dark, and that the check fails when one override is removed.

## 3. Dialogs and popovers

- [x] 3.1 Add `StageDialogTitle` (an `<h2>` with the `id` the dialog's `labelledBy` uses), `StageDialogDescription`, `StageDialogStatus` (a `role="status"` paragraph) and `StageDialogFooter`, and use them for the dialog uses of design.md's tables: the titles and footers of `CatalogDialogFrame`, `ApiMismatchDialog`, `ActionDialog` and `PlayerDialog`, the seven status messages and the five explanations. Verify with unit tests that the title is a level 2 heading naming its dialog and that the status part has the role `status`; that `grep -rn 'text-lg font-semibold tracking-tight\|mt-4 flex justify-end gap-2' src/main` returns only the dialog parts; and that the dialog e2e tests pass, including at 360×740.
- [x] 3.2 Add `StagePopoverDescription` and use it in `SitesChip` and `MessagePopover`, and add `ComingSoonLabel`, holding the text once, and use it in `SidebarItem` and `SettingsPage`. Verify with unit tests of their content, that the literal "Coming soon" appears only in `ComingSoonLabel`, and that the sidebar and stage bar e2e tests pass.

## 4. Settings and lists

- [x] 4.1 Add `SettingsSection` (a real `<h2>` inside the card's title) and use it for each Settings card. Verify with a unit test that each section's heading is an `h2` element, that `grep -rn 'role="heading"' src/main/settings` returns nothing, and that the Settings e2e tests pass.
- [x] 4.2 Move the Settings rows, `UserCatalogRow` and `RecentlyUsedRow` to `Item`, keeping `<li>` where a row is a list item today, their secondary text to the `Item` parts of design.md's table, the form rows to `Field` with `FieldDescription` (including the field hint in `AddMosaicDialog`), and empty-list messages to `Empty`. Verify with unit tests that the lists keep their `listitem`s, that `grep -rn 'flex items-center gap-3 py-2' src/main` returns nothing, and that the Settings and user catalog unit and e2e tests pass, including at 360×740 in light and dark.
- [x] 4.3 Fix the Mod permissions group header on a phone, found while applying: at 360×740 the expand button of a mod's or a mosaic's group breaks its title one letter per line, because the title and the counts are separate flex items of the button and the title may break anywhere. Put the subject label, the title and the counts in one text span next to the chevron, so they wrap as text. Write the e2e check first, at 360×740 in light and dark, and see it fail: a group whose title fits keeps it on one line. Verify that it passes after the fix, and that the Settings unit and e2e tests pass.

## 5. Utilities

- [x] 5.1 Replace every `[overflow-wrap:anywhere]` with `wrap-anywhere`. Verify with `grep -rn 'overflow-wrap:anywhere' src/main` returning nothing, and that the long-word e2e tests pass.
- [x] 5.2 Check why the four `min-h-8` button constants (`CatalogDialogFrame`, `UserCatalogRow`, `FilePickers`, `HistoryDialog`) use a minimum height, and replace them with one size of the project `Button`, leaving the non-button uses in `ReviewList` and `AddMosaicDialog` as they are. Verify with `grep -rn 'min-h-8' src/main` returning only the `Button` wrapper, `ReviewList.tsx` and `AddMosaicDialog.tsx`, and that the affected dialogs' e2e tests pass at 360×740.

## 6. Guard

- [x] 6.1 Add `src/test/class_patterns.test.ts` as design.md describes, with `CLASS_PATTERN_ALLOWANCES` listing the remaining coincidences (at least the site line's details and the message's source) with their reasons. Verify that it passes on the result of groups 2 to 5, and that it fails, naming the pattern and the files, when a four-utility class string is copied into a second file or when `[overflow-wrap:anywhere]` is added back.

## 7. Conventions and docs

- [x] 7.1 Add the two rules of design.md to `docs/code_conventions.md`, "UI components", the first pointing to "User interfaces" in the principles and to the guard. Add the app components (`Badge`, `Alert`, `Item`, `Field`, `Empty`, `SettingsSection`, the dialog and popover parts, `ComingSoonLabel`) to the theme README's vocabulary table, and replace `StatusBadge` with `Badge` in `docs/modules/main/README.md`. Verify that every component the docs name exists in `src/main/` or `src/vendor/shadcn/ui/`, and that `grep -rn 'StatusBadge' docs` returns nothing.

## 8. Release

- [x] 8.1 Add `.changeset/unify-app-components.md` with a patch bump and a one-line summary: the app's error alerts have a red border, alerts a small shadow, and notices no longer interrupt screen readers, matching mods.
- [x] 8.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`, and verify that each passes.
