# Tasks

## 1. Shared parts

- [x] 1.1 Add the field, action bar and visually-hidden parts to `default_mods/ui/` (CSS in the `teselarium` layer from tokens, and their builders), and make the stacking table use the visually-hidden part for its header row. Verify with unit tests in the `default-mods-ui` project, and that the collection, mod and mosaic viewers' stacking-table e2e cases still pass.

## 2. Form

- [x] 2.1 Build the "Form" tab as the four groups "General", "Aliases", "Sites" and "Config", with their explanations as `aria-describedby` descriptions, on the field part, replacing `.edit-field`. Verify with the mosaic viewer's mod test cases and e2e cases "Groups of the form" and "Groups in both color schemes" (light and dark).
- [x] 2.2 Lay out the alias fields in the auto-fit grid, with the "required" badge inside the label. Verify with e2e cases "Aliases on a wide frame" (1280×800) and "Aliases on a phone" (360×740), and that the existing "Alias from a suggestion" case passes.
- [x] 2.3 Rebuild the site rows with one header row and visually hidden "Host of site N" / "Reason of site N" labels, keeping the action buttons' icons on "Remove" and "Add a site" (already there since `add-default-mods-ui`). Verify with e2e cases "Sites on a wide frame" (1280×800) and "Sites on a phone" (360×740).
- [x] 2.4 Remove the tab buttons' `data-tes-variant`, and reduce the mosaic viewer's own `[role="tablist"]` rule to its `margin-top`, so the base stylesheet's segmented control applies. Verify with the e2e case "Selected Form tab" and that the existing "Broken YAML" case still passes.

## 3. Save bar

- [x] 3.1 Move the match count, "Cancel" and "Save" into the action bar at the end of the edit page, keeping Ctrl+S / Cmd+S. Verify with e2e cases "Save without scrolling" (1280×800), "Last field not covered", "Save bar in both color schemes" (light and dark), "Save bar on a phone" and the existing "Form on a phone" (360×740), and that the existing saving cases pass.

## 4. Docs

- [x] 4.1 Update the mosaic viewer's component doc under `docs/modules/mosaics/viewer/` (the groups, the site rows, the save bar) and `default_mods/README.md` if it lists the shared parts. Verify that every part and layout the docs name exists in the code.

## 5. Release

- [x] 5.1 Add `.changeset/rework-mosaic-editor.md` with a patch bump and a one-line summary: the mosaic editor groups its fields, lays out aliases and sites compactly, and keeps Save in view.
- [x] 5.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`, and verify that each passes.
