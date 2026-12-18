# User Catalog Module

## Introduction

The user catalog holds the mods, mosaics, tile collections and tiles users keep for themselves, next to what the instance offers: files imported from their computer and stored in this browser, and remote files added by URL. Its mods join the [catalog](../core/engine/README.md#reading-the-catalog) after the instance catalog's mods, its mosaics after the instance catalog's and the default mosaics, its collections after the instance catalog's collections, and its tiles make the catalog's tiles.

This library is the domain logic of the user catalog: its entries, their provenance and sync state, the review that plans an import or an update, the plans of a save and a restore, the versions each stored mosaic keeps, and the archive of an exported folder. It is pure: its planning functions return new values and write nothing. The entries and the stored files live in the [browser database](../core/storage/README.md#browser-database), the app's dialogs and the user catalog store (see [main](../../main/README.md)) apply the plans, and stored files are read at their `teselarium-browser:` addresses by the [files module](../files/README.md).

## Module Details

Implemented in `src/lib/user_catalog/`. Other modules import only from the public entry point `src/lib/user_catalog/index.ts`.

### Entries and provenance

- `UserCatalogEntry`: `{ kind, address, place, root, provenance, syncedAt, files? }`.
  - `kind` (`UserCatalogKind`): what the entry's file is, `"mod"`, `"mosaic"`, `"collection"` or `"tile"` (`USER_CATALOG_KINDS`, in that order, the order messages and counts name them). Provenance, sync state, versions and matching are the same for every kind. Which collections list a tile is read from the collection files, never stored in the entry.
  - `address`: the stored file's `teselarium-browser:` address, or the remote file's `http:` or `https:` address. Two entries never have the same address, whatever their kinds.
  - `place` (`UserCatalogPlace`): `"browser"` for a stored entry, `"remote"` for one added by URL.
  - `root`: the root of the stored file's address (`teselarium-browser:///<root>/<path>`), made once per imported folder or single file, or `null` for a remote entry.
  - `provenance` (`UserCatalogProvenance`): `{ folder, path, addedAt, updatedAt, changedSinceExport, copiedFrom }`. A stored entry has the picked folder's name, or `null` for a single file or a mosaic saved in the app, and its path inside the folder or its file name. A remote entry has `null` for both. `addedAt` is when it was first imported, saved or added, `updatedAt` when it was last updated, from a file or by a save, or `null`. `changedSinceExport` says whether its text changed since it was last synced (see [Sync state](#sync-state)), and is always `false` for a remote entry. `copiedFrom` is the address a saved copy was copied from, or `null`. Times are ISO 8601 strings in UTC. Mods read it as the catalog entry's `provenance`.
  - `syncedAt`: the `savedAt` of the [version](#versions) it was last imported, updated from a file or exported with, or `null` for a remote entry and for a mosaic saved in the app and never exported. Mods do not see it.
  - `files`: for a stored mod, the `teselarium-browser:` addresses of the files it brought (see [Mods and their files](#mods-and-their-files)), at its root. They are not entries and keep no versions: updating the mod replaces them, and removing it removes them. Absent for every other entry, so entries stored before mods need no upgrade.
- `buildUserModEntries(entries)`, `buildUserMosaicEntries(entries)`, `buildUserCollectionEntries(entries)` and `buildUserTileEntries(entries)`: the catalog's user entries of one kind, `UserListedEntry` (`{ source, place, provenance }`), one per entry of that kind in order of addition. `buildUserEntriesOfKind(entries, kind)` is the same for a kind given as a value.
- `buildRemoteEntry(address, kind, now)`: the entry of a file of `kind` added by URL at `now`.
- `findUserEntry(entries, address)` and `findStoredEntry(entries, address)`: the entry at an address, or `null`. `findStoredEntry` gives `null` for a remote entry too.
- `readExportFileName(entry)`: the name a stored entry is exported under, the last segment of its provenance path, so `maps/nobel_map.yaml` gives `nobel_map.yaml`.
- `upgradeStoredEntry(entry)`: an entry of a version 1 database in its version 2 form, for the database's upgrade (see the [storage module](../core/storage/README.md#upgrades-from-older-versions)): `changedSinceExport` `false`, `copiedFrom` `null`, and a stored entry synced with its "imported" version, whose time is its `updatedAt`, or its `addedAt`.
- `upgradeEntryKind(entry)`: an entry of a version 1 or 2 database in its version 3 form, with the kind `"mosaic"`, since those versions held only mosaics.

### Versions

Each stored mosaic, collection and tile keeps the texts it had, as the [browser database](../core/storage/README.md#versions-and-their-pruning)'s versions: `{ address, savedAt, kind, text }`, where `kind` is `"imported"` (its import, or a "Keep both"), `"updated"` (an update from a file, or "Take the file"), `"saved"` (a save in the app) or `"restored"` (a version restored from the history). Every plan of this module that changes a stored file's text puts one version with the new text, at the write's time, so the newest version is always the current text and a replaced text is still the version before it.

- `pruneVersions(versions, syncedAt)`: the keys of the versions to delete so that an entry keeps its 20 newest versions (`MAX_KEPT_VERSIONS`) and, always, the one at `syncedAt`. A mosaic imported and then saved 21 times keeps 21 versions: the 20 newest saves and the imported one. Each plan prunes the versions it adds to, in the same change.
- `readSyncedText(versions, syncedAt)`: the text of the synced version, or `null` when there is none.
- `buildVersion(address, savedAt, kind, text)`: the version a write puts.

### Sync state

A stored entry is *changed since export* when its text differs from the text it was last imported, updated from a file or exported with: the text of its `syncedAt` version. An entry saved in the app and never exported has no such text, so it is changed since export. `isChangedSinceExport(text, syncedText)` says which, and each plan stores the answer in the provenance as it writes:

- an import, an update from a file, "Take the file" and "Keep both" sync the entry with their new version, so it is not changed;
- a save or a restore keeps `syncedAt`, and compares the saved text with the synced text, so saving the synced text again makes the entry unchanged;
- an export, alone or with its folder, syncs the entry with its current version and adds no version, since the text did not change.

### Matching

A picked file matches the stored entry with the same folder name and the same path: `my-mosaics` and `maps/nobel_map.yaml`, or `null` and `nobel_map.yaml` for a single file. A matching file is that entry's update, at the entry's address. A folder imported again keeps the root of its earlier import, so new files of the folder join its root and relative references between them resolve. A single file that matches nothing gets a root of its own.

### Kinds and references

`file_kinds.ts` reads a picked file's kind from its content, not its name: `readFileKind(path, text)` gives `FileKind`, `"tile"` for a `.md` file, and for a `.yaml` or `.yml` file the first top-level `mosaic`, `collection` or `mod` mapping it has, or `"unknown"` when it has none or does not parse. The review reads a file of no kind as a mosaic, so it is "Not a mosaic" with the mosaic loader's reason. `isImportableFileName(path)` says whether the import reads a file at all (`isYamlFileName` or `isTileFileName`).

`reference_walk.ts` decides which picked files go together, over the picked files only, and `mod_files.ts` which picked files a mod brings:

```
 picked files --classify--> mods, mosaics, collections, tiles
 mosaic  --mod, collection (relative)--> picked mod, collection?  -> same root, own row
 collection --tile path (relative)--> picked tile?                -> imported with the collection
 tile not reached from any collection                             -> loose tile, own row
 mod --default_mosaic (relative)--> picked mosaic?                -> stored with the mod
 default mosaic --collection (relative)--> picked collection?     -> same root as the mod, own row
 mod --entrypoint, test_path, type_path, library files--> picked? -> stored with the mod
 images, media, fonts, stylesheets in a mod's folder and below    -> stored with the mod
 other files in a mod's folder and below                          -> the mod's, not imported
```

- `walkReferences(files)`: from `WalkedFile`s (`{ path, kind, references }`, the resolved `file:///` addresses a loader gave: a mosaic's mod and collection, a collection's tiles, a mod's default mosaic and what that mosaic references), the `ReferenceWalk`: `collectionTiles`, the picked tiles each collection lists, in its order; `looseTiles`, the picked tiles no collection lists; and `rootGroups`, the files that must share a root because one references the other. An address that is not a picked file, such as a tile's absolute `url`, is not followed.

Relative references resolve against each file's path inside the picked folder, which is the path it gets at its root, so they keep resolving once stored.

### Mods and their files

A picked mod file is loaded with the real mod loader, which fetches none of the files it names, and brings its files (`mod_files.ts`):

- `assignModFolders(paths, modPaths, exempt?)`: each mod file's other picked files, in its folder and below (`ModFolders`, `{ mods, owned }`), except the `exempt` ones: the picked collection and tiles its default mosaic brings, which have rows of their own. A mod inside another mod's folder belongs to the outer one. So a mod's tile type file or `README.md` is never a loose tile.
- `listModReferences(modFile)`: the files a loaded mod file refers to (`ModReference`, `{ field, address }`), in its order: its `entrypoint`, `test_path`, `type_path`, the files of its `libraries` without `npm`, and its `default_mosaic`.
- `listModFiles(modFile, folderPaths, pickedPaths)`: which picked files the mod brings (`ModFileList`, `{ brought, defaultMosaic, unpicked }`): each relative file it refers to that was picked, wherever it is, then its *mod assets*, the picked images, media, fonts and stylesheets of its folder (`readModAssetType` of the [files module](../files/README.md#media-kinds)), since its code names them only at run time. Its default mosaic is brought too, and named apart in `defaultMosaic`, since the collection it brings is an entry of its own, and `unpicked` holds the relative references no picked file answers. References to absolute addresses are not followed.

The other picked files of its folder belong to it and are not imported, nor counted as ignored. The files it brings have no rows: the mod's row counts them (`modFileCount`), and `planModFiles` in `mod_plans.ts` plans each as a `PlannedModFile` (`{ path, file }`) at the same path relative to the mod file once stored: images, media and fonts as media records, and its code, data and stylesheets as text records, which the files module reads as the mod's code. A file larger than 25 MB is not stored, and is warned about. A stored mod is *changed* when its mod file is, or when one of the files it brings was added, removed or has other content (`hasModFileChanges`), since those files keep no versions.

### The review

`ImportReview`: `{ folder, rows, ignoredCount, storedMediaReferences }`. Files whose name does not end in `.yaml`, `.yml` or `.md` are never read as entries, and neither are the files in a mod's folder, except its default mosaic's collection and that collection's tiles: `ignoredCount` counts the first ones that are not a mod's (in its folder or brought by it), nor [media](#media) that a picked tile refers to. `storedMediaReferences` maps each stored tile entry's address to the stored media its stored text refers to, so applying the review removes the media no tile refers to anymore. The rows are, in the order picked, one per mod, mosaic, collection and loose tile, then the `missing` entries. Each row (`ImportReviewRow`) has its `kind` (`ImportRowKind`, the entry kind it imports: `"mod"`, `"mosaic"`, `"collection"` or `"tile"`), the file's `path`, its `status`, the `title` its loader read, the `error` that says why its kind's loader refused it, its `warnings`, the `address` it is stored at, which keys its checkbox and its conflict choice, its `root`, the picked `text`, the `entry` it updates or removes, the entry's `versions` (keys, newest first, which a write prunes), the `keepBothRoot` of a conflict (the root "Keep both" stores the file at, made when the review is planned), `replacesLocalChanges` (see `planUpdate`), and:

- `media` (`PlannedMedia[]`, `{ address, relative, type, bytes }`): for a tile, the picked media files it refers to, which writing it stores (see [Media](#media)). Empty for other kinds.
- `mediaReferences`: for a tile, every stored media address its picked text refers to, picked, stored or missing. Empty for other kinds.
- `mediaWarnings`: the media that will not show, one message each (see **Media warnings** below): a tile's own, or, for a collection, those of its picked tiles, each once.

- `tiles`: for a collection, the rows of the picked tiles it lists, in its order. A tile that two collections list is planned once, and is the same row in both. These tiles have no row of their own.
- `tileSummary` (`CollectionTileSummary`): for a collection that loaded, `{ listed, missing, statuses, media }`: how many tiles it lists, picked or not, how many of its relative tiles are neither picked nor stored (its warnings), how many of its picked tiles have each status, and how many picked media files its picked tiles would store, each once. The dialog says `Lists 2 tiles and 2 media files: 2 new.`, and under a loose tile's row `Brings 1 media file.`.
- `modFileCount`: for a mod, how many picked files it brings, stored or too large (see [Mods and their files](#mods-and-their-files)). The dialog says `Brings 2 files.`.
- `modFiles` (`PlannedModFile[]`): for a mod, the picked files writing it stores at its root. Empty for other kinds.
- `keptModFiles`: for a mod's update from its file alone, the stored files it keeps. Empty otherwise.

Each picked file is loaded with its kind's loader through its `file:///` address: the mod loader (which fetches none of the files a mod file names), the mosaic loader, the collection index reader (which requests no tile) or the tile loader. Each is loaded once per review.

A file that matches a stored entry is compared with the entry's stored text and with its synced text, the text it was last imported, updated from a file or exported with (`classifyMatchingFile(fileText, storedText, syncedText)`, a pure function of the three texts):

| Status (`ImportStatus`) | Shown as | Meaning | Checked when the review opens | Can be checked |
| --- | --- | --- | --- | --- |
| `new` | New | a file that matches no entry | yes | yes |
| `changed` | Changed | only the file differs from the synced text | yes | yes |
| `unchanged` | Unchanged | the file has the stored text, also when both sides made the same change | no | no |
| `changed-here` | Changed here only | only the stored text differs from the synced text: the file is what it was, and importing keeps the text edited here | no | no |
| `conflict` | Changed here and in the file | both differ from the synced text, and from each other. It offers its [choices](#conflict-choices) instead of a checkbox | no | no |
| `invalid` | Not a mosaic | the mosaic loader refused it, with its message, or it is larger than 1 MB (`larger than 1 MB`, `MAX_MOSAIC_BYTES`). A YAML file of no kind is one too | no | no |
| `not-collection` | Not a collection | the collection index reader refused it, with its message, or it is larger than 1 MB | no | no |
| `not-tile` | Not a tile | the tile loader refused it, with its message, or it is larger than 1 MB | no | no |
| `not-mod` | Not a mod | the mod loader refused it, with its message, or it is larger than 1 MB | no | no |
| `missing` | Not in the folder | an entry of the picked folder whose path the picked files do not have | no | yes |

A collection row is checked when the review opens, and can be checked, also when its own file is unchanged, as long as one of its tiles is `new` or `changed`: checking it imports them. A picked file that matches a stored entry is that entry's update, and is loaded as the entry's kind, so a file that became another kind is "Not a …" for the entry's kind.

A mosaic saved in the app and never exported has no synced text, so a matching file that differs from it is a conflict.

#### Conflict choices

`ConflictChoice`, none chosen at first:

- `"keep-mine"` ("Keep mine"): the stored text stays, and nothing changes;
- `"take-file"` ("Take the file"): the file's text replaces the stored text at the same address, as an update. The replaced text stays in the history, as the version before the new one;
- `"keep-both"` ("Keep both"): the stored entry stays, and the file is imported as a new single-file entry, at its own root (`keepBothRoot`), named `<name> (from file).yaml` after the file's name, or `.md` for a tile: `maps/nobel_map.yml` gives `nobel_map (from file).yaml`, `tiles/a.md` gives `a (from file).md`.

**Warnings.** For each relative `mod` or `collection` reference of a mosaic, and each relative tile `path` of a collection, that resolves to a `teselarium-browser:` address the store does not hold and that the picked files do not have, the row warns, naming the reference as written: `"<reference>" is not in this browser, so the mosaic will not open until it is`, or, for a collection, `so the collection will report it missing until it is`. A mod's row warns the same way for each relative file it refers to (`unpicked`) that the store does not hold at its place, named as a path relative to the mod file: `"./main.js" is not in this browser, so the mod will not run until it is` (also for a library file), `so its tests will not run until it is`, `so its tile type will not load until it is` or `so its default mosaic will not open until it is`. A file brought by a mod and larger than 25 MB is a media warning: `"./intro.mp4" is larger than 25 MB, so it will not be stored`. The file can still be imported, and a mod whose entrypoint is missing too.

**Media warnings.** Under a tile's row, or its collection's row, for each media file its tiles refer to (see [Media](#media)):

- one that is neither picked nor stored: `"<reference>" is not in this browser, so it will not show`;
- one that is picked but larger than 25 MB (`MAX_STORED_MEDIA_BYTES` of the [files module](../files/README.md#media-kinds)): `"<reference>" is larger than 25 MB, so it will not be stored`.

The reference is named as the tile writes it, or, for a body's address, as a path relative to the tile. The row can still be imported, and the tile is stored without that file.

### Media

The images, videos and audio files a tile refers to (the media kinds of the [files module](../files/README.md#media-kinds)) are stored with it, at the same root, as media records of the [browser database](../core/storage/README.md#media-files). `media_references.ts` finds them, and both the review and the engine's delivery to mod frames use it, so the two never disagree:

- `listMediaReferences(tile, bodyMediaUrls?)`: the stored media a tile refers to (`MediaReference`, `{ written, address, type }`), each once, in the order they first appear: its metadata strings, deep, that start with `./` or `../` (resolved against the tile, as the engine resolves them) or are `teselarium-browser:` addresses, then the media addresses of its body (`scanTileBody`, or the given `bodyMediaUrls`). Only `teselarium-browser:` addresses of a media kind are kept.
- `listTextMediaAddresses(text, address)`: the stored media addresses a stored tile's text refers to, none when it does not parse.
- `readStoredMediaReferences(entries, storedFiles)`: the `StoredMediaReferences` of every stored tile entry, by address, read from their stored texts.

**Import.** The review reads each picked tile as if it were already stored at its row's address, so its references resolve as they will. A reference to a picked media file plans that file in the row's `media` (`planTileMedia` in `media_plans.ts`), unless it is larger than 25 MB, which is warned about. A picked media file no tile refers to is not stored, and is counted with the ignored files. A media file of single files joins the root of the tile that refers to it.

**Update and removal.** A written tile's planned media are put with it, and replace the media stored at their addresses: media keep no versions. After the writes, every stored media file that a written or deleted tile referred to, and that no stored tile refers to anymore, is deleted (`listUnreferencedMedia`), so a cover two tiles share stays until both are gone. "Keep both" stores the file's media at the same relative paths from the kept file.

### Planning functions

- `planImport(picked, folderName, sources)`: the review of picked files (`PickedFile`, with each file's path inside the picked folder, or its file name when `folderName` is `null`). A folder's new files share its root. Single files get one root per group of files that reference each other (`rootGroups`), or the root of an entry one of them updates.
- `planUpdate(picked, entry, sources)`: the review of one picked file as the update of a stored entry, whatever the file's name: one row, `changed`, `unchanged`, or refused by the loader of the entry's kind. A collection's update replaces only its file, not its tiles, and a mod's update from its file alone keeps its stored files (`keptModFiles`). The file is read at the entry's path, so its references resolve as they will once stored. The user picked the file to replace the entry, so a file that differs is `changed`, even when the entry changed here too. When the entry is changed since export, the row's `replacesLocalChanges` is `true`, and the update dialog says that the changes made here are replaced, and kept in the history.
- `planModUpdate(picked, entry, sources)`: the review of a picked folder as the update of a stored mod: its mod file closest to the folder's top is read at the entry's path, and the folder's other files at the same paths relative to it. The files the mod brings replace its stored ones, so a file the folder no longer has is deleted. The row is `changed` when the mod file or one of its files changed. Raises an `Error` naming the entry when the folder holds no mod file.
- `ReviewSources`: what a review reads besides the picked files: the current `entries`, `storedFiles` (a `BrowserFileReader`, to compare texts), `storedVersions` (a `StoredVersionReader`, `readVersions(address)`, for the synced texts and the versions to prune), `readMosaic(address, localFiles)`, `readCollection(address, localFiles)`, `readTile(address, localFiles)` and `readMod(address, localFiles)`, which load a picked file through its `file:///` address with the real mosaic loader, collection index reader, tile loader and mod file loader, so the review gives the loaders' messages, and an optional `createRoot`, by default `crypto.randomUUID()`.
- `listDefaultChecked(review)` and `isCheckableRow(row)`: the rows checked when the review opens, by address, and whether the user can check a row.
- `canApplyReview(review, checked, choices)`: whether "Import" can apply the review: a checkable row is checked, or every conflict, a collection's tiles included, has a choice.
- `applyReview(review, checked, now, choices?)`: the `BrowserDatabaseChanges` of the checked rows and of the conflict choices (a map from row address to `ConflictChoice`), by address. A checked collection also writes its new and changed tiles; its tiles in conflict follow their choices, and one without a choice changes nothing, so the collection can be applied before every tile has one. A tile two collections list is written once. A new entry gets its row's kind. New and changed files are put with their entries and a version (`"imported"` or `"updated"`). An update keeps the entry's address and `addedAt`, sets `updatedAt` to `now`, syncs the entry with its new version, and prunes the entry's versions. A written mod puts the files it brings, replacing those stored at their addresses, records them in its entry's `files`, and deletes the files its entry held that it no longer brings. A checked missing entry is deleted with its file, its versions and, for a mod, its files. Each conflict follows its choice, and one without a choice changes nothing. Rows that cannot be checked change nothing. `now` is passed in, so tests choose the time.

### Saves and restores

`planSave(request)` plans the save confirmation's write of a mosaic or a collection (see the [main module](../../main/README.md#the-user-catalog)) from a `SaveRequest`, in `src/lib/user_catalog/entry_saves.ts`: the `entryKind` (`SavedEntryKind`, `"mosaic"` or `"collection"`), the `draft`'s text, its `title`, the stored `entry` it replaces or `null` for a new entry, the `copiedFrom` address of a copy, the entry's `versions`, `now`, the version's `kind` (`"saved"`, or `"restored"` for a version restored from the history) and an optional `createRoot`. It answers a `SavePlan`, `{ address, changes }`:

- a stored entry's file is replaced at the same address, `updatedAt` is `now`, and `changedSinceExport` compares the draft with the synced text. A collection's save writes its file only: the tiles it lists do not change;
- a new entry becomes a stored entry of `entryKind`, of its own root, as a single file named after its title by `buildSaveFileName(title, entryKind)`: lower case, accents dropped, each run of other characters an underscore, then `.yaml`, so "Laureates, my way" gives `laureates_my_way.yaml`, and `mosaic.yaml` or `collection.yaml` when no letter or digit is left. Its provenance has no folder, that path, `addedAt` `now`, `changedSinceExport` `true` and `copiedFrom`, and its `syncedAt` is `null`;
- in both cases, one version of the draft's kind, and the history pruned.

### Removal and membership

Which collections list a tile is read from the collection files, never stored: a collection file is the only source of truth, so an update, a save or an import of a collection cannot leave a stale membership behind.

- `listTileCollections(tileAddress, collections)`: the collections that list a tile, in their order, from `CollectionMembers` (`{ source, title, tiles }`, what a collection's index has, read without loading any tile). The remove dialog names them before a tile is removed.
- `planRemoval(entry, storedMediaReferences?)`: the changes that remove a user entry of any kind: its entry and, for a stored one, its file and versions, and, for a stored mod, the files it brought. A removed collection keeps its tiles, which are entries of their own, and the collections that list a removed tile report it missing. A removed stored tile's media are removed with it, unless another stored tile still refers to them, by `storedMediaReferences` (`readStoredMediaReferences`), none by default.

### Exports

- `planExportSync(entry, currentVersion)`: the changes after one stored entry was exported: it is synced with its current version, the `savedAt` of its newest version, so it is unchanged since export. No version is added.
- `buildCollectionArchive(collection, tileAddresses, storedTiles)` (in `entry_archives.ts`): the export of a stored collection, from the collection and the stored tiles as `ArchivedEntry`s, and the tile addresses its index lists, resolved against its address. It answers a `CollectionArchive`, `{ name, bytes, changes }`: the `.zip`, holding the collection's file and each tile it lists that is stored at its root, at their paths from the collection's folder (or from the folder they share, when a tile or a media file lies outside it), with their stored texts, and the stored media those tiles refer to at that root, with their bytes; and the changes that sync each entry. Tiles it lists by `url`, or stored at another root, are not in the `.zip`, and the collection file still lists them as written. `name` is `readFolderArchiveName(entry)`: the folder the entry's file is in, by its provenance path, or the picked folder for a file at its top, or the file's name without its extension for a file imported alone, then `.zip`: `laureates/collection.yaml` gives `laureates.zip`, a single `poets.yml` gives `poets.zip`.
- `buildTileArchive(tile)` (in `entry_archives.ts`): the export of a stored tile that refers to stored media, a `CollectionArchive` named after the tile's file (`tiles/han_kang.md` gives `han_kang.zip`), holding the tile and its stored media at its root, at their paths from the tile's folder (or from the folder they share): `han_kang.md` and `covers/han_kang.jpg`. A tile with no stored media is exported as its `.md` file.
- `buildModArchive(mod)` (in `entry_archives.ts`): the export of a stored mod, a `CollectionArchive` named `readFolderArchiveName(entry)` (`my_mod/mod_conf.yaml` gives `my_mod.zip`), holding its mod file and the files it brought, given as the `ArchivedEntry`'s `media` with their bytes, at their paths from the mod file's folder (or from the folder they share): `mod_conf.yaml`, `main.js` and `icon.svg`. The changes sync the mod file.
- `buildFolderArchive(archived, folder)`: the export of a folder, from the stored entries with their text, current version and, for a tile, the stored media it refers to (`ArchivedEntry`, `{ entry, text, currentVersion, media }`, where `media` is `ArchivedMedia[]`, `{ address, bytes }`). It answers a `FolderArchive`, `{ bytes, changes }`: the `.zip` bytes, built with `fflate`'s `zipSync` through `zipFiles`, the zip writer the archives share, holding each stored entry of `folder` at its provenance path with its stored text, and its tiles' media at their paths in the folder, so unzipping it over the folder replaces the files in place; and the changes that sync each of those entries. Entries of other folders are left out.

A `.zip` with media can pass the 20 MB limit of `files.save` (`MAX_SAVE_BYTES`); the export then says so and saves nothing, as for a large collection.

Example:

```ts
import { createMemoryBrowserDatabase } from "./lib/core/storage/index.ts";
import { applyReview, listDefaultChecked, planImport } from "./lib/user_catalog/index.ts";

const database = createMemoryBrowserDatabase<UserCatalogEntry>();
const review = await planImport(pickedFiles, "my-mosaics", {
  entries: await database.readEntries(),
  storedFiles: database,
  storedVersions: database,
  readMosaic: readPickedMosaic,
  readCollection: readPickedCollection,
  readTile: readPickedTile,
  readMod: readPickedMod,
});
// review.rows[0] is { path: "maps/nobel_map.yaml", status: "new", … }
await database.apply(applyReview(review, listDefaultChecked(review), new Date()));
```
