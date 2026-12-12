# Design

## Context

After `unified-import`, tiles and collections are stored at `teselarium-browser:` addresses, and every loader reads them. Mod frames are sandboxed with an opaque origin. Their content policy already allows `blob:` and `data:` for images, media, styles and fonts. The frame loader (`sandbox_loader.js`) is app code that runs in the frame before the mod, and already turns code text into `blob:` URLs. `browser-files` forbids stored files as content hosts, and the tile bodies' finishing pass drops every media address that is not `http:` or `https:`.

## Goals / Non-Goals

**Goals:**

- Stored tiles show their stored images, videos and sounds in any mod, with no mod change beyond reading metadata as it does today.
- Keep the sandbox rule: no `teselarium-browser:` source in any content policy.

**Non-Goals:**

- Media of tiles picked from the computer without importing them (`file:` tiles).
- Media in mods, which `stored-mods` handles with the same delivery.
- Versions of media files.
- Streaming or range requests for large videos.

## Decisions

### Frame-made `blob:` URLs

The engine reads the stored bytes and sends them to the frame over the mod's channel, as transferable `ArrayBuffer`s with their type, in the same message as the mount context. The frame loader makes one `blob:` URL per file and replaces the stored addresses in the context's tiles before it calls `mount`.

*Alternative:* `blob:` URLs made by the app's page. Rejected: a `blob:` URL belongs to the origin that made it, and the frame's origin is opaque, so a frame cannot load the page's blob URLs reliably across browsers.

*Alternative:* `data:` URLs. Rejected: they copy large files into strings, and every copy of a tile repeats them.

*Alternative:* a service worker that serves `teselarium-browser:`. Rejected: an opaque-origin frame has no service worker, and the scheme is not fetchable.

### Where addresses are replaced

The engine resolves a stored tile's relative paths to `teselarium-browser:` addresses, as it resolves them for any tile, and lists the media it found. The frame loader keeps an address-to-URL map for the life of the frame and applies it to:

- the context's tiles: metadata strings, deep;
- `tiles.changed` params, after delivering any new media in the same message;
- `tiles.renderBody` answers: the HTML's `src`, `poster` and `srcset` values that are stored addresses.

The tile bodies' finishing pass keeps `teselarium-browser:` media addresses, as it keeps `http:` ones, so `tiles.renderBody` has them for the loader to replace. The media of a body that `tiles.renderBody` renders later is known when the tiles are given, because the engine renders the bodies' addresses to collect them once, when it builds the delivery.

### The `media` list

A `blob:` URL has no file extension, and the tile viewer chooses thumbnails by extension. A per-tile `media` list of `{ url, source, type }` lets a mod know the kind and name of each stored file without parsing URLs. It is an addition to the tile, so existing mods ignore it.

### Storage

A record of the `files` store is `{ address, text }` or `{ address, bytes, type }`. IndexedDB stores both shapes, so the store needs no upgrade. `readText` fails on a media record with the error of `browser-files`, and a new `readBlob(address)` returns `{ bytes, type }` or `null`.

### Import and lifecycle

A new module, `src/lib/user_catalog/media_references.ts`, finds a tile's relative media references, in its metadata and its body, with the same rules as the engine's resolution, and is used by both the review and the engine's delivery, so the two never disagree. The review collects, for each tile it plans, the relative metadata strings and body media addresses, with the same rules as the engine's resolution. Those that name picked media files join the tile's plan. On removal and update, the plan lists the stored tiles of the same root and keeps every media file another stored tile still refers to. Media are not versioned: a replaced image is gone, and the history keeps only texts.

### Media and the media switch

"Load media linked by tiles" protects the user from sites seeing what they view. Stored media make no request outside the frame, so the switch does not apply to them.

## Risks / Trade-offs

- [A large collection sends many megabytes to a frame at mount] → The 25 MB limit per file, and bytes are transferred, not copied. If measurements show slow mounts, a later change can deliver media lazily, for example with a `media.read` request that the loader calls for tiles as they come into view.
- [A mod keeps a `blob:` URL after its frame closes] → `blob:` URLs live and die with the frame. No revocation is needed.
- [SVG images could hold scripts] → They are shown through `<img>`, which runs no script. A mod that inserts an SVG's text into its document runs it inside its own sandbox, as with any remote SVG.
- [Media referred to only by a body's link (`<a href>`) is not stored] → Only media addresses are followed, as for the media switch. A link to a stored file stays a link that does not open.

## Migration Plan

No data migration: existing stored files are text records, and media records are new. A database written by this change opened by an older app reads media records as files without text, so their addresses fail to load, as missing files do.
