# Spec Delta

## ADDED Requirements

### Requirement: Tile viewer shows stored media
For a metadata value that is the `url` of an entry of the tile's `media`, the tile viewer SHALL show the stored file's name in place of the address, and SHALL show a thumbnail as it does for an image address when the entry's type starts with `image/`.

#### Scenario: Stored cover
- **WHEN** the viewer shows a stored tile whose `cover` is the `blob:` URL of its stored `cover.jpg`
- **THEN** the value shows `cover.jpg` with a thumbnail of the image, two lines of text high

#### Scenario: Stored sound
- **WHEN** the viewer shows a stored tile whose `theme` is the `blob:` URL of its stored `theme.mp3`
- **THEN** the value shows `theme.mp3` with no thumbnail
