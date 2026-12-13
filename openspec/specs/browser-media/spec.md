# browser-media Specification

## Purpose

Lets the images, videos and audio files stored in this browser with the user's tiles show in mod frames, without making stored files a content host of any frame.

## Requirements

### Requirement: Stored media kinds
A stored media file SHALL be an image (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif`, `.svg`), a video (`.mp4`, `.webm`) or an audio file (`.mp3`, `.ogg`, `.oga`, `.wav`, `.m4a`, `.flac`), by its extension in any letter case, with the matching media type. A file of another extension SHALL NOT be stored as media, except a mod's assets (see "Kinds of mod assets").

#### Scenario: Cover image
- **WHEN** a stored tile refers to `./cover.JPG`, which the user picked
- **THEN** it is stored as media of type `image/jpeg`

#### Scenario: Not media
- **WHEN** a stored tile's metadata has `notes: "./notes.pdf"`, which the user picked
- **THEN** `notes.pdf` is not stored

### Requirement: Stored media reach the frame
When a mod receives tiles, the app SHALL deliver to its frame, before the mod is mounted, the bytes of each stored media file those tiles refer to by a metadata string or by a media address of their rendered body. The frame SHALL make one `blob:` URL of its own for each, and no request for a `teselarium-browser:` address SHALL leave the frame.

#### Scenario: Stored cover
- **WHEN** a mod is opened with a stored collection whose tile has `cover: "./cover.jpg"`, stored next to it
- **THEN** the tile's `metadata.cover` in the mount context is a `blob:` URL that shows the stored image in the frame

#### Scenario: Two tiles, one image
- **WHEN** two stored tiles given to a mod refer to the same stored image
- **THEN** both name the same `blob:` URL, and its bytes were delivered once

### Requirement: Stored addresses become the frame's URLs
In the tiles a mod receives, in the mount context, in `tiles.changed` and in the HTML `tiles.renderBody` answers, each stored media address SHALL be replaced by the frame's `blob:` URL for it. A stored address whose file the store does not hold SHALL be left as it is.

#### Scenario: Image in a body
- **WHEN** a mod renders the body of a stored tile that holds `![Cover](./cover.jpg)`, stored next to it
- **THEN** the rendered image's `src` is the frame's `blob:` URL for that image, and it shows

#### Scenario: Missing stored file
- **WHEN** a stored tile has `cover: "./cover.jpg"`, which is not stored
- **THEN** its `metadata.cover` is the `teselarium-browser:` address, and showing it loads nothing

### Requirement: Tiles list their stored media
Each tile a mod receives SHALL have `media`, a list of `{ url, source, type }`, one per stored media file it refers to, in the order they first appear in its metadata, then its body: `url` the frame's `blob:` URL, `source` the stored address, and `type` the media type. A tile with no stored media SHALL have an empty list.

#### Scenario: Tile with a cover and a sound
- **WHEN** a stored tile has `cover: "./cover.jpg"` and `theme: "./theme.mp3"`, both stored
- **THEN** its `media` is two entries, the cover with type `image/jpeg`, then the sound with type `audio/mpeg`

#### Scenario: Remote tile
- **WHEN** a mod receives a tile from `https://example.org/books/kallocain.md`
- **THEN** its `media` is an empty list

### Requirement: Stored media need no permission
A mod SHALL show stored media of the tiles it receives without any permission, whether "Load media linked by tiles" is on or off. Stored files SHALL NOT be added to the frame's content policy: only `blob:` URLs of the frame serve them.

#### Scenario: Media switch off
- **WHEN** "Load media linked by tiles" is off and a mod receives a stored tile with a stored cover
- **THEN** the cover shows in the mod's frame

#### Scenario: Content policy
- **WHEN** a mod receives stored tiles with stored media
- **THEN** its frame's content policy names no `teselarium-browser:` source

### Requirement: Size of stored media
A media file larger than 25 MB SHALL NOT be stored. The import review SHALL say, under the row that refers to it, that it is larger than 25 MB.

#### Scenario: Large video
- **WHEN** a picked tile refers to `./talk.mp4`, of 40 MB
- **THEN** the review says that `./talk.mp4` is larger than 25 MB, and importing stores the tile without it

### Requirement: Kinds of mod assets
A stored mod's assets SHALL be the files of its folder and below that are stored media of the kinds above, fonts (`.woff`, `.woff2`, `.ttf`, `.otf`) or stylesheets (`.css`), by extension in any letter case, with the matching media type. Fonts and stylesheets SHALL be stored only as a mod's assets, and delivered only to that mod's frame.

#### Scenario: Font of a mod
- **WHEN** the user imports the folder `my_mod` with `fonts/title.woff2`
- **THEN** it is stored as an asset of type `font/woff2`, and `engine.assetUrl("./fonts/title.woff2")` answers a `blob:` URL in that mod's frame

#### Scenario: Font next to a tile
- **WHEN** a picked loose tile's metadata has `font: "./title.woff2"`, and `title.woff2` is picked outside any mod's folder
- **THEN** `title.woff2` is not stored
