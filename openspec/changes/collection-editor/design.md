# Design

## Context

Mosaic editing already exists as a set of pieces: drafts as the file's text (`src/lib/core/engine/mosaic_draft.ts`), comment-keeping YAML edits, `mosaics.validate` and `mosaics.edit`, the save confirmation and history dialogs (`src/main/user_catalog/`), save and version plans (`src/lib/user_catalog/mosaic_saves.ts`, `versions.ts`), and the mosaic viewer's edit mode with its form, YAML tab, kept draft and save bar. After `unified-import`, collections and tiles are user catalog entries with versions. After `tile-explorer`, the shared tile finder (`default_mods/ui/tile_finder.ts`) searches and filters every tile of the catalog, and the tile explorer draws the visible tiles as a table (`default_mods/tile_explorer/src/tile_table.ts`, on the shared stacking table) whose Actions column holds icon buttons (`data-tes-size="icon"`, built by `ui/actions.ts`). A tile editor is planned for a later change: the pieces this change shares are shaped so that it reuses them.

## Goals / Non-Goals

**Goals:**

- Collections are edited the way mosaics are, so users learn one way of editing.
- The tile finder and the tile table are the one way to list and pick tiles, in the explorer and in the editor.
- Each piece shared by the mosaic and collection editors exists once.

**Non-Goals:**

- Editing tiles themselves (their metadata or body): a later change. The Actions column's room for an "Edit" icon button stays empty.
- Drag and drop to reorder: "Move up" and "Move down" work with a keyboard and on touch. Drag and drop can come later as an extra.
- Copying remote tiles into the browser when they are added to a collection.
- Default collections of mods, or collections built from a combination.

## Decisions

### Generalize the draft pieces instead of copying them

The YAML document edits that keep comments, the debounced validation, the kept draft, the source tab, the save bar and the history are not mosaic-specific. Each moves to a place both editors use: the plans of saves and versions in `src/lib/user_catalog/` take the entry's kind, and the editor's interface parts (tabs, source tab, save bar, kept-draft offer) move to `default_mods/ui/`. The mosaic and collection editors keep only their own fields: aliases and `show` lines for mosaics, the tile list for collections.

The source tab is named by its role, not by YAML: a monospace textarea with the draft's errors by line, whose label each editor gives. Mosaics and collections label it "YAML"; a tile editor will label it "Markdown", since a tile is a Markdown file with YAML front matter.

### The YAML core edits a document, not a file

The general helpers of `src/lib/mosaic/mosaic_document.ts` (read a document that keeps comments, order and quoting; set a quoted text at a path, adding a missing key at its place in a key order; remove a path; write the document back) move to `src/lib/files/yaml_document.ts`. They take and give a `Document` of the `yaml` package, and know no kind of file. Each kind decides which text its document is: mosaics and collections read the whole file (`applyMosaicEdits` keeps its signature and behavior; `applyCollectionEdits` is written the same way, in `src/lib/tile/`), and a tile editor will read only the front matter, split from the body with the Markdown parser's delimiter, and put the body back byte for byte. A parse error's line is the line inside the document; a kind whose document starts later in its file adds that offset.

*Alternative:* move `applyEdits(content, edits)` at the file level. Rejected: a tile's text is not one YAML document, so a tile editor would need a second core.

*Alternative:* copy the mosaic editor into the collection viewer. Rejected: two copies of the same meaning drift apart, against the project's rule of one component per meaning.

### Drafts start with `<kind>.draft`, named after the user's choice

Starting a draft is its own step, named as the interface names it: "Edit", "Edit a copy" or a new entry. `collections.draft` and `mosaics.draft` take a `mode`, `edit`, `copy` or `new`, the words the viewers' `mode` link parameter already uses, and the entry for the first two. The engine reads the file with the grant `<kind>.inspect` needs, and answers `{ content, entry, copiedFrom }`: the draft's first text, and the addresses `userCatalog.save` takes, so the answer feeds the next requests as it is. `copy` makes the references absolute (tile paths for a collection, `mod` and `collection` for a mosaic), and `new` answers the kind's first text, so no mod writes a copy or a first text itself. `edit` for an entry not stored in this browser is refused, so the rule has one place; a viewer still reads the entry's place to choose between "Edit" and "Edit a copy".

`<kind>.edit` keeps only the form's edits, and its `collection` (or `mosaic`) param keeps one meaning: the address the draft is saved at. A new entry's fields, such as a combination's mod or the tile explorer's selected tiles, are set with `<kind>.edit` after `new`, the one way to set a draft's fields.

*Alternative:* a copy as an edit (`edits.tileReferences: "absolute"`), as the mosaic viewer made copies with `mosaics.edit`. Rejected: it gives `collection` a second meaning, the address the text was read at, and hides the user's choice in an edit key.

*Alternative:* a `collections.copy` method. Rejected: it names only one of the three ways a draft starts, and mosaics would keep making copies another way.

*Alternative:* `copiedFrom` on `collections.edit`. Rejected: a param that switches the request to another mode, and a word that only records provenance in `userCatalog.save` would rewrite the text here.

### `collections.validate` requests no tile

A collection draft is validated from its index alone, as `collections.inspect` reads it, so validating a 500-tile collection after every pause in typing costs nothing on the network. A tile that no longer exists shows as a missing tile when the collection is viewed or opened, as today.

### Tile references

The editor writes a relative `path` only when the tile is stored at the same root, in the collection's folder or below, so the collection still opens when its folder is exported and unzipped. Every other tile is a `url` with its absolute address. That includes a stored tile of another root, a `teselarium-browser:` address that only works in this browser. That is what the user chose: collections reference tiles wherever they live, and nothing is copied. `collections.edit` takes the full list of addresses in their new order. The engine maps each address back to its existing entry when the draft lists it, so kept entries and their comments stay as written, and writes new entries for the rest.

### New collections from the tile explorer

The explorer's selection is the tile table's selection column. A selected row is marked by its checked checkbox and a row background from the theme's tokens; below 30rem, the checkbox is the first line of its stacked row. The tile explorer starts the draft with `collections.draft` in mode `new`, sets its title and tiles with `collections.edit`, then sends `userCatalog.save`. The save confirmation is the app's, so the user always confirms in the same dialog. Opening the new collection in the collection viewer uses `mods.open`, as "View" does.

*Alternative:* open the collection viewer in a `new` mode with the selected tiles as a link parameter. Rejected: a link parameter is a string, and a list of hundreds of addresses would make a run link nobody can share.

### One tile table

The tile explorer's table moves to `default_mods/ui/tile_table.ts`. It draws the rows of the tiles it is given (Tile, Collections, Place), a tile that cannot be read as an alert row, and two optional parts its user chooses: a selection column, with a checkbox per tile, a header checkbox for the shown tiles, and checked or disabled tiles given by the user; and an Actions column, with the icon buttons the user builds for each tile. The table knows no action: the explorer passes "View", the editor passes "Move up", "Move down" and "Remove", and a tile editor will add "Edit" to both. The editor's table drops the Collections column, since every tile in it is in the collection being edited.

*Alternative:* the editor's own list of rows. Rejected: a list of tiles with a label, a place and actions is the same meaning as the explorer's rows, and a second drawing would drift from it.

### Icon buttons in the editor

The rows' "Move up", "Move down" and "Remove" are outline icon buttons, as "View" is in the explorer, named after their tile (`Move <label> up`). `ui/icons.ts` picks an icon by a button's first word, and "Move up" and "Move down" share theirs, so the icon button builder takes the icon by name, and `icons.ts` gains arrow up and arrow down. Focus stays on the moved tile's button, which is the same element moved with its row.

### The picker in the editor

"Add tiles…" shows the tile finder and the tile table, with its selection column and no Actions column, in the collection viewer's frame. The viewer reads the tiles with `tiles.inspect` and the collection indexes as the explorer does, so it declares the same `open` for `"*"` it already has. The tiles the draft lists are checked and disabled, so the same tile is never added twice.

## Risks / Trade-offs

- [A collection that lists `teselarium-browser:` URLs of other roots only opens in this browser] → It is shown with the "Browser" badge, and exporting it keeps the URLs as written (see `unified-import`). A later change can offer to bring such tiles into the collection's folder on export.
- [Moving the mosaic editor's pieces to shared places can break the mosaic viewer] → The mosaic viewer's cases and e2e tests run unchanged after each move, before the collection editor uses the piece.
- [Reordering a long list with buttons is slow] → The buttons keep focus on the moved tile, so repeated presses move it on. Drag and drop can come later.

## Migration Plan

No data migration: collections already keep versions since `unified-import`, and their history dialog only starts showing them.
