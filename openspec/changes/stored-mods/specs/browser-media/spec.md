# Spec Delta

## MODIFIED Requirements

### Requirement: Stored media kinds
A stored media file SHALL be an image (`.jpg`, `.jpeg`, `.png`, `.gif`, `.webp`, `.avif`, `.svg`), a video (`.mp4`, `.webm`) or an audio file (`.mp3`, `.ogg`, `.oga`, `.wav`, `.m4a`, `.flac`), by its extension in any letter case, with the matching media type. A file of another extension SHALL NOT be stored as media, except a mod's assets (see "Kinds of mod assets").

#### Scenario: Cover image
- **WHEN** a stored tile refers to `./cover.JPG`, which the user picked
- **THEN** it is stored as media of type `image/jpeg`

#### Scenario: Not media
- **WHEN** a stored tile's metadata has `notes: "./notes.pdf"`, which the user picked
- **THEN** `notes.pdf` is not stored

## ADDED Requirements

### Requirement: Kinds of mod assets
A stored mod's assets SHALL be the files of its folder and below that are stored media of the kinds above, fonts (`.woff`, `.woff2`, `.ttf`, `.otf`) or stylesheets (`.css`), by extension in any letter case, with the matching media type. Fonts and stylesheets SHALL be stored only as a mod's assets, and delivered only to that mod's frame.

#### Scenario: Font of a mod
- **WHEN** the user imports the folder `my_mod` with `fonts/title.woff2`
- **THEN** it is stored as an asset of type `font/woff2`, and `engine.assetUrl("./fonts/title.woff2")` answers a `blob:` URL in that mod's frame

#### Scenario: Font next to a tile
- **WHEN** a picked loose tile's metadata has `font: "./title.woff2"`, and `title.woff2` is picked outside any mod's folder
- **THEN** `title.woff2` is not stored
