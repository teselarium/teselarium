# Spec Delta

## ADDED Requirements

### Requirement: Stored media in the tiles given to mods
The tiles the engine gives a mod SHALL have the `media` key, and their stored media addresses SHALL name the frame's `blob:` URLs, as `browser-media` says. This SHALL hold for the mount context's `tiles`, including when a mod is mounted for a check, and for `tiles.changed`. A loaded tile SHALL keep its metadata as written.

#### Scenario: Stored cover in the mount context
- **WHEN** a mod is opened with a stored collection whose tile has `image: "./cover.jpg"`, stored next to it
- **THEN** that tile's `metadata.image` in the context's `tiles` is a `blob:` URL, and its `media` holds that URL with the stored address and `image/jpeg`

#### Scenario: Tiles a test passes to mount are used as given
- **WHEN** a case in a mod's test file calls `mount({ tiles })` with a tile without `media`
- **THEN** the mod is mounted with that tile as given, without `media`
