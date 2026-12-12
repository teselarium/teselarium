# Design

## Context

Mosaic editing already exists as a set of pieces: drafts as the file's text (`src/lib/core/engine/mosaic_draft.ts`), comment-keeping YAML edits, `mosaics.validate` and `mosaics.edit`, the save confirmation and history dialogs (`src/main/user_catalog/`), save and version plans (`src/lib/user_catalog/mosaic_saves.ts`, `versions.ts`), and the mosaic viewer's edit mode with its form, YAML tab, kept draft and save bar. After `unified-import`, collections and tiles are user catalog entries with versions. After `tile-explorer`, the shared tile finder (`default_mods/ui/tile_finder.ts`) lists, searches and filters every tile of the catalog.

## Goals / Non-Goals

**Goals:**

- Collections are edited the way mosaics are, so users learn one way of editing.
- The tile finder is the one way to pick tiles, in the explorer and in the editor.
- Each piece shared by the mosaic and collection editors exists once.

**Non-Goals:**

- Editing tiles themselves (their metadata or body).
- Drag and drop to reorder: "Move up" and "Move down" work with a keyboard and on touch. Drag and drop can come later as an extra.
- Copying remote tiles into the browser when they are added to a collection.
- Default collections of mods, or collections built from a combination.

## Decisions

### Generalize the draft pieces instead of copying them

The YAML document edits that keep comments, the debounced validation, the kept draft, the YAML tab, the save bar and the history are not mosaic-specific. Each moves to a place both editors use: the YAML editing core to `src/lib/files/` (next to the YAML parser), the plans of saves and versions in `src/lib/user_catalog/` take the entry's kind, and the editor's interface parts (tabs, YAML tab, save bar, kept-draft offer) move to `default_mods/ui/`. The mosaic and collection editors keep only their own fields: aliases and `show` lines for mosaics, the tile list for collections.

*Alternative:* copy the mosaic editor into the collection viewer. Rejected: two copies of the same meaning drift apart, against the project's rule of one component per meaning.

### Drafts start from `collections.inspect`'s `content`

The collection viewer and the tile explorer need a collection file's text to start a draft or a copy. `collections.inspect` answers it as `content`, as `mosaics.inspect` has since `0.1.19`, so no new read method is needed.

### `collections.validate` requests no tile

A collection draft is validated from its index alone, as `collections.inspect` reads it, so validating a 500-tile collection after every pause in typing costs nothing on the network. A tile that no longer exists shows as a missing tile when the collection is viewed or opened, as today.

### Tile references

The editor writes a relative `path` only when the tile is stored at the same root, in the collection's folder or below, so the collection still opens when its folder is exported and unzipped. Every other tile is a `url` with its absolute address. That includes a stored tile of another root, a `teselarium-browser:` address that only works in this browser. That is what the user chose: collections reference tiles wherever they live, and nothing is copied. `collections.edit` takes the full list of addresses in their new order. The engine maps each address back to its existing entry when the draft lists it, so kept entries and their comments stay as written, and writes new entries for the rest.

### New collections from the tile explorer

The tile explorer builds the new draft itself, from a minimal text (`collection:` with the title and an empty `tiles` list) and `collections.edit`, then sends `userCatalog.save`. The save confirmation is the app's, so the user always confirms in the same dialog. Opening the new collection in the collection viewer uses `mods.open`, as "View" does.

*Alternative:* open the collection viewer in a `new` mode with the selected tiles as a link parameter. Rejected: a link parameter is a string, and a list of hundreds of addresses would make a run link nobody can share.

### The picker in the editor

"Add tiles…" shows the tile finder in the collection viewer's frame. The viewer reads the tiles with `tiles.inspect` and the collection indexes as the explorer does, so it declares the same `open` for `"*"` it already has. The tiles the draft lists are checked and disabled, so the same tile is never added twice.

## Risks / Trade-offs

- [A collection that lists `teselarium-browser:` URLs of other roots only opens in this browser] → It is shown with the "Browser" badge, and exporting it keeps the URLs as written (see `unified-import`). A later change can offer to bring such tiles into the collection's folder on export.
- [Moving the mosaic editor's pieces to shared places can break the mosaic viewer] → The mosaic viewer's cases and e2e tests run unchanged after each move, before the collection editor uses the piece.
- [Reordering a long list with buttons is slow] → The buttons keep focus on the moved tile, so repeated presses move it on. Drag and drop can come later.

## Migration Plan

No data migration: collections already keep versions since `unified-import`, and their history dialog only starts showing them.
