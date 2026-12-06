# Tasks

## 1. Shared folder: build, lint, tests

- [ ] 1.1 Make `listDefaultModNames` skip `default_mods/ui/` and make `findOutsideFile` accept files under it, with an error message that names the allowed places. Verify with build unit tests for "The interface folder is not served", "Import from the interface folder" and "Import from another mod".
- [ ] 1.2 Make the default mods Vite plugin rebuild every default mod when a file of `default_mods/ui/` changes. Verify with a build unit test for "Changed part".
- [ ] 1.3 Allow imports of `default_mods/ui/` in the `default_mods/**` lint override, and confirm `tsconfig.default_mods.json` type-checks `ui/`. Verify that `npm run lint` and `npm run build` pass with a mod importing `ui/`, and that lint still fails on an import of `src/`.
- [ ] 1.4 Add the Vitest project `default-mods-ui` (jsdom, `default_mods/ui/**/*.test.ts`) to `npm run test`. Verify that `npm run test` runs a placeholder test in it.
- [ ] 1.5 Declare `lucide` and `lucide-react` in `package.json` with the same exact version, `1.61.0` (no caret, so `npm update` can't move one without the other). Verify that `npm ci` installs both and that `npm ls lucide lucide-react` shows the same version.

## 2. Parts

- [ ] 2.1 Add `ui/part_styles.ts`, which appends the used parts' CSS once in `@layer teselarium`. Verify with unit tests that the style is added once and wrapped in the layer, and that every color, background, border color, font, radius and shadow value in the parts' CSS is a `var(--tes-*)` reference.
- [ ] 2.2 Add `ui/badges.ts`, `ui/alerts.ts` and `ui/stacking_table.ts` from the mods' current copies, and `ui/data_list.ts` and `ui/empty_state.ts`. Verify with unit tests of each builder's elements, roles, `data-tes-*` hooks and texts.
- [ ] 2.3 Add `ui/actions.ts` (action row, action buttons with an optional icon and variant), `ui/icons.ts` (the action-to-icon map of design.md, `aria-hidden` icons) and `ui/page_header.ts`. Verify with unit tests that the header holds the title as level 1 heading, badges, description, source and actions in order, and that an icon leaves a button's accessible name unchanged.
- [ ] 2.4 Add `ui/card_grid.ts`. Verify with a unit test of its hook and of the action row being the card's last child.

## 3. Viewers

- [ ] 3.1 Rebuild the mosaic viewer's view mode: header card with its four actions, the Mod and Collection card pair, the Details and Permissions cards, link titles, data lists, empty states, `aria-labelledby` sections. Remove its copies of shared builders and CSS. Verify with its mod test cases (`target=mosaic_viewer`), and e2e cases "Mosaic viewer header", "Header on a phone" (360×740), "Wide frame", "Cards on a phone" (360×740), "Mod title in the mosaic viewer" and "Mosaic without aliases" in light and dark.
- [ ] 3.2 Rebuild the mod viewer: the title and version badge inside the header card, its actions in it, details as a data list, the collection run form as its own card. Verify with its mod test cases, and e2e cases "Mod viewer header", "Mod details" and "Mod details on a phone" (360×740).
- [ ] 3.3 Rebuild the collection viewer: header card, tile names as link buttons, the shared stacking table. Verify with its mod test cases, and e2e cases "Collection viewer header", "Tile name in the collection viewer" and the existing "Collection viewer on a phone" (412×915).
- [ ] 3.4 Move the tile viewer's shared pieces (badges, alerts, data list, action icons) to `ui/`, keeping its single card. Verify with its mod test cases and the existing tile viewer e2e cases.

## 4. Explorers

- [ ] 4.1 Rebuild the mod, collection and mosaic explorers' cards on the card grid (title, badges, description, actions last, with icons), and rename `build…Item` to `build…Cell`. Verify with their mod test cases, and e2e cases "Actions line up" (1280×800), "Cards on a phone" (360×740), "Open button of a mosaic card" and "Icons follow the button's color" in light and dark.

## 5. Look and docs

- [ ] 5.1 Check that no default mod keeps a copy of a shared builder or of shared CSS, and that each mod's own styles are layout only. Verify with e2e cases "Own styles are layout only", "Shared parts take their values from the tokens" and "A mod's style wins over a part".
- [ ] 5.2 Update `default_mods/README.md` (the `ui/` folder, the reserved name, the import rule, `lucide` pinned with `lucide-react`), the default mods' component docs under `docs/modules/`, and the theme README (point to the book list sample as the plain-HTML example). Verify that every module and rule the docs name exists.

## 6. Release

- [ ] 6.1 Add `.changeset/add-default-mods-ui.md` with a patch bump and a one-line summary: the default viewers and explorers share one layout, with actions at the top, icons, and titles that look like links.
- [ ] 6.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`, and verify that each passes.
