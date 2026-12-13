# Mod Viewer

The mod viewer is the Viewer component for mods. It ships as the default mod `mod_viewer` in `default_mods/mod_viewer/` (see the [default mods folder](../../../../default_mods/README.md)). It shows a mod's metadata without running it, runs it with or without tiles, and checks it.

It is an ordinary sandboxed mod. It uses only the engine API: `mods.inspect` to read the mod's metadata, `mosaics.open` and `mods.open` to run it, `mods.check` to check it, `catalog.list` to tell whether the user added it, and `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` for a mod the user added. It needs no collection and has no tile type. An instantiation can switch it off or replace it by putting another mod in its folder.

## What it does

- It reads the mod reference in its `target` link parameter. Without one, it says "No mod was given."
- It sends `mods.inspect` for the target and shows, in this order: a header card with the title as the page's level 1 heading, the version as a badge, the description, the source and the actions ("Open default mosaic", "Run without tiles" and "Check mod"); a "Details" card, a data list of the API range, the tile type (or the empty state "No tile type"), the default mosaic (the address of the mod's `default_mosaic`, or "No default mosaic") and the config as indented `key: value` lines (or "No config"); a "Permissions" card, a table of the declared permissions with each one's category, host, reason and a badge saying whether it would be granted ("granted" or "not granted"), or "No permissions"; and a "Run with a collection" card. The API range is the mod's `api` from `inspection.api`, with a badge from `inspection.apiCompatible`: "matches" when it matches the app's mod API version, or "does not match" followed by the app's mod API version, read from `context.api.version`. A mod without `api` shows "The mod declares no API range." When the mod cannot be inspected, it shows the error message as an alert.
- It offers three ways to run the mod:
  - "Open default mosaic", only when the mod declares a `default_mosaic`: a `mosaics.open` with `inspection.defaultMosaic` as `mosaic`, so the mod opens as its default mosaic opens it, with the mosaic's collection, config, aliases and `show` permissions. It is the page's primary action.
  - In the "Run with a collection" card, a collection address field with "Run with this collection" (or Enter): a `mods.open` with the mod's source as `mod` and the typed collection, sent as typed without surrounding spaces. It is an address with its scheme, such as `https://example.org/collection.yaml`, or a relative path such as `./samples/tiles/literature_nobel_laureates_books/collection.yaml`, resolved against the app's address as in a run link's `collection`, never against the viewed mod's file. The field is never marked invalid: a collection that cannot be loaded is reported by the opened mod's sandbox. An empty field runs nothing.
  - "Run without tiles": a `mods.open` with the mod's source as `mod` and no collection.

The mod opens in a new sandbox, and the viewer stays open behind it, so back returns to it as it was left.

- "Check mod", in the header card after the run buttons and only while a mod is shown, sends `mods.check` with the mod's source as `mod`, and with the collection field's value as `collection` whenever the field is not empty, sent as "Run with this collection" sends it; with an empty field, the mod is checked with its default mosaic, as "Open default mosaic" opens it, or with no tiles when it declares none. While the check runs, the button is disabled and a `role="status"` message says "Checking <title>…". The report then replaces it: a "Check report" section whose heading says "Check passed", "Check passed with warnings" or "Check failed" with the status as a badge (`success` for `"pass"`, `warning` for `"warn"`, `destructive` for `"fail"`), a notice when a bundle error kept the mod from being mounted, a "Tests" list when the mod's test cases ran, one list item per case with its status as a badge (`success` for `"pass"`, `destructive` for `"fail"`), its name and, for a failed case, its message, and the findings, one list item each with its level as a badge, its step, its message and its source, or "No findings.". A failed request shows the error as an alert. The viewer stays the visible mod: the check and the mod's tests run in hidden frames (see the [stage module](../../lib/core/stage/README.md#mod-checks)).

The report is drawn by the default mods' shared check report (`default_mods/ui/check_report.ts`), which the [mosaic viewer](../../mosaics/viewer/README.md) also uses.

- For a mod the user added, the catalog lists it with `listedBy: "user"`, and a "Where it comes from" card follows the messages, the shared user entry section (`default_mods/ui/user_entry_section.ts`) the collection and mosaic viewers use:
  - for a mod stored in this browser, its folder and path, when it was imported and last updated, whether it is kept only in this browser, and the buttons "Update from folder…", "Export" and "Remove". They send `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` with `{ kind: "mod", entry }`, `entry` being the mod's source: the app's update dialog takes the mod file or its folder, the export saves `<folder>.zip` with the mod's stored files, and the removal deletes them;
  - for a mod added by its address, when the user added it, and "Remove" only;
  - for any other mod, no card and none of these buttons.
- After a removal, a `role="status"` message says "The mod was removed from your catalog.", and the card's buttons are gone. After an update, the viewer inspects the mod anew and shows it again. When the catalog changes (`catalog.changed`), the card follows it.

## Its look

Its TypeScript source, in `default_mods/mod_viewer/src/`, is built from the default mods' shared interface, `default_mods/ui/` (see the [default mods folder](../../../../default_mods/README.md#the-shared-interface)), as the other viewers are:

- the header card is the page header part; "Details", "Permissions" and "Run with a collection" are card sections, `<section>`s named by the `<h2>` of their `<article>`;
- the details are a data list (`<dl data-tes-variant="data-list">`): each value is beside its term, or below it in a frame narrower than 30rem;
- the permissions are the shared permission table, whose parts carry explicit table roles (`table`, `rowgroup`, `row`, `columnheader`, `cell`). In a frame narrower than 30rem, such as a phone's, each permission is a block: its category with its status badge at the end, then its host, then its reason, without the header row. The header row is hidden visually, not removed, and the roles keep the table's semantics for assistive technology whatever its layout;
- "Where it comes from" is a card section too; its "Update from folder…" and "Export" are outline buttons and "Remove" a destructive one, in an action row that wraps on a phone, each at least 32px tall, as in the collection viewer;
- the version, the API range's match, the permission statuses, the check status, the test cases' statuses and the findings' levels are badges: `<span>`s with `data-tes-variant` (`secondary`, `success`, `warning`, `destructive`, `outline`);
- "Open default mosaic" is the primary button (`data-tes-variant="primary"`), the page's one primary action, and "Open default mosaic" and "Check mod" have an icon before their text, hidden from assistive technology; "Run with this collection" is a submit button with `data-tes-variant="outline"`;
- errors and notices are `role="alert"` and `role="status"` elements.

The mod's own CSS sets layout only. The frame has no `allow-forms`, so its form is never submitted: "Run with this collection" handles its click and calls `preventDefault()`, and Enter in the address field still clicks the form's submit button.

## Config

`default_mods/mod_viewer/mod_conf.yaml`:

```yaml
mod:
  title: "Mod Viewer"
  version: "0.1.0"
  api: "^0.4.0"
  description: "Shows a mod's metadata and runs it with or without tiles."
  entrypoint: "./main.js"
  test_path: "./test.js"
  permissions:
    open:
      - host: "*"
        reason: "Runs the mod you are viewing"
```

`open` for `"*"` lets the viewer inspect and run mods from any site. It is granted because the viewer is served from the app's origin.

## Tests

Its tests ship with it: `default_mods/mod_viewer/test/`, built into `test.js` and declared with `test_path`, so checking `mod_viewer` in the mod viewer runs them (see [Tests](../../../../default_mods/README.md#tests) in the default mods folder). They mount the viewer with the fixture mods of `default_mods/mod_viewer/fixtures/` and check what it draws, the requests it sends and its look, its "Where it comes from" for a stored, a remote and an instance mod among them (with a scripted catalog). `e2e/default_mods.spec.ts` tests what a case cannot see: the sandbox, the stage and the links it opens, a removal through the app's dialog, and the buttons on a phone.

## Links

For an app at `https://example.org/`:

| Link | Shows |
|---|---|
| `https://example.org/#/run?mod=mod_viewer&target=./samples/mods/book_list` | the sample book list mod |
| `https://example.org/#/run?mod=mod_viewer&target=https%3A%2F%2Fexample.org%2Fsamples%2Fmods%2Fbook_list%2Fmod_conf.yaml` | the same mod, by its source (what the explorer opens) |
| `https://example.org/#/run?mod=mod_viewer` | "No mod was given." |

"Run with sample tiles" on the sample mod opens `#/run?mod=https%3A%2F%2Fexample.org%2Fsamples%2Fmods%2Fbook_list%2Fmod_conf.yaml&collection=https%3A%2F%2Fexample.org%2Fsamples%2Fmods%2Fbook_list%2Fbook_collection.yaml`.
