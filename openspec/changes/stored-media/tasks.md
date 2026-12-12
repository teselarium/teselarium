# Tasks

## 1. Binary stored files

- [ ] 1.1 Add media records (`{ address, bytes, type }`) and `readBlob` to the browser database and the memory store in `src/lib/core/storage/`, with `readText` failing on a media record, and verify with unit tests the scenarios of "Binary stored files"
- [ ] 1.2 Add the media kinds table (extension to type) to `src/lib/files/`, and verify with unit tests the scenarios of "Stored media kinds", including letter case
- [ ] 1.3 Document media records and `readBlob` in `docs/modules/lib/core/storage/README.md` and the media kinds in `docs/modules/lib/files/README.md`, and verify both name the 25 MB limit

## 2. Import, update, removal and export

- [ ] 2.1 Collect each planned tile's relative metadata strings and body media addresses in `src/lib/user_catalog/`, and plan the picked media they name, and verify with unit tests "Tiles bring their media", "Media no tile refers to" and the scenarios of "Import dialog"
- [ ] 2.2 Add the missing and too-large media warnings to the review, and verify with unit tests "Media that will not show" and "Size of stored media"
- [ ] 2.3 Plan media on update and removal, keeping media another stored tile refers to, and verify with unit tests "Media follow their tiles"
- [ ] 2.4 Put stored media in the tile, collection and folder archives, and verify with unit tests "Tile with a cover exported" and "Collection with covers exported"
- [ ] 2.5 Show media counts and warnings in `src/main/user_catalog/ReviewList.tsx`, and verify with `ImportDialog.test.tsx` a collection with covers and a missing cover
- [ ] 2.6 Document media in the review, removal and archives in `docs/modules/lib/user_catalog/README.md`, and verify the status and warnings sections list them

## 3. Delivery to frames

- [ ] 3.1 Keep `teselarium-browser:` media addresses in the finishing pass of `src/lib/core/tile_bodies/`, and verify with unit tests the scenarios of "Stored media in bodies"
- [ ] 3.2 Build, in `src/lib/core/engine/`, the media delivery of the tiles given to a mod (stored addresses from metadata and rendered bodies, bytes read once each) and the tiles' `media` lists, and verify with unit tests "Two tiles, one image" and "Tile with a cover and a sound"
- [ ] 3.3 Send the delivery with the mount context and with `tiles.changed`, transferring the bytes, in `src/lib/core/sandbox/`, and verify with `sandbox_channel.test.ts` that the buffers are transferred
- [ ] 3.4 Make `sandbox_loader.js` create the frame's `blob:` URLs and replace stored addresses in the context's tiles, `tiles.changed` and `tiles.renderBody` answers, and verify with e2e tests "Stored cover", "Image in a body" and "Missing stored file"
- [ ] 3.5 Verify with e2e tests that a stored cover shows with "Load media linked by tiles" off, and that the frame's content policy names no `teselarium-browser:` source
- [ ] 3.6 Add `media` to the tile type of `default_mods/mod_api.d.ts`, set `MOD_API_VERSION` to the next free patch (`0.3.2` in the roadmap's order), add its surface guard entry and version note, and verify `npm run build` passes the type test and the guard
- [ ] 3.7 Document the delivery in the engine and sandbox READMEs and the tile's `media` in `docs/mod_plugin_spec.md`, and verify the guide's tile example shows `media`

## 4. Tile viewer

- [ ] 4.1 Show stored media by file name, with thumbnails for images, in `default_mods/tile_viewer/`, with cases for a stored cover and a stored sound, and verify the cases pass in "Default mods ship their tests"
- [ ] 4.2 Update `docs/modules/tiles/viewer/README.md`, and verify it describes stored media

## 5. Release and verification

- [ ] 5.1 Add `.changeset/stored-media.md` with a patch bump (the mod API takes a patch bump) and a one-line summary: "Imported tiles keep their images, videos and sounds"
- [ ] 5.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check`, `npm run test:e2e`, `npm run test:instance-content` and `npm run test:e2e:instance-content`, and verify each passes
