# Spec Delta

## MODIFIED Requirements

### Requirement: Combination sandboxes
A combination sandbox SHALL be one opened from a mosaic, from a link with a collection or a tile, or from a link whose mod the catalog or recently used holds. Any other sandbox, such as an explorer or a viewer opened without a collection or tile, SHALL show its mod's name and version as a plain title, with no capsule and no list.

#### Scenario: Catalog mod without a collection
- **WHEN** the user chose "None" in the collection list of a sandbox of a mod the catalog lists
- **THEN** the new sandbox is a combination sandbox, and its collection capsule shows "None"

#### Scenario: Mod viewer
- **WHEN** the mod viewer runs with a `target` and no collection
- **THEN** the stage bar shows the mod viewer's title and version plainly and has no capsule

### Requirement: Combination capsules
A combination sandbox's title SHALL be three capsules, in order: the mod capsule, a `+`, the collection capsule, an arrow, and the mosaic capsule. Each SHALL have an icon of its kind, its title and a chevron, and SHALL open its list (see `combination-pickers`). The `+` and the arrow SHALL be hidden from assistive technologies. Each capsule's accessible name SHALL be its kind and its full title, as the capsule shows it, such as "Mod: Tiles".

#### Scenario: Laureates on the map
- **WHEN** a mosaic the catalog lists runs
- **THEN** the capsules show its mod's, its collection's and its own titles, and no version
- **AND** the collection capsule's accessible name is "Collection: " and the collection's title
- **AND** the mod capsule's accessible name is "Mod: " and the mod's title

#### Scenario: Tooltip of a cut title
- **WHEN** the mod capsule's title of a mosaic with a long mod title is cut with an ellipsis and the pointer rests on it
- **THEN** its tooltip says "Mod: " and the mod's full title, with no version

### Requirement: Capsule contents
The mod capsule SHALL show the mod's title, without its version. The collection capsule SHALL show the collection's title once its file is loaded, "Loading collection…" before, "Collection not loaded" after a failure, the decoded file name of the tile for a tile link, or "None". The mosaic capsule SHALL show the mosaic's title, or, for a sandbox not opened from a mosaic, "Unsaved combination" with a dashed border. A sandbox shown with a plain title (see "Combination sandboxes") SHALL keep the mod's name and version in that title.

#### Scenario: Unsaved combination
- **WHEN** a run link opens a mod with a collection that no mosaic pairs it with
- **THEN** the mosaic capsule says "Unsaved combination" and has a dashed border

#### Scenario: Missing collection file
- **WHEN** a run link names a collection that answers HTTP 404
- **THEN** the collection capsule shows "Collection not loaded"

#### Scenario: Wide bar
- **WHEN** a mosaic the catalog lists runs on a 2560×1080 viewport
- **THEN** the mod capsule shows the mod's title and no version

#### Scenario: Plain title keeps its version
- **WHEN** the mod viewer runs from a run link without a collection
- **THEN** the stage bar shows the mod viewer's title and its version

### Requirement: Sites chip
For a sandbox opened with `sites`, the stage bar SHALL show a chip after the mosaic capsule with a shield icon and the number of `show` lines of that mosaic, named "Sites from <mosaic title>". Pressing it SHALL open a popover that lists each line's host, reason and whether it was granted, and has a button "Stop using these sites" that opens the same combination without `sites`.

#### Scenario: Kept covers
- **WHEN** the user chose another mod in the mod list of a mosaic with two `show` lines that the user granted
- **THEN** a chip named "Sites from " and the mosaic's title shows `2`, and its popover lists both hosts as granted

#### Scenario: Stop using them
- **WHEN** the user presses "Stop using these sites"
- **THEN** a sandbox runs the chosen mod with the mosaic's collection from a run link with no `sites`, and the stage bar has no chip

### Requirement: Long titles
No capsule SHALL be wider than 16rem. A title that does not fit SHALL end with an ellipsis, and its capsule's tooltip SHALL give the full title. When the capsules do not fit, the collection capsule SHALL shrink first, then the mod capsule, then the mosaic capsule. For a sandbox not opened from a mosaic, the mosaic capsule SHALL shrink before the mod capsule.

#### Scenario: Long collection title
- **WHEN** the bar is too narrow for the three titles of a mosaic with long mod, collection and mosaic titles
- **THEN** the collection capsule's title is cut with an ellipsis first, and hovering it shows the full title

### Requirement: The bar folds as it narrows
The stage bar SHALL be narrow when it is under 480px wide, or when its capsules, at their minimum width, do not fit beside the bar's other items; otherwise it SHALL be wide. A bar that is narrow because its capsules did not fit SHALL become wide again once they fit. The left side SHALL follow the stage bar's width:
- at least 720px: everything shown;
- 480px to 719px: the mod and collection capsules show only their icons;
- on a narrow bar: one capsule that looks like the mosaic capsule, with its icon and its title (see "Capsule contents"), so "Unsaved combination" with a dashed border for a sandbox not opened from a mosaic. Its accessible name SHALL be "Combination: <that title>". Its menu SHALL have "Mosaic: <mosaic capsule's title>", "Mod: <mod capsule's title>" and "Collection: <collection capsule's title>" rows that open their lists.

No capsule SHALL be narrower than its padding, its icon, its chevron and the gaps between them, so its icons always stay inside it. The right side SHALL fold on a narrow bar as "One-row stage bar" says. A change of width while the bar stays wide, or stays narrow, SHALL NOT move any item of the bar's right side.

#### Scenario: Narrow bar
- **WHEN** the stage bar of a mosaic with long mod, collection and mosaic titles is 660px wide
- **THEN** the mod and collection capsules show only their icons, with their full titles in their accessible names, and the mosaic capsule shows its title

#### Scenario: Titles from 720px
- **WHEN** the stage bar of a mosaic with long mod, collection and mosaic titles is 800px wide
- **THEN** the three capsules show their titles

#### Scenario: Phone width
- **WHEN** the stage bar of a mosaic is 400px wide
- **THEN** the left side holds one capsule with the mosaic's title, and its menu's "Collection: " row, with the collection's title, opens the collection list

#### Scenario: Folded unsaved combination keeps the mosaic's look
- **WHEN** the stage bar of a mosaic is 400px wide and the user chooses another mod in the mod list
- **THEN** the folded capsule has the mosaic icon, says "Unsaved combination" with a dashed border, and is named "Combination: Unsaved combination"
- **AND** its menu's rows say "Mosaic: Unsaved combination" and "Mod: " with the chosen mod's title

#### Scenario: Capsules never break
- **WHEN** the stage bar of a mosaic with long mod, collection and mosaic titles is as wide as the capsules need to shrink beside the edit button without folding
- **THEN** every capsule's icon and chevron are inside the capsule's box, and every item of the stage bar is inside the bar

#### Scenario: Folds when the capsules do not fit
- **WHEN** the stage bar of a mosaic with long mod, collection and mosaic titles is at least 480px wide but too narrow for its capsules at their minimum width
- **THEN** the left side holds one capsule with the mosaic's title, and the right side holds the messages button
- **AND** once the bar is wide enough for the capsules, it shows the mod, collection and mosaic capsules and the errors, warnings and notifications buttons again

#### Scenario: The title is readable on a phone
- **WHEN** a mosaic with a long title runs on a 360×740 viewport
- **THEN** its capsule is at least 80px wide and shows the start of the mosaic's title

### Requirement: Stage bar beside the hamburger chip
While the sidebar is hidden, the stage bar SHALL start after the hamburger chip and a gap, so the chip never covers it. The stage bar and the sidebar's first row SHALL share the same top edge and height in every sidebar state, so the hamburger button and the stage bar are one row. The frame under the stage bar SHALL keep the full width left of the chip.

#### Scenario: Bar after the chip
- **WHEN** a mod is visible on a 1280×800 viewport and the sidebar is hidden
- **THEN** the stage bar's left edge is right of the hamburger button's right edge, and the mod's frame's left edge is left of the hamburger button's right edge

#### Scenario: One row with the sidebar's heading row
- **WHEN** a mod is visible on a 1280×800 viewport and the sidebar is expanded
- **THEN** the stage bar's top edge and height are those of the sidebar's first row, within 1 pixel

#### Scenario: Folding follows the space left
- **WHEN** the sidebar is hidden and the stage bar of a mosaic with long mod, collection and mosaic titles is 660px wide after the chip
- **THEN** the mod and collection capsules show only their icons

### Requirement: Edit button
A combination sandbox SHALL have an edit button with a pencil icon, whose accessible name and tooltip say what it does:
- "Edit mosaic", for a sandbox opened from a stored mosaic;
- "Edit a copy", for one opened from any other mosaic;
- "Edit as a new mosaic", for a sandbox not opened from a mosaic, with a collection or "None".

#### Scenario: Unsaved combination
- **WHEN** a run link opens a mod with a collection
- **THEN** the stage bar has a button named "Edit as a new mosaic" between the mosaic capsule and the "More actions" button

#### Scenario: Sample mosaic
- **WHEN** a mosaic the catalog lists runs
- **THEN** the stage bar has a button named "Edit a copy"

### Requirement: Edit button on a narrow bar
The edit button SHALL be on the bar while the stage bar is at least 288px wide, its width on a 360px wide viewport. On a narrower bar, the "More actions" menu SHALL hold the same action instead, with the same name and the pencil icon (see "More actions menu").

#### Scenario: Edit button on a phone
- **WHEN** an unsaved combination runs on a 360×740 viewport
- **THEN** the edit button is at least 32px, fully inside the stage bar, and the capsule is at least 80px wide and shows the start of its title
- **AND** choosing the button with a tap opens the viewer

#### Scenario: Smaller than a phone
- **WHEN** a mosaic the catalog lists runs on a 320×640 viewport
- **THEN** the stage bar has no edit button, and the "More actions" menu holds "Edit a copy", which opens the viewer
- **AND** the page cannot scroll sideways

### Requirement: Choosing the edit button
Choosing the edit button, or its item in the "More actions" menu, SHALL open the mosaic viewer in a new sandbox, in the mode its name says (see "Mosaic viewer modes from the link" in `default-mods`), and leave the current sandbox behind it, so back returns to it.

#### Scenario: Back to the mosaic
- **WHEN** a mosaic the catalog lists runs and the user chooses "Edit a copy", then goes back
- **THEN** that mosaic runs again

### Requirement: Edit button links
The edit button SHALL open `#/run?mod=mosaic_viewer&target=<mosaic>&mode=edit` for "Edit mosaic", the same with `mode=copy` for "Edit a copy", and `#/run?mod=mosaic_viewer&mode=new&draft_mod=<mod>` for "Edit as a new mosaic", with `draft_collection=<collection>` when the sandbox has one and `draft_sites=<sites>` when it was opened with `sites`. Each address SHALL be the resolved one.

#### Scenario: Edit the combination
- **WHEN** the user chooses "Edit as a new mosaic" in the stage bar of a mod with a collection
- **THEN** the mosaic viewer runs in edit mode with `mode=new`, `draft_mod` the mod file's address and `draft_collection` the collection file's address, and nothing is stored until the user saves
- **AND** back returns to that mod
