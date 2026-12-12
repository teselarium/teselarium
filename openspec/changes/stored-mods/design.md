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

The reference walk follows, relative to the mod file: `entrypoint`, `test_path`, `type_path`, the `files` of libraries without `npm`, and `default_mosaic`. A default mosaic is imported as a mosaic entry and walked in turn. The walk also takes every picked image, media, font and stylesheet under the mod's folder as assets, since a mod's code names its assets at run time and no file says which. These files are stored at the mod's root and belong to the mod: they are not entries, the mod's row counts them, and removing or updating the mod removes or replaces them. Text files (`.js`, `.css`, `.json`, `.md`, `.yaml`) are stored as text records, and the rest as media records.

### Assets through `context.mod.assets`

Stored media in tiles work by replacing addresses in data the app gives the mod. A mod's assets are named by its code, for example `new URL("./icon.svg", context.mod.source)`, after mount, so they cannot be replaced. The frame loader receives the assets' bytes with the mount message, makes the `blob:` URLs, and adds `assets`, a path-to-URL mapping, to `context.mod`. The mod guide shows the pattern that works wherever a mod is served:

```js
const icon = context.mod.assets["icon.svg"] ?? new URL("./icon.svg", context.mod.source).href;
```

*Alternative:* a request, `mods.asset`, answering one URL at a time. Rejected for now: assets are few and small, and an async call per image complicates every mod. The same 25 MB per file limit as stored media applies.

### Default mosaics of user mods

The catalog collects default mosaics from the catalog's mods. User mods are catalog mods, so their default mosaics join with no new rule beyond the catalog's mod list.

## Risks / Trade-offs

- [A stored mod updated with new code keeps the decisions remembered for its address] → It is the same risk as a site that changes its mod's code. The decisions are by host and category, and the consent dialog asks for each new permission declared.
- [Mods written with `context.mod.source` for assets show no assets when stored] → The mod guide documents `context.mod.assets`. The default and sample mods use it where they load assets.
- [An entrypoint that imports other modules by relative path fails as a stored mod] → It fails the same way for every mod today, since the code runs from a `blob:` URL. The guide's "Bundling a mod" already asks for one self-contained file.
- [Importing a mod imports code the user did not read] → It runs in the same sandbox as any remote mod, with only the permissions the user allows.

## Migration Plan

No data migration: the kind `mod` is new, and existing entries keep their kinds.
