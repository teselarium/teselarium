# Spec Delta

## MODIFIED Requirements

### Requirement: Default mods show how to get the app's look
The default mods SHALL get their look only from the theme and the default mods' shared parts: semantic HTML, the color scheme, and the `data-tes-variant` and `data-tes-part` attributes. Their own styles SHALL set layout only (display, grid, flex, gaps, widths, alignment, overflow) and SHALL NOT set colors, borders, backgrounds, fonts, radii or shadows. No class or `style` attribute in them SHALL exist to change the look.

#### Scenario: Own styles are layout only
- **WHEN** the mod explorer, the mod viewer, the collection explorer, the collection viewer, the tile viewer, the mosaic explorer and the mosaic viewer are running and the rules of each frame's stylesheets outside the `teselarium` layer are listed
- **THEN** no rule sets a color, background, border, font, border radius or shadow property

#### Scenario: Explorer lists mods as cards
- **WHEN** the mod explorer runs
- **THEN** each mod's title is shown in an `<article>` whose computed background color is the value of `--tes-card`
- **AND** the article holds a button whose accessible name contains that title

#### Scenario: Explorer shows a failure as an alert
- **WHEN** the explorer's `mods` list holds `./mods/missing`
- **THEN** its frame shows an element with `role="alert"` that holds `./mods/missing` and a message naming `404`, with the computed border color of `--tes-destructive`

#### Scenario: Viewer's main action is primary
- **WHEN** the viewer shows a mod with a default mosaic that declares `show` for `https://upload.wikimedia.org`
- **THEN** the "Open default mosaic" button's computed background color is the value of `--tes-primary`, and the "Run without tiles" button's is the value of `--tes-muted`

#### Scenario: Viewer shows permission statuses as badges
- **WHEN** the viewer shows a mod with a default mosaic that declares `show` for `https://upload.wikimedia.org`
- **THEN** the `show` permission for `https://upload.wikimedia.org` has a badge with the text `granted` and `data-tes-variant="success"`

#### Scenario: Collection explorer lists collections as cards
- **WHEN** the collection explorer runs
- **THEN** each collection's title is shown in an `<article>` whose computed background color is the value of `--tes-card`
- **AND** the article holds a button whose accessible name contains that title

#### Scenario: Collection explorer shows a failure as an alert
- **WHEN** the collection explorer's `collections` list holds `./tiles/missing.yaml`
- **THEN** its frame shows an element with `role="alert"` that holds `./tiles/missing.yaml` and a message naming `404`, with the computed border color of `--tes-destructive`

#### Scenario: Tile viewer draws the tile as a card
- **WHEN** the tile viewer shows a tile
- **THEN** the heading, source, metadata and body are in an `<article>` whose computed background color is the value of `--tes-card`, with an `<hr>` between the source and the metadata and another between the metadata and the body, and the Next button's computed background color is the value of `--tes-primary` when it is shown

## ADDED Requirements

### Requirement: Shared parts take their look from the tokens
The styles of the default mods' shared parts SHALL be in the cascade layer `teselarium`, so a mod's own style overrides them as it overrides the base stylesheet, and SHALL take every color, background, border color, font, radius and shadow from the theme's tokens, never from a literal value.

#### Scenario: Shared parts take their values from the tokens
- **WHEN** the default mods are running and the rules the shared parts add to the `teselarium` layer are listed
- **THEN** every color, background, border color, font, border radius and shadow value they set is a `var(--tes-*)` reference

#### Scenario: A mod's style wins over a part
- **WHEN** a default mod adds an unlayered rule that sets `gap: 0` on an element with `data-tes-part="actions"`
- **THEN** that element's computed `column-gap` is `0px`

### Requirement: Viewers share one page layout
The mod viewer, the collection viewer and the mosaic viewer SHALL each start with a header card: an `<article>` holding, in this order, the level 1 heading with the title and its badges, the description, the source, and the viewer's action buttons, its primary action first. Every other part of the page SHALL follow the header card.

#### Scenario: Mosaic viewer header
- **WHEN** the mosaic viewer shows a mosaic
- **THEN** the first `<article>` of its frame holds the level 1 heading with the mosaic's title, its description, its source and the buttons "Open mosaic", "Edit a copy", "Check mosaic" and "Download", "Open mosaic" first
- **AND** that article comes before the mosaic's mod and collection

#### Scenario: Mod viewer header
- **WHEN** the mod viewer shows a mod with a default mosaic
- **THEN** the first `<article>` of its frame holds the level 1 heading with the mod's title and its version badge, its description, its source and the buttons "Open default mosaic", "Run without tiles" and "Check mod", "Open default mosaic" first

#### Scenario: Collection viewer header
- **WHEN** the collection viewer shows a collection
- **THEN** the first `<article>` of its frame holds the level 1 heading with the collection's title, its description and its source, and the tile list follows it

#### Scenario: Header on a phone
- **WHEN** the mosaic viewer shows a mosaic on a 360×740 viewport
- **THEN** all four action buttons are inside the header card, wrapping onto more rows as needed, and the viewer's document cannot scroll sideways

### Requirement: Viewer details are data lists
The viewers SHALL show a thing's details as data lists (`<dl data-tes-variant="data-list">`): the mod viewer's mod details, the mosaic viewer's mod and collection details, and the collection viewer's source.

#### Scenario: Mod details
- **WHEN** the mod viewer shows a mod with an API range, a tile type and a default mosaic on a 1280×800 viewport
- **THEN** "API range", "Tile type" and "Default mosaic" are terms of a data list, each on the same row as its value

#### Scenario: Mod details on a phone
- **WHEN** the mod viewer shows the same mod on a 360×740 viewport
- **THEN** each value is below its term, and the viewer's document cannot scroll sideways

### Requirement: Mosaic viewer groups its parts in cards
After its header card, the mosaic viewer SHALL show the mosaic's mod and its collection as two cards side by side when its frame is 40rem wide or wider, stacked below that width, then a "Details" card with the config and the aliases, then a "Permissions" card.

#### Scenario: Wide frame
- **WHEN** the mosaic viewer shows a mosaic with a mod and a collection on a 1280×800 viewport
- **THEN** the "Mod" card and the "Collection" card are on one row, and the "Details" and "Permissions" cards follow, each below the previous one

#### Scenario: Cards on a phone
- **WHEN** the same mosaic is shown on a 360×740 viewport
- **THEN** the "Collection" card is below the "Mod" card, every card fits the width, and the viewer's document cannot scroll sideways

### Requirement: Titles that open a viewer look like links
A title that opens another viewer SHALL be a `<button data-tes-variant="link">`: the mosaic viewer's mod and collection titles, and the collection viewer's tile names.

#### Scenario: Mod title in the mosaic viewer
- **WHEN** the mosaic viewer shows a mosaic whose mod can be inspected
- **THEN** the mod's title is a button whose computed text color is the value of `--tes-link` and whose text is underlined

#### Scenario: Tile name in the collection viewer
- **WHEN** the collection viewer shows a collection
- **THEN** each tile's name is a button whose computed text color is the value of `--tes-link`

### Requirement: Empty values are empty states
When a viewer has nothing to show for a part, such as a mosaic without aliases or a mod without permissions, it SHALL show an empty state, an element with `data-tes-part="empty"` holding a sentence that says what is missing, instead of "(none)".

#### Scenario: Mosaic without aliases
- **WHEN** the mosaic viewer shows a mosaic without aliases
- **THEN** its "Details" card has an element with `data-tes-part="empty"` whose text is "No aliases", and the frame has no "(none)" text

#### Scenario: Empty state in both color schemes
- **WHEN** the same mosaic is shown in the light and in the dark color scheme
- **THEN** in each color scheme, the empty state's computed text color is the value of `--tes-muted-foreground`

### Requirement: Explorer cards share one layout
In the mod, collection and mosaic explorers, each card SHALL show its title as a heading, then its badges, then its description, then its actions as its last row. Cards on one row SHALL have the same height, with their action rows at the bottom.

#### Scenario: Actions line up
- **WHEN** the mosaic explorer shows two mosaics on one row, whose descriptions have one line and three lines, on a 1280×800 viewport
- **THEN** the "Open" buttons of both cards have the same vertical position

#### Scenario: Cards on a phone
- **WHEN** the mosaic explorer shows two mosaics on a 360×740 viewport
- **THEN** the cards are in one column, each fits the width, and the explorer's document cannot scroll sideways

### Requirement: Actions have icons
The default mods' buttons "Open", "View", "Edit", "Edit a copy", "Check", "Download", "Import", "Add" and "Remove", and the buttons whose text starts with those words, SHALL show an icon before their text. The icon SHALL be hidden from assistive technology, so the button's accessible name stays its text.

#### Scenario: Open button of a mosaic card
- **WHEN** the mosaic explorer shows a mosaic
- **THEN** its "Open" button holds an `<svg aria-hidden="true">` before its text, and its accessible name is still "Open" followed by the mosaic's title

#### Scenario: Icons follow the button's color
- **WHEN** the mosaic viewer shows a mosaic, in the light and in the dark color scheme
- **THEN** in each color scheme, the icon of "Open mosaic" has the computed color of the button's text, the value of `--tes-primary-foreground`
