# Proposal

## Why

The mosaic viewer's edit mode is the most complex screen of the default mods, and the least polished:

- The Aliases and Sites groups are drawn with the browser's grey fieldset grooves.
- The Form and YAML tabs look like two loose buttons.
- Every alias is a full-width field for a short value.
- Each site row repeats "Host of site N" and "Reason of site N" above its fields.
- "Save" and "Cancel" are at the bottom of a long page, below the config and the match count, so the user scrolls away from the fields to save.

`unify-app-and-mod-look` adds field groups and tabs to the base stylesheet, and `add-default-mods-ui` gives the default mods shared parts. This change rebuilds the edit mode with them. What the editor does stays the same: the same fields, draft, validation, hints and saving.

## What Changes

- **Field groups**: the form is four groups, each a fieldset with a legend: "General" (title, description, mod, collection), "Aliases", "Sites" and "Config". A group's explanation is linked to it as its description.
- **Tabs**: "Form" and "YAML" are a segmented control (the base stylesheet's tabs). They no longer set button variants.
- **Aliases in a grid**: the alias fields of the mod's tile type are laid out in columns as wide as a short value allows, one column on a phone. "Required" is shown as a badge next to the field's name, instead of "(required)" in the label.
- **Sites as rows under one header**: "Host" and "Reason" are column headings shown once. Each row's fields keep their accessible names ("Host of site N", "Reason of site N"), and "Remove" and "Add a site" have icons.
- **A save bar that stays in view**: the match count, "Cancel" and "Save" sit in a bar at the bottom of the frame while editing, so saving never needs scrolling. The page leaves room below its last field so the bar never covers it.
- **Config side by side**: the mosaic's config and the mod's defaults stay read-only, in two columns, stacked on a phone.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `default-mods`: the edit mode on a phone gets the save bar; new requirements for the form's field groups, the alias grid, the site rows, and the save bar. The edit form's fields, the YAML tab, the hints and saving are unchanged.

## Impact

- **Code**: `default_mods/mosaic_viewer/src/` (`edit_page.ts`, `edit_form.ts` and the viewer's layout CSS), its test cases, and `default_mods/ui/` for any part the editor needs that no other mod uses yet: the field row and the save bar. Following `add-default-mods-ui`, a part goes to `ui/` when a mod uses it.
- **Docs**: the mosaic viewer's component doc under `docs/modules/mosaics/viewer/`.
- **Phones and color schemes**: the edit mode keeps one column at 360×740, with the tabs on one row, labels above fields, the alias grid in one column, the site rows stacking host above reason, and the save bar at the bottom without covering a field or scrolling sideways. Colors come from tokens, so both color schemes follow. The look cases check field groups, tabs and the save bar in light and in dark.
- **Mod API**: no change.
- **Depends on**: `unify-app-and-mod-look` (field groups, tabs, link and icons) and `add-default-mods-ui` (`default_mods/ui/`, action icons).
- **Out of scope**: what the editor can edit (config stays YAML-only), the save confirmation and history dialogs, which the app draws (`mosaic-editing`), and the view mode (`add-default-mods-ui`).
