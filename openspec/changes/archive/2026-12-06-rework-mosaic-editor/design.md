# Design

## Context

The edit mode is built by `default_mods/mosaic_viewer/src/edit_page.ts` (tabs, panels, the YAML textarea, problems, notices, the Save/Cancel form, Ctrl+S) and `edit_form.ts` (the form's fields, alias rows, site rows, config columns). Its layout CSS lives in the viewer's style string, with layout classes `.edit-field`, `.edit-row` and `.edit-columns`. Since `add-default-mods-ui`, the default mods share parts in `default_mods/ui/`, added when a mod first uses them. The edit mode already uses some of them: action buttons with icons (`ui/actions.ts`, so "Remove" and "Add" already show `Trash2` and `Plus`), alerts and statuses, badges, and the config text (`ui/config_text.ts`). Since `unify-app-and-mod-look`, the base stylesheet draws `<fieldset>`/`<legend>` and `role="tablist"`/`role="tab"`.

The editor's behavior (draft, `mosaics.edit`, validation, hints, saving, the kept draft) is specified in `default-mods` and `mosaic-editing`, and doesn't change.

## Goals / Non-Goals

**Goals:**

- The layout the specs describe, built from base styles and shared parts.
- Saving reachable without scrolling, on every viewport.

**Non-Goals:**

- New editing capabilities, such as editing config in the form.
- The app's save confirmation and history dialogs.

## Decisions

### New shared parts, because the editor is their first user

| Part | Hook | Why shared |
|---|---|---|
| Field (label, then control, then description) | `[data-tes-part="field"]` | shadcn's name. Any default mod with a form will need it, and it replaces `.edit-field` |
| Action bar | `[data-tes-part="action-bar"]` | a row of actions that stays at the bottom of the frame. "Action bar" is the name Carbon and Spectrum use, and shadcn has none |
| Visually hidden | `[data-tes-part="visually-hidden"]` | text kept for assistive technology only. The stacking table already hides its header row the same way, so the two share one rule |

They go to `default_mods/ui/`, in the `teselarium` layer, with unit tests, as `add-default-mods-ui` set up. The alias grid and the site rows are layouts only the editor uses, so they stay in the mosaic viewer's own layout CSS.

### The save bar is sticky, at the end of the page

The bar is the edit page's last element, with `position: sticky; bottom: 0`, a `--tes-background` fill and a `--tes-border` top border. Because a sticky element keeps its place in the flow, the page already ends with the bar's height below the last group. Scrolled to the end, the bar sits under the content and never covers it, with no padding to compute.

*Alternative:* `position: fixed` plus a bottom padding equal to the bar's height. Rejected: the padding must track the bar's height, which changes when the bar wraps on a phone.

On a phone with the on-screen keyboard open, the bar may sit behind the keyboard. It's still reachable by scrolling to the end, and Ctrl+S / Cmd+S still save on devices with a keyboard.

### Site rows: a grid with one visible header and hidden labels

The "Sites" group shows a header row with "Host" and "Reason" (`aria-hidden="true"`, since each field has its own label), then one grid row per `show` line. Each field keeps a `<label>` whose text, "Host of site N" or "Reason of site N", is visually hidden, so screen readers, the tests and the `Remove site N` button names are unchanged. Below 30rem the header row is hidden, and each row stacks host above reason, with "Remove" after them.

*Alternative:* a `<table>` with inputs in cells. Rejected: a table of form controls needs the same hidden labels anyway, and would need the stacking-table machinery for little gain.

### Groups and descriptions

`edit_form.ts` builds four `<fieldset>` elements: "General", "Aliases", "Sites", "Config". Each explanation paragraph gets an id and is referenced by its fieldset's `aria-describedby`. "Config is edited in the YAML tab" becomes the "Config" group's description.

### Aliases

Each alias field is a field part. The required badge is a `<span data-tes-variant="outline">required</span>` inside the `<label>`, after the name, so the field's accessible name still contains "required", as today's "(required)" text did. The grid is `repeat(auto-fit, minmax(min(100%, 14rem), 1fr))`, the editor's current `.edit-columns` rule, reused.

### Tabs

The tab buttons lose their `data-tes-variant` (`secondary`/`ghost`). The base stylesheet draws `role="tablist"` and the selected tab. Under `unify-app-and-mod-look`'s new `secondary` meaning, those variants would otherwise fight the tab styles.

The mosaic viewer's own `[role="tablist"]` rule (`display: flex; flex-wrap: wrap; gap; margin-top`) goes too, except for its `margin-top`. It's unlayered, so it beats the base stylesheet, and its `gap` would split the segmented control into separate pills.

## Risks / Trade-offs

- **[The sticky bar takes vertical space on small phones]** About 3.5rem of a 740px viewport. → The bar is one row when its contents fit, and saving without scrolling is worth the space.
- **[Hidden labels can drift from the visible headers]** → One builder makes both from the same two strings.
- **[Test cases that read "(required)" or visible "Host of site" labels]** → The mod's cases and the e2e tests change in the same task as the layout, and keep using accessible names, which don't change.

## Migration Plan

No data change: the editor's drafts and saved mosaics are unchanged. Rollback is reverting the change.
