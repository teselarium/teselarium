# Spec Delta

## ADDED Requirements

### Requirement: Stored media in bodies
The address of an image, video, audio, `<source>`, poster or `srcset` candidate in a body that resolves to a `teselarium-browser:` address SHALL be rendered with that address, with the same rules as for an `http:` or `https:` address, so the frame can replace it (see `browser-media`). Other addresses that are not `http:` or `https:` SHALL be left out, as before.

#### Scenario: Stored image
- **WHEN** the body of `teselarium-browser:///r1/tiles/a.md` holds `![Cover](./cover.jpg)`
- **THEN** the rendered image's `src` is `teselarium-browser:///r1/tiles/cover.jpg`, before the frame replaces it

#### Scenario: Picked local image
- **WHEN** the body of `file:///library/a.md` holds `![Cover](./cover.jpg)`
- **THEN** the rendered body holds no image for it
