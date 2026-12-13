# Spec Delta

## ADDED Requirements

### Requirement: Mod explorer imports and adds mods
The mod explorer SHALL have, above its list, the "Import…" and "Add by URL…" buttons of the other explorers, which send `userCatalog.import` and `userCatalog.add`. A refusal SHALL be shown in its `role="status"` region. The explorer SHALL list the new catalog when it receives `catalog.changed`.

#### Scenario: Import from the mod explorer
- **WHEN** the user presses "Import…" in the mod explorer, picks the folder `my_mod` and presses "Import" in the review
- **THEN** the explorer lists the new mod with the "Browser" badge, and its frame was not reloaded

#### Scenario: Buttons on a phone
- **WHEN** the mod explorer runs on a 360×740 viewport
- **THEN** "Import…" and "Add by URL…" fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Mod explorer shows where mods live
Each card of the mod explorer SHALL show the place badge and the `Added by you` mark of the other explorers, with the same contrast in the light and the dark color scheme.

#### Scenario: Imported and catalog mods
- **WHEN** the user imported a mod and the mod explorer runs with a catalog that lists mods
- **THEN** the imported mod's card shows "Browser" and says `Added by you`, and each mod of the instance catalog shows "Remote" and no such line

#### Scenario: Badges in both schemes
- **WHEN** the mod explorer lists an imported mod, in the light and then the dark color scheme
- **THEN** the badge's text has a contrast of at least 4.5:1 with its fill in each scheme

### Requirement: Mod viewer updates, exports and removes user mods
For a stored mod, the mod viewer SHALL have "Update from folder…", "Export" and "Remove" buttons, which send `userCatalog.update`, `userCatalog.export` and `userCatalog.remove` with the kind `mod` and the target's source as `entry`, and SHALL say its folder and when it was added and updated. For a remote user mod it SHALL have "Remove" only, and for any other mod none of them.

#### Scenario: Instance mod
- **WHEN** the viewer shows a mod of the instance catalog
- **THEN** it shows no "Update from folder…", "Export" or "Remove"

#### Scenario: Actions on a phone
- **WHEN** the viewer shows a stored mod on a 360×740 viewport
- **THEN** its three buttons fit on the width, on one row or wrapped, each at least 32px tall

### Requirement: Mod viewer after a removal or an update
After a removal, the mod viewer SHALL say in a `role="status"` region that the mod was removed from your catalog, and SHALL hide its user mod buttons. After an update, it SHALL show the mod again, inspected anew.

#### Scenario: Removed from the viewer
- **WHEN** the viewer shows a stored mod and the user presses "Remove" and confirms
- **THEN** the viewer says that the mod was removed from your catalog and shows no "Update from folder…", "Export" or "Remove"
