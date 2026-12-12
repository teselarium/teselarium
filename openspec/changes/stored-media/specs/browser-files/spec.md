# Spec Delta

## ADDED Requirements

### Requirement: Binary stored files
The store SHALL keep a stored media file as its bytes with its media type, at a `teselarium-browser:` address like any stored file. Reading such an address as text SHALL fail with an error that names the address and says it is a media file.

#### Scenario: Image stored next to its tile
- **WHEN** the user imports the folder `laureates` holding `tiles/a.md`, which refers to `./cover.png`
- **THEN** the store holds `teselarium-browser:///<root>/tiles/cover.png` with the image's bytes and the type `image/png`

#### Scenario: Read as text
- **WHEN** the app reads `teselarium-browser:///<root>/tiles/cover.png` as a tile
- **THEN** it fails with an error that names the address and says it is a media file
