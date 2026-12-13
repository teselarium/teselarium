# Default mods

This folder holds the source of the default mods: the mods the app ships, the mod explorer, the mod viewer, the collection explorer, the collection viewer, the tile viewer, the mosaic explorer and the mosaic viewer. Each one is an ordinary sandboxed mod that uses only the engine API (see the [mod guide](../docs/mod_plugin_spec.md)). What each mod does is described in its component doc: [mod explorer](../docs/modules/mods/explorer/README.md), [mod viewer](../docs/modules/mods/viewer/README.md), [collection explorer and collection viewer](../docs/modules/tiles/explorer/README.md), [tile viewer](../docs/modules/tiles/viewer/README.md), [mosaic explorer](../docs/modules/mosaics/explorer/README.md) and [mosaic viewer](../docs/modules/mosaics/viewer/README.md).

## The folder convention

Each subfolder is one mod, named after the mod: `default_mods/mod_viewer/` holds the mod `mod_viewer`. The app serves it at `./default_mods/mod_viewer/`, both in the dev server (`npm run dev`) and in the built site, which has it in `dist/default_mods/mod_viewer/`. The files at the root of this folder, like this README, are not mods and are not served, and neither is the subfolder `ui/`, the [shared interface](#the-shared-interface): the name `ui` is reserved, so no default mod can be called that.

The build turns each mod folder into the files it serves (`build/default_mod_build.ts`, run by the Vite plugin in `build/default_mods_plugin.ts`):

| In the mod folder                             | Served as                                      |
| --------------------------------------------- | ---------------------------------------------- |
| `src/main.ts` and the modules it imports      | `main.js`, one self-contained ES module        |
| `test/test.ts` and the modules it imports     | `test.js`, one self-contained ES module        |
| `src/`, `test/`, `README.md`, `tsconfig.json` | not served                                     |
| any other file, such as `mod_conf.yaml`       | the same file, byte for byte, at the same path |

A mod's code may import its own files, the files of `default_mods/ui/` and npm packages, never another file outside its folder, such as another mod's: the build fails when it does, with an error that names the mod folder and the imported file. Why each entry point is one self-contained file, and how to bundle a mod of your own, is in [Bundling a mod](../docs/mod_plugin_spec.md#bundling-a-mod). The dev server builds a mod's files when they are requested, and builds them again after a file of the mod's folder changes, so reopening the mod runs the changed code without a restart. A change to a file of `ui/` builds every default mod again, since any of them may import it.

When a mod folder has `src/main.ts` and also a hand-written `main.js`, or `test/test.ts` and also a `test.js`, the build fails with an error that names both files: keep one of them.

## The shared interface

`ui/` holds the interface parts the default mods share, so each piece has one source instead of a copy in each mod. It is not a mod: the build does not serve it, and each default mod bundles the parts it imports, so a mod's `main.js` stays self-contained and the mod can still be replaced alone. The parts are internal to the default mods: they are not offered to other mods, and their names are no API.

Each part is a module with a function that builds it from semantic HTML, the hooks of the base stylesheet's vocabulary (see "Write HTML, get the app's look" in the [theme module](../docs/modules/lib/core/theme/README.md#write-html-get-the-apps-look)), and the part's CSS, if it needs any:

| Module                                              | Part                                                                                                                                                                                                                                          |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `part_styles.ts`                                    | adds the CSS of the parts a mod builds to its frame, once each, in one `<style>`                                                                                                                                                              |
| `page_header.ts`                                    | a viewer's header card, `<article data-tes-part="page-header">`: the title as the level 1 heading, its badges, the description, the source and the actions; and the page with only a title and a message                                      |
| `actions.ts`                                        | the action row, `[data-tes-part="actions"]`, action buttons with their icon and variant, and link buttons for titles that open another view                                                                                                   |
| `icons.ts`                                          | the action icons: Open, View, Edit, Check, Download, Import, Add and Remove, by a button's first word, hidden from assistive technology                                                                                                       |
| `card_grid.ts`                                      | an explorer's grid of cards, `[data-tes-part="card-grid"]`, each card's action row at its bottom                                                                                                                                              |
| `card_section.ts`                                   | a titled card of a page: a `<section>` named by the `<h2>` of its `<article>`                                                                                                                                                                 |
| `data_list.ts`                                      | a data list, `<dl data-tes-variant="data-list">`                                                                                                                                                                                              |
| `empty_state.ts`                                    | an empty state, `[data-tes-part="empty"]`, such as "No aliases" in place of "(none)"                                                                                                                                                          |
| `field.ts`                                          | a field, `<label data-tes-part="field">`: its name above its control, the name holding badges or a visually hidden label                                                                                                                      |
| `visually_hidden.ts`                                | text for assistive technology only, `[data-tes-part="visually-hidden"]`, whose declarations the stacking table's hidden header row shares                                                                                                     |
| `action_bar.ts`                                     | an action bar, `[data-tes-part="action-bar"]`: a page's actions and their status, sticky at the bottom of the frame, as the page's last element                                                                                               |
| `badges.ts`, `alerts.ts`                            | badges, alerts, notices, the message region and the failure alert                                                                                                                                                                             |
| `stacking_table.ts`, `permission_table.ts`          | a table that stacks its rows below 30rem, with explicit roles, and the permission table built on it                                                                                                                                           |
| `api_range.ts`, `config_text.ts`, `check_report.ts` | a mod's API range with its badge, a config as indented lines, and the report of `mods.check` and `mosaics.check`                                                                                                                              |
| `catalog_toolbar.ts`                                | an explorer's user catalog toolbar, `[data-tes-part="catalog-toolbar"]`: "Import…" and "Add by URL…", outline buttons that send `userCatalog.import` and `userCatalog.add`, a refusal in the status region                                    |
| `catalog_marks.ts`                                  | a catalog entry's place badge, "Browser" (secondary) or "Remote" (outline), and the mark of who listed it, `<small data-tes-part="listed-by">`, such as "Added by you", on a line of its own                                                  |
| `user_entry_section.ts`                             | a viewer's "Where it comes from" of a user entry of any kind: its provenance, and the buttons its kind offers ("Update from file…", or "Update from folder…" for a mod, "Export", "History…", "Export folder", "Remove"), with their requests |

A part is added only when a default mod uses it. The parts' CSS sits in the cascade layer `teselarium`, after the base stylesheet, so a mod's own unlayered rule still wins over it, and it takes every color, background, border color, font, radius and shadow from the theme's tokens, so a border's color is written as its own longhand, apart from its width and style. A mod's own CSS sets layout only.

The parts' icons come from `lucide`, which the app's interface draws with `lucide-react`. Both are declared in `package.json` with the same exact version, without a caret, so `npm update` cannot move one without the other: update them together.

`ui/` imports only npm packages and `mod_api.d.ts`, never a mod. Its unit tests, `ui/*.test.ts`, run in the Vitest project `default-mods-ui` (jsdom), part of `npm run test`.

## Plain mods

A folder without `src/main.ts` and without `test/test.ts` is copied as it is, apart from the files that are not served. So a plain JavaScript mod, a `mod_conf.yaml` with a hand-written `main.js`, needs no build setup of its own.

## Types, type check and lint

The mods' TypeScript is typed with [`mod_api.d.ts`](mod_api.d.ts), at the root of this folder: the engine object (`request`, typed for `mods.inspect`, `mods.open`, `mods.check` and `collections.inspect`, and `on`), the mount context, the inspection, the collection inspection, the check report, and the test registration `t` with the case context. A mod imports it with `import type`, for example `import type { ModEngine } from "../../mod_api.d.ts";`, so nothing of it reaches the bundle. The file imports nothing, not even the engine's types, so a mod stays standalone. A type test, [`src/lib/core/engine/mod_api_types.test.ts`](../src/lib/core/engine/mod_api_types.test.ts), checks that the engine's mount context, inspection, collection index and check report still fit these declarations, and that `mods.open`'s declared params are the run link's fields and `replace`, so a change on either side fails `tsc -b`.

[`tsconfig.default_mods.json`](../tsconfig.default_mods.json), at the repository's root and referenced by `tsconfig.json`, type-checks this folder with `tsc -b` (and so with `npm run build`): the DOM and ES2023 libraries, no `types`, and the app's strictness. A mod folder may have its own `tsconfig.json`, for an editor; it is optional and not served.

The project's conventions ([docs/code_conventions.md](../docs/code_conventions.md)) and the lint rules that enforce them apply to the mods as to the app. In [`.oxlintrc.json`](../.oxlintrc.json), an override for `default_mods/**` also forbids imports into the repository's `src/`, `e2e/` and `build/`, so `npm run lint` fails before the build does, and allows imports of `default_mods/ui/`. Another override forbids `ui/` to import anything outside it but npm packages and `mod_api.d.ts`.

## Tests

Each default mod declares `test_path: "./test.js"` and ships its test cases, built from `test/test.ts`. They are ordinary mod tests (see [Mod tests](../docs/mod_plugin_spec.md#mod-tests)): `mods.check` runs them in hidden frames, each case mounting the mod with its own config or `target` parameter and answering `mods.open` and `mosaics.open` with `null`, so a case opens nothing. The explorers' cases also answer `catalog.list` with a catalog of their fixtures before mounting, since the explorers list the catalog: their cases never depend on what the catalog holds, nor on the instance catalog the instantiation sets in `src/main/instance_catalog.ts`. They check what the mod draws, the requests it sends and its look: [mod explorer](mod_explorer/test/test.ts), [mod viewer](mod_viewer/test/test.ts), [collection explorer](collection_explorer/test/test.ts), [collection viewer](collection_viewer/test/test.ts), [tile viewer](tile_viewer/test/test.ts), [mosaic explorer](mosaic_explorer/test/test.ts), [mosaic viewer](mosaic_viewer/test/test.ts). The tile viewer's cases mount it with the tiles of its default mosaic (`tile_viewer/mosaic.yaml`), whose collection is its fixture collection, because `tiles.renderBody` renders only the check's tiles and the check takes them from the default mosaic. What a case cannot see, such as the sandbox, the stage, the viewer's "Check mod" and the mosaic viewer's "Check mosaic", is tested by `e2e/default_mods.spec.ts`.

To run a default mod's tests, check it in the mod viewer: open `#/run?mod=mod_viewer&target=mod_viewer` (or `target=mod_explorer`, `target=collection_explorer`, `target=collection_viewer`, `target=tile_viewer`, `target=mosaic_explorer`, `target=mosaic_viewer`), in `npm run dev` or in a built site, and press "Check mod". The report lists each case. `npm run test:e2e` does the same in "Default mods ship their tests", and fails when a case fails.

### Fixtures

The mods, collections and mosaics a case inspects are fixtures in the default mod's `fixtures/` folder, for example `mod_viewer/fixtures/other_api/`, small `mod_conf.yaml` files with no code, which only `mods.inspect` reads (`mod_viewer/fixtures/listed_mod/` declares a `default_mosaic`, which is never opened), or `collection_viewer/fixtures/shown_collection.yaml`, a collection file which only `collections.inspect` reads, with its tiles beside it, or `mosaic_viewer/fixtures/shown_mosaic.yaml`, a mosaic file which only `mosaics.inspect` reads, whose mod and collection are fixtures next to it. They are served with the mod, at `./default_mods/mod_viewer/fixtures/other_api/mod_conf.yaml`, so they are public files of every site that ships the mod. The instance catalog (`src/main/instance_catalog.ts`) lists only the mods, collections and mosaics the explorers are meant to show, so the vanilla mod explorer, the vanilla collection explorer and the vanilla mosaic explorer never list a fixture.

A case names a fixture by its address in the default mods folder, such as `./default_mods/mod_viewer/fixtures/other_api`, because a case has no mod source to resolve a path against. So the cases pass wherever the app is served and whatever samples it ships, but only while the default mods folder is the vanilla `./default_mods/` (the default mod settings in `src/main/default_mods.ts`). An instantiation that moves the folder sees the cases that inspect a fixture fail, each with the error of the missing fixture.

## Replacing a default mod

- **In the repository:** replace the contents of the mod's folder, for example `default_mods/mod_viewer/`, with your mod. A plain JavaScript mod works as it is. If you keep a hand-written `main.js`, remove `src/main.ts`, and remove `test/test.ts` if you keep a `test.js`.
- **In a built site:** replace the files of the mod's folder in the deployed site, for example `default_mods/mod_viewer/`. The built site serves them as static files.

The app opens a default mod by its name, `mod_viewer`, at `./default_mods/mod_viewer/mod_conf.yaml`, so the replacement keeps the folder's name. The default mods folder and the switched-off mods are the default mod settings in `src/main/default_mods.ts` (see [Default mods](../docs/modules/README.md)).
