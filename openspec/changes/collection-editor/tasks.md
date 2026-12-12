# Tasks

## 1. Shared editing pieces

- [ ] 1.1 Move the comment-keeping YAML edits of mosaic drafts to `src/lib/files/`, used by mosaic drafts, and verify the mosaic draft tests pass unchanged
- [ ] 1.2 Make the save and version plans of `src/lib/user_catalog/` take the entry's kind, with `collection.yaml` as a new collection's fallback name, and verify with unit tests "Saving a stored collection" and "Saving a new collection"
- [ ] 1.3 Move the edit tabs, YAML tab, save bar and kept-draft offer of the mosaic viewer to `default_mods/ui/`, and verify the mosaic viewer's cases and its e2e tests pass unchanged
- [ ] 1.4 Document the moved pieces in the files and user catalog READMEs and the shared parts table of `default_mods/README.md`, and verify each names its module

## 2. Collection drafts in the engine

- [ ] 2.1 Add collection draft validation and its fields in `src/lib/tile/`, requesting no tile, and verify with unit tests "Relative tile in a new collection", "Entry with both path and url", "YAML that does not parse" and "Fields after a YAML edit"
- [ ] 2.2 Add collection draft edits (title, description, the tile list by address, keeping entries and comments as written), and the tile reference rule, and verify with unit tests "Tile moved up", "Title changed" and the three scenarios of "Tile references written by the editor"
- [ ] 2.3 Add copies with absolute tile references, and verify with a unit test "Copy of an instance collection"
- [ ] 2.4 Add `content` to `collections.inspect`'s answer, and verify with a unit test "Text of the collection file"
- [ ] 2.5 Add `collections.validate` and `collections.edit`, and the kind `collection` of `userCatalog.save` and `userCatalog.history`, in `src/lib/core/engine/`, and verify with unit tests each scenario of the `mod-engine-api` delta
- [ ] 2.6 Accept a collection address as the scripted answer to `userCatalog.save`, and verify with unit tests "Save answered" and "Wrong save answer"
- [ ] 2.7 Type `content` in `CollectionInspection`, the new methods and params in `default_mods/mod_api.d.ts`, set `MOD_API_VERSION` to the next free patch (`0.4.4` in the roadmap's order), add its surface guard entry and version note, and verify `npm run build` passes the type test and the guard
- [ ] 2.8 Add "collection draft" to the glossary of `docs/teselarium_spec.md`, next to the mosaic draft if it has one, and verify it matches `collection-editing`'s use
- [ ] 2.9 Document collection drafts in `docs/modules/lib/tile/README.md` and the new methods in the engine README and `docs/mod_plugin_spec.md`, and verify the documented answers match `mod_api.d.ts`

## 3. App dialogs

- [ ] 3.1 Show the "Save collection" confirmation (title, description, added and removed tiles by label, order changed, errors with "Close" only), and verify with unit tests "Two tiles added" and "Draft with errors"
- [ ] 3.2 Show the history dialog for collections, and verify with a unit test "Restore the imported collection"
- [ ] 3.3 Add e2e tests of both dialogs on a 360×740 viewport and of the added and removed badges' contrast in light and dark, and verify they pass

## 4. Collection viewer edit mode

- [ ] 4.1 Add "Edit", "Edit a copy", the `mode` parameter and "History…" to `default_mods/collection_viewer/`, with cases for a stored, a remote and an instance collection, and verify the cases pass
- [ ] 4.2 Add the Form tab (title, description, tile rows with "Move up", "Move down" and "Remove") and the YAML tab, using the shared editing pieces, and verify with cases "Tile removed in the form", "Move with the keyboard" and "Broken YAML"
- [ ] 4.3 Add "Add tiles…" with the tile finder in picker mode (checkboxes, listed tiles checked and disabled, "Add" and "Cancel"), and verify with a case "Two tiles added"
- [ ] 4.4 Keep the draft and save it from the viewer, and verify with cases "Back and forth" and "Save a copy"
- [ ] 4.5 Add e2e tests of edit mode on a 360×740 viewport ("Tile rows on a phone", "Save bar on a phone") and of a save that adds a tile end to end, and verify they pass
- [ ] 4.6 Update `docs/modules/tiles/explorer/README.md` (collection viewer), and verify it describes edit mode

## 5. Tile explorer selection

- [ ] 5.1 Add the cards' checkboxes and the action bar to the tile explorer, keeping the selection across searches, and verify with a case "Selection across searches"
- [ ] 5.2 Add "New collection…" and "Add to collection…", building drafts with `collections.edit` and saving with `userCatalog.save`, and verify with cases "Collection from three tiles", "Two tiles added to a collection" and "No stored collection"
- [ ] 5.3 Add e2e tests of the selection on a 360×740 viewport and of the selected card's outline contrast in light and dark, and verify they pass
- [ ] 5.4 Update the tile explorer's doc, and verify it describes selection and both actions

## 6. Release and verification

- [ ] 6.1 Add `.changeset/collection-editor.md` with a patch bump (the mod API takes a patch bump) and a one-line summary: "Make collections from your tiles, and edit the tiles of your own collections"
- [ ] 6.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify each passes
