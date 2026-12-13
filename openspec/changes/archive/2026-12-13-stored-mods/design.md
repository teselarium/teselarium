# Design

## Context

After `unified-import`, the user catalog has entry kinds, the import classifies mod files and lists them as "Not importable yet", and the reference walk links mosaics to collections and collections to tiles. After `stored-media`, the store keeps binary files and the frame loader turns delivered bytes into the frame's `blob:` URLs.

The app already fetches every mod's entrypoint, and its non-npm library files, and hands their text to the frame (`mod-sandbox`, "The engine delivers the mod code"). So a stored entrypoint runs with no new loading path: the files module reads `teselarium-browser:` addresses. Permissions follow the origin rule of `mod_grants.ts`: a mod from the app's origin gets what it declares, and any other mod gets only what the user allows.

The archive of this change depends on `unified-import` being archived first, since it renames and modifies requirements that change adds to `user-catalog`, `catalog`, `mod-engine-api`, `mod-tests` and `app-settings`.

## Goals / Non-Goals

**Goals:**

- A folder with a mod, its mosaic, collection and tiles imports in one step, and its mosaic opens.
- No new trust rule: a stored mod is treated as a mod from another site.

**Non-Goals:**

- Editing mods in the app.
- Versions of mod files: an update replaces them, and the mod file's text alone keeps the usual versions.
- Rewriting a mod's code so that `new URL(path, context.mod.source)` works for a stored copy.

## Decisions

### Stored mods are foreign mods

`isFromAppOrigin` is false for a `teselarium-browser:` address, so the existing rule already asks the user for each declared permission and remembers decisions under the mod file's address. The change only states it in `mod-sandbox`, tests it, and forgets the decisions when the mod is removed.

*Alternative:* trust stored mods as the user's own code and grant everything. Rejected: a downloaded mod is not the user's code, and the consent dialog is the app's only gate before a mod reaches a site.

### What a mod brings

The reference walk follows, relative to the mod file: `entrypoint`, `test_path`, `type_path`, the `files` of libraries without `npm`, and `default_mosaic`. A default mosaic is one of the mod's files, as an instance mod's is, so "List the default mosaics of mods" shows or hides it like any other default mosaic. It is walked in turn: its picked collection and that collection's picked tiles are entries, at the mod's root, even inside the mod's folder, where every sample mod keeps them.

*Alternative:* import the default mosaic as a mosaic entry. Rejected: user mosaics are always listed, so the switch could not hide it, and it would be listed by the user while the same mosaic of an instance mod is not. The walk also takes every picked image, media, font and stylesheet under the mod's folder as assets, since a mod's code names its assets at run time and no file says which. These files are stored at the mod's root and belong to the mod: they are not entries, the mod's row counts them, and removing or updating the mod removes or replaces them. Text files (`.js`, `.css`, `.json`, `.md`, `.yaml`) are stored as text records, and the rest as media records.

### Assets through `engine.assetUrl`

Stored media in tiles work by replacing addresses in data the app gives the mod. A mod's assets are named by its code at run time, for example `new URL("./icon.svg", context.mod.source)`, so they cannot be replaced. The frame loader receives a stored mod's assets with the mount message, makes their `blob:` URLs, and adds `assetUrl(path)` to the engine object: the `blob:` URL for a stored mod, the address resolved against `context.mod.source` for any other. It answers at once, since everything it needs is in the frame. The mod guide teaches only this way:

```js
const icon = engine.assetUrl("./icon.svg");
```

*Alternative:* a mount context mapping, `context.mod.assets`, from path to URL. Rejected: it is empty for mods from a site, so every mod would need a fallback (`assets[path] ?? new URL(...)`), two ways for one thing. `engine.assetUrl` is the engine object's first function that is not a request or an event; it is local, so it needs no channel message.

*Alternative:* a request, `mods.asset`, answering one URL at a time. Rejected: an async call per image complicates every mod, and the frame already holds the answer. The same 25 MB per file limit as stored media applies.

### Modules

A mod's files are found by `src/lib/user_catalog/mod_files.ts` (the files its mod file refers to, its assets, and the other files of its folder), which `reference_walk.ts` calls for each picked mod file. The kinds of mod assets live with the media kinds in `src/lib/files/`. The mod viewer's provenance and buttons use the shared user entry section that `unified-import` moved to `default_mods/ui/`.

### Default mosaics of user mods

The catalog collects default mosaics from the catalog's mods. User mods are catalog mods, so their default mosaics join with no new rule beyond the catalog's mod list.

## Risks / Trade-offs

- [A stored mod updated with new code keeps the decisions remembered for its address] → It is the same risk as a site that changes its mod's code. The decisions are by host and category, and the consent dialog asks for each new permission declared.
- [Mods written with `context.mod.source` for assets show no assets when stored] → The mod guide teaches `engine.assetUrl`. No default or sample mod loads assets from `context.mod.source` today.
- [An entrypoint that imports other modules by relative path fails as a stored mod] → It fails the same way for every mod today, since the code runs from a `blob:` URL. The guide's "Bundling a mod" already asks for one self-contained file.
- [Importing a mod imports code the user did not read] → It runs in the same sandbox as any remote mod, with only the permissions the user allows.

## Migration Plan

No data migration: the kind `mod` is new, and existing entries keep their kinds.
