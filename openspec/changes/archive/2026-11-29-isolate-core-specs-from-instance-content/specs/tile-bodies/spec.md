# Spec Delta

## MODIFIED Requirements

### Requirement: Render a tile's body
`tiles.renderBody` with `{ source }` SHALL answer `{ html }`: the body of the mod's tile whose `source` is `source`, rendered from GitHub-flavored markdown to HTML. The tiles SHALL be those the mod currently receives, after "Reload tiles" too. An empty body SHALL give `""`. A `source` that is not a string, or names no tile of the mod, SHALL be answered with error code `-32602` and a message naming `tiles.renderBody` and the problem.

#### Scenario: Body of a tile
- **WHEN** a mod sends `tiles.renderBody` with the source of the tile `kallocain.md`
- **THEN** the result's `html` holds the tile's paragraphs as `<p>` elements and its emphasis as `<em>`

#### Scenario: Not a tile of the mod
- **WHEN** a mod sends `tiles.renderBody` with `{ "source": "https://example.org/other.md" }`, which is not one of its tiles
- **THEN** the response has an error with code `-32602` whose message names `tiles.renderBody` and says that the source is not one of the mod's tiles

#### Scenario: After reloading the tiles
- **WHEN** a tile's body changes on its host, the user presses "Reload tiles", and the mod sends `tiles.renderBody` for that tile
- **THEN** the result is the new body, rendered
