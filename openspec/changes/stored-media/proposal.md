# Proposal

## Why

After `unified-import`, a user can import a collection and its tiles, but the images, videos and audio files next to those tiles stay behind. The browser store keeps only text, and a stored file is never a content host of a mod frame, so `cover: "./cover.jpg"` in a stored tile shows nothing. Users expect to find their images once their content is imported.

This is the second of five changes (`unified-import`, `stored-media`, `stored-mods`, `tile-explorer`, `collection-editor`), and needs `unified-import`.

## What Changes

- The browser store keeps binary files: the images, videos and audio files that stored tiles refer to.
- The import finds, among the picked files, the media each tile refers to by a relative address, in its metadata or its body, and stores them at the same root. A collection's row counts its media, and warns about each referenced media file that is neither picked nor stored.
- Media files that no stored tile refers to are not imported, and are counted as ignored.
- When a mod receives a stored tile, the app delivers the bytes of the tile's stored media to the mod's frame, where each becomes a `blob:` URL of the frame. The tile's metadata and its rendered body name that `blob:` URL in place of the stored address. Stored files stay outside the frame's content policy.
- Each tile given to a mod gets a `media` list that says, for each of its stored media, the `blob:` URL, the stored address and the media type, so a mod can tell an image from a sound without a file extension.
- Stored media are shown whether "Load media linked by tiles" is on or off: they come from this browser, and no site sees them.
- Removing a tile also removes its stored media files that no other stored tile refers to. Exporting a collection puts its stored media in the `.zip`. Exporting a tile with stored media downloads a `.zip` of the tile and its media.
- The tile viewer shows thumbnails of stored images and names stored media by their file name.

Mod API: a patch bump, the next after `unified-import` (`0.4.1` in the roadmap's order). Tiles get the new `media` key, and stored tiles' metadata and bodies hold `blob:` URLs where they held `teselarium-browser:` addresses that no mod could load. Mods that read other metadata keep working.

Phones and color schemes: the review's media counts and warnings wrap within the phone layout of `user-catalog`'s dialogs. The tile viewer's thumbnails keep their size rules. No new color is added.

## Capabilities

### New Capabilities

- `browser-media`: how media stored in this browser reach a mod's frame: the delivery of their bytes, the frame's `blob:` URLs, the tiles' `media` list, and the limits.

### Modified Capabilities

- `browser-files`: the store keeps binary files, with their media type.
- `user-catalog`: the import dialog keeps the picked media files that tiles refer to, and stores them; removal and export include them.
- `mod-engine-api`: relative paths of stored tiles name the frame's `blob:` URLs; tiles get `media`.
- `tile-bodies`: a stored tile's body keeps its stored media addresses for the frame to replace.
- `mod-api-version`: the version's next patch.
- `default-mods`: the tile viewer's thumbnails and names for stored media.

## Impact

- `src/lib/core/storage/`: binary file records and `readBlob`.
- `src/lib/user_catalog/`: media found by the review, garbage collection on removal, media in archives.
- `src/lib/core/tile_bodies/`: the finishing pass keeps `teselarium-browser:` media addresses.
- `src/lib/core/engine/` and `src/lib/core/sandbox/`: the media bundle sent with the mount context, the `tiles.changed` event and `tiles.renderBody`; `sandbox_loader.js` makes the `blob:` URLs and replaces the addresses.
- `default_mods/mod_api.d.ts`, `default_mods/tile_viewer/`.
- Docs: the glossary of `docs/teselarium_spec.md` (stored media), storage, user catalog, engine, sandbox and tile bodies READMEs, `docs/mod_plugin_spec.md`.
