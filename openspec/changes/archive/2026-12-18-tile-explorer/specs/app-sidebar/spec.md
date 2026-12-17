# Spec Delta

## MODIFIED Requirements

### Requirement: Sections of switched-off mods
A section whose target is a default mod that the instantiation switched off SHALL NOT be part of the app: it SHALL be shown neither in the sidebar nor on the Settings page.

#### Scenario: Explorer switched off
- **WHEN** `mod_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Mods item and the Settings page has no Mods switch

#### Scenario: Collection explorer switched off
- **WHEN** `collection_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Collections item and the Settings page has no Collections switch

#### Scenario: Tile explorer switched off
- **WHEN** `tile_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Tiles item and the Settings page has no Tiles switch

#### Scenario: Mosaic explorer switched off
- **WHEN** `mosaic_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Mosaics item and the Settings page has no Mosaics switch

### Requirement: Catalog kind icons
The Tiles, Collections, Mods and Mosaics items SHALL each show the icon of their catalog kind: a single tile, a rounded square with two lines of text, for tiles; and the same ones the stage bar and its lists show (see `stage-bar` and `combination-pickers`) for the others: loose shapes for collections, a dashed square with an arrow entering it towards its bottom right for mods, and a tile holding arranged shapes for mosaics. The tile, collection and mod icons SHALL be drawn with lines in the item's text color; the mosaic icon has its own colors (below). All four SHALL be the size of the other icons.

#### Scenario: Same icon in the sidebar and the stage bar
- **WHEN** a combination sandbox is visible
- **THEN** the mod capsule's icon has the same drawing as the Mods item's icon, the collection capsule's as the Collections item's, and the mosaic capsule's as the Mosaics item's

#### Scenario: Icons follow the text color
- **WHEN** the color scheme changes from `light` to `dark`
- **THEN** the Mods item's icon and the Tiles item's icon are drawn in the dark value of the item's text color

## ADDED Requirements

### Requirement: Vanilla sections with Tiles and Collections
The vanilla registry SHALL hold, in the `main` group and in this order: Home (a page, always shown), Tiles (the mod link `tile_explorer`, optional), Collections (the mod link `collection_explorer`, optional), Mods (the mod link `mod_explorer`, optional), Mosaics (the mod link `mosaic_explorer`, optional) and Guides (a page, optional); and in the `footer` group: Settings (a page, always shown) and About (a page, always shown). The `footer` group SHALL be shown right after the `main` group, with a divider between them.

#### Scenario: Vanilla sidebar
- **WHEN** the vanilla app is opened for the first time on a 1280×800 viewport
- **THEN** the sidebar's navigation lists Home, Tiles, Collections, Mods, Mosaics and Guides, then Settings and About below them

#### Scenario: Footer follows the main group
- **WHEN** the vanilla sidebar is shown on a 1280×1200 viewport
- **THEN** a divider is between Guides and Settings, and the space between Guides' item and Settings' item is less than twice the height of an item

#### Scenario: Tiles opens the tile explorer
- **WHEN** the user clicks the Tiles item in the vanilla sidebar
- **THEN** the tile explorer is the visible mod, the address is `#/run?mod=tile_explorer` and the Tiles item is the current one

#### Scenario: Collections opens the collection explorer
- **WHEN** the user clicks the Collections item in the vanilla sidebar
- **THEN** the collection explorer is the visible mod, the address is `#/run?mod=collection_explorer` and the Collections item is the current one

#### Scenario: Mosaics opens the mosaic explorer
- **WHEN** the user clicks the Mosaics item in the vanilla sidebar
- **THEN** the mosaic explorer is the visible mod, the address is `#/run?mod=mosaic_explorer` and the Mosaics item is the current one

#### Scenario: All items on a phone
- **WHEN** the vanilla app is opened on a 360×740 viewport and the user opens the sidebar
- **THEN** every item, Collections included, is shown without scrolling sideways

## REMOVED Requirements

### Requirement: Vanilla sections
**Reason**: The Tiles item opens the tile explorer, and the collection explorer moves to the new Collections item, so the scenario "Tiles opens the collection explorer" no longer holds.
**Migration**: Replaced by "Vanilla sections with Tiles and Collections".
