# Spec Delta

## MODIFIED Requirements

### Requirement: Default mods show how to get the app's look
The default mods SHALL get their look only from the theme: semantic HTML, the color scheme, and the `data-tes-variant` attribute. Their own styles SHALL set layout only (display, grid, flex, gaps, widths, alignment, overflow) and SHALL NOT set colors, borders, backgrounds, fonts, radii or shadows. No class or `style` attribute in them SHALL exist to change the look.

#### Scenario: Own styles are layout only
- **WHEN** the mod explorer, the mod viewer, the collection explorer, the collection viewer and the tile viewer are running and the rules of each frame's stylesheets outside the `teselarium` layer are listed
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

### Requirement: Mod viewer
The mod viewer `mod_viewer` SHALL declare `open` for `"*"`, and SHALL show the mod named by its `target` parameter, using `mods.inspect`: title, version, description, source, API range and whether it matches the app's mod API version, tile type, default mosaic, config, and each declared permission with its reason and whether it would be granted. It SHALL NOT need a collection.

#### Scenario: View a mod with a config and a default mosaic
- **WHEN** the app is opened at the run link of `mod_viewer` whose `target` is a mod with a config and a default mosaic
- **THEN** the viewer's frame shows the mod's title, its version, its description, its config values, and its default mosaic's address
- **AND** it shows the mod's API range, marked as matching, and no "Name" row

#### Scenario: View a mod with a permission
- **WHEN** the viewer shows a fixture mod that declares `show` for `https://upload.wikimedia.org` with the reason `Shows the book covers`
- **THEN** the viewer's frame shows that permission with its reason, marked as granted

#### Scenario: View a mod for another API
- **WHEN** the viewer shows a mod with `api: "^1.0.0"`
- **THEN** the viewer's frame shows `^1.0.0` and the app's mod API version, marked as not matching

#### Scenario: View a mod without a range
- **WHEN** the viewer shows a mod file without `api`
- **THEN** the viewer's frame says that the mod declares no API range

#### Scenario: No target
- **WHEN** the app is opened at `#/run?mod=mod_viewer`
- **THEN** the viewer's frame says that no mod was given

#### Scenario: Missing target
- **WHEN** the app is opened at `#/run?mod=mod_viewer&target=./mods/missing`
- **THEN** the viewer's frame shows an error that names `404`
