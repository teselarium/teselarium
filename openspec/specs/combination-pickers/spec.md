# combination-pickers Specification

## Purpose

Lets the user try other combinations from the stage bar: a list per capsule to choose another mod for the same data, other data for the same mod, or another mosaic, with what fits shown first.

## Requirements

### Requirement: Each capsule opens a list
Pressing the mod, collection or mosaic capsule SHALL open its list, drawn by the app outside every mod frame, with a search field focused (see "Search"). Arrow keys SHALL move between entries, Enter SHALL choose one, and Escape SHALL close the list and give the focus back to its capsule.

#### Scenario: Search the mods
- **WHEN** the user opens the mod list of a combination sandbox and types text that only one listed mod's title holds
- **THEN** the list shows that mod and no other mod

#### Scenario: Escape
- **WHEN** the mod list is open and the user presses Escape
- **THEN** the list closes and the mod capsule has the focus

### Requirement: Mod list entries
The mod list SHALL hold the catalog's mods and the recently used mods that the catalog does not list, those marked with the ring (see "Current and tried marks"). The current mod SHALL be marked as the current entry, and SHALL be listed even when neither the catalog nor recently used holds it.

#### Scenario: Vanilla mod list
- **WHEN** a mosaic the catalog lists runs and the user opens the mod list
- **THEN** the list holds the catalog's mods, and the mosaic's mod is marked as the current entry

#### Scenario: Mod outside the catalog
- **WHEN** a run link opened a mod that the catalog does not list, with a collection, and the user opens the mod list
- **THEN** the list holds that mod, marked as the current entry

### Requirement: Collection list entries
The collection list SHALL start with a "None" row, then hold the catalog's collections and the recently used collections that the catalog does not list, those marked with the ring. The current collection, or "None" without one, SHALL be marked as the current entry. For a tile link, the first row SHALL be the tile, labeled by its decoded file name, marked as current and not selectable. The tile and "None" rows SHALL be pinned at the top, outside every sort.

#### Scenario: Collection list of a mosaic
- **WHEN** the user opens the collection list of a mosaic the catalog lists, while the catalog lists two collections
- **THEN** the list starts with "None", then holds both collections, and the mosaic's collection is marked as the current entry

#### Scenario: Tile link
- **WHEN** the tile viewer runs with a tile and the user opens the collection list
- **THEN** the first row is the tile's decoded file name, marked as current and not selectable, followed by "None" and the collections

### Requirement: Tile-match counts
Each mod entry SHALL show as its score how many tiles of the current collection or tile match that mod's tile type, as `<matching>/<total>`, without any mosaic's aliases. A mod without a tile type SHALL score `<total>/<total>`, with the tooltip "Accepts any tile: this mod has no tile type". Each collection entry SHALL show the same for the current mod and that collection. "None" and entries of an empty pairing SHALL show no score. Until a score is known, it SHALL show a spinner named "Counting", which does not turn when the user's system asks for reduced motion. A score with no matching tile SHALL be muted.

#### Scenario: Laureates without aliases
- **WHEN** a sandbox runs with a collection of `n` tiles, and the user opens the page, in the mod list, of a mod whose tile type matches those tiles only after a mosaic's aliases rename their fields
- **THEN** "Without a mosaic" shows `0/n`, since no aliases apply

#### Scenario: Mod without a tile type
- **WHEN** the catalog lists `tile_viewer` and the user opens the mod list of a sandbox with a collection of `n` tiles
- **THEN** the `tile_viewer` entry shows `n/n`, and its tooltip says "Accepts any tile: this mod has no tile type"

#### Scenario: Muted score
- **WHEN** a mod whose tile type no tile of the collection matches shows `0/n` in the mod list
- **THEN** its score is muted, and that mod stays selectable

### Requirement: Entries that cannot be loaded
A mod, collection or mosaic entry whose file cannot be loaded SHALL be listed at the end of its list with the reason, and SHALL NOT be selectable. A recently used entry in that state SHALL have a "Remove" button that drops it from recently used.

#### Scenario: Removed recent collection
- **WHEN** a recently used collection now answers HTTP 404 and the user opens the collection list
- **THEN** the entry is at the end with a message that names `404`, and pressing "Remove" takes it out of the list and of recently used

### Requirement: Mosaics of a pair are marked
A mod entry SHALL have mosaics when listed mosaics pair that mod with the current collection, or with no collection when "None" is current. A collection entry SHALL have the mosaics that pair the current mod with that collection. Pairs SHALL be compared by resolved sources. The number SHALL show in the entry's mosaic badge (see "Mosaic badge").

#### Scenario: Laureates have a mosaic with the country map
- **WHEN** a sandbox runs, with no collection, a mod that one listed mosaic pairs with a collection, and the user opens the collection list
- **THEN** that collection's entry has 1 mosaic

### Requirement: Mosaic list entries
The mosaic list SHALL hold the catalog's mosaics, the recently used mosaics that the catalog does not list, those marked with the ring, and the tried combinations (see "Tried combinations in the mosaic list"). The current mosaic SHALL be marked as the current entry.

#### Scenario: Map mosaic first
- **WHEN** a sandbox runs a mod with a collection that a listed mosaic pairs it with, another listed mosaic pairs other entries, and the user opens the mosaic list
- **THEN** the first mosaic is under "For <mod title> + <collection title>", and the other is under "Other combinations"

#### Scenario: No mosaic for the pair
- **WHEN** a run link opens a mod with a collection that no listed mosaic pairs it with, and the user opens the mosaic list
- **THEN** the "For <mod title> + <collection title>" group holds only the pinned "Unsaved combination" row

#### Scenario: Mosaic from a link
- **WHEN** a run link opened a mosaic file that the catalog does not list, and the user then opens the mosaic list of another sandbox
- **THEN** the list holds that mosaic, with the mosaic icon and the ring

### Requirement: Mosaic entries say what makes them differ
Each mosaic entry of the current pair SHALL show, under its title, its aliases as `<field> <- <names>` items, or "No aliases" when it has none. Each other mosaic and each tried combination not of the current pair SHALL show its mod's title and its collection's title, as `<mod> + <collection>`, or `+ None`.

#### Scenario: Alias summary
- **WHEN** the mosaic list shows a mosaic with two aliases for its own pair
- **THEN** its entry shows one `<field> <- <names>` item for each alias

#### Scenario: Other combination
- **WHEN** the mosaic list shows a mosaic of another pair under "Other combinations"
- **THEN** its entry shows `<mod title> + <collection title>` of that mosaic

### Requirement: Choosing a mod
Choosing another mod without mosaics, or the "Without a mosaic" option of its page, SHALL open that mod with the current collection or tile (see "Open a combination" in `mod-stage`). From a sandbox opened from a mosaic, the link SHALL keep that mosaic as `sites`. From a sandbox with `sites`, it SHALL keep `sites`. The link's other params SHALL be dropped. Choosing the current mod SHALL close the list and open nothing.

#### Scenario: Book List on the laureates' map data
- **WHEN** the user chooses another mod without mosaics in the mod list of a mosaic the catalog lists
- **THEN** a sandbox runs that mod with the mosaic's collection, from a run link whose `sites` is the mosaic file's address, and with no `mosaic`

### Requirement: Choosing a collection
Choosing another collection without mosaics, or "None", or the "Without a mosaic" option of a collection's page, SHALL open the current mod with it, without `tile` and without `sites`. The link's other params SHALL be kept. Choosing the current collection SHALL close the list and open nothing.

#### Scenario: Other collection for the same mod
- **WHEN** a sandbox runs a mod with `sites` and the user chooses another collection without mosaics
- **THEN** a sandbox runs that mod with the chosen collection, from a run link with no `sites`

#### Scenario: None
- **WHEN** the user chooses "None" in the collection list of a sandbox with a collection
- **THEN** a sandbox runs the same mod without a collection

### Requirement: Choosing a mosaic
Choosing another mosaic, in the mosaic list or on a page, SHALL open that mosaic's run link, with no other params. Choosing the current mosaic SHALL close the list and open nothing.

#### Scenario: Other combination
- **WHEN** the user chooses, in the mosaic list of a mosaic, another mosaic of another pair
- **THEN** a sandbox runs that mosaic, and the stage bar's capsules show its mod's, its collection's and its own titles

#### Scenario: From a page
- **WHEN** the user chooses a mosaic on its mod's page in the mod list of a sandbox of another mod
- **THEN** a sandbox runs that mosaic

### Requirement: Counts are kept for the page
A score SHALL be measured once per mod and collection, mod and tile, or mosaic, and kept until the app page is closed. "Reload tiles" SHALL drop the scores of the reloaded collection or tile, those of its mosaics too. Measuring SHALL request each listed mod's mod file and tile type file, and the collection's file and tiles, but no entrypoint or library, and SHALL show nothing to the user. A mod without a tile type SHALL be scored from the collection's file, without loading its tiles.

#### Scenario: Second opening
- **WHEN** the user opens the mod list, closes it and opens it again
- **THEN** no file is requested again for scores already known

#### Scenario: Mod without a tile type
- **WHEN** only `tile_viewer` is scored on a collection
- **THEN** no tile file of the collection is requested

### Requirement: Four columns
Every row of the three lists SHALL have four columns, in order: a mark column (see "Current and tried marks"), the title with its details lines, a mosaic badge column and a score column. The mark, badge and score columns SHALL keep one width in every row of a list, so each column lines up whatever a row holds. No other badge SHALL follow a title.

#### Scenario: Columns line up
- **WHEN** the mod list shows a mod that is current and has one mosaic, and a mod with neither
- **THEN** the titles of both rows start at the same place, and so do their scores

### Requirement: Current and tried marks
The current entry SHALL be marked with a filled dot. An entry tried recently and not saved in the app (see "What is recorded" in `recently-used`) SHALL be marked with a ring. The current mark SHALL win when an entry is both. Each mark SHALL have a tooltip and an accessible text, "Current" or "Tried recently, not saved in the app", and the current row SHALL be marked as current to assistive technologies.

#### Scenario: Current mod
- **WHEN** a mosaic the catalog lists runs and the user opens the mod list
- **THEN** the mosaic's mod has the filled dot, whose accessible text is "Current", and the other mods have no mark

#### Scenario: Mod from a link
- **WHEN** the user opened a run link with a mod outside the catalog and a collection, then opened a mosaic the catalog lists, and opens the mod list
- **THEN** that mod is listed with the ring, whose accessible text is "Tried recently, not saved in the app"

### Requirement: Mosaic badge
In the mod and collection lists, an entry with mosaics (see "Mosaics of a pair are marked") SHALL show the mosaic icon and their number in the badge column, whose accessible name and tooltip are `1 mosaic` or `<n> mosaics`. In the mosaic list, each mosaic SHALL show the mosaic icon alone, named "Mosaic", and an unsaved combination SHALL show none.

#### Scenario: Badge in the collection list
- **WHEN** a sandbox runs, with no collection, a mod that one listed mosaic pairs with a collection, and the user opens the collection list
- **THEN** that collection's entry shows the mosaic icon and `1`, named `1 mosaic`

#### Scenario: Badge in the mosaic list
- **WHEN** the user opens the mosaic list of an unsaved combination
- **THEN** each listed mosaic shows the mosaic icon without a number, and the "Unsaved combination" row shows no icon

### Requirement: Default order
Sorted by "Mosaics first", the mod and collection lists SHALL show the entries with mosaics first, then the others, each group by title A-Z, ignoring letter case. Sorted by "This pair first", the mosaic list SHALL show the current pair's entries under "For <mod title> + <collection title>" (or "+ None"), then the others under "Other combinations", each group by title A-Z after the pinned row. These are the lists' default sorts.

#### Scenario: Mod with a mosaic first
- **WHEN** a sandbox runs with a collection, the catalog lists one mod that a mosaic pairs with that collection and two mods that no mosaic does, and the user opens the mod list
- **THEN** the list holds the mod with a mosaic, then the two others by title A-Z

### Requirement: Sort choices
Each list SHALL have a sort button after its search field, behind a divider, named "Sort", whose menu offers one choice at a time. The mod and collection lists SHALL offer "Mosaics first", "Name", "Match ratio" and "Matching tiles". The mosaic list SHALL offer "This pair first", "Name", "Match ratio" and "Matching tiles". "Name", "Match ratio" and "Matching tiles" SHALL show the entries in one group with no heading.

#### Scenario: Sort by name
- **WHEN** the user chooses "Name" in the mod list's sort menu
- **THEN** the list holds every mod in one group, by title A-Z

#### Scenario: Keyboard
- **WHEN** the mod list is open, the user moves the focus to the sort button and presses Enter, then Escape
- **THEN** the sort menu opens, then closes with the focus back on the sort button, and the mod list stays open

### Requirement: Comparing scores
"Match ratio" SHALL order entries by `matching / total`, highest first, then by matching tiles, most first, then by title A-Z. "Matching tiles" SHALL order them by matching tiles, most first, then by `matching / total`, then by title A-Z. Equal ratios SHALL compare exactly, so `12/17` and `24/34` are equal. Entries with no score known yet, and entries with no score, SHALL come last, by title A-Z.

#### Scenario: Ratio, then tiles
- **WHEN** the mosaic list is sorted by "Match ratio" and three entries score `5/10`, `50/100` and `9/10`
- **THEN** they are in the order `9/10`, `50/100`, `5/10`

#### Scenario: Tiles first
- **WHEN** the same entries are sorted by "Matching tiles"
- **THEN** they are in the order `50/100`, `9/10`, `5/10`

#### Scenario: Equal ratios by name
- **WHEN** a mod whose tile type every tile matches and a mod without a tile type both score `n/n` in a list sorted by "Match ratio"
- **THEN** they are ordered by title A-Z

### Requirement: Filter choices
Each list SHALL have a filter button after its sort button, named "Filter", whose menu offers choices that can be checked together, and the list SHALL show only the entries that meet every checked choice. The mod and collection lists SHALL offer "Compatible only", "Has mosaics" and "Unsaved". The mosaic list SHALL offer "This pair only", "Same mod", "Same collection", "Compatible only" and "Unsaved". While a choice is checked, the filter button SHALL be shown pressed.

#### Scenario: Compatible only
- **WHEN** a sandbox runs with a collection, a listed mod whose tile type no tile matches scores `0/n`, and the user checks "Compatible only" in the mod list's filter menu
- **THEN** the list does not hold that mod

#### Scenario: Same mod
- **WHEN** the default mosaics are listed, a mosaic runs whose mod has a default mosaic, and the user checks "Same mod" in the mosaic list
- **THEN** the list holds the running mosaic and that mod's default mosaic, and no mosaic of another mod

### Requirement: What the filters keep
"Compatible only" SHALL keep the entries whose score has a matching tile, those with no score known yet and those with no score. "Has mosaics" SHALL keep the entries with mosaics. "Unsaved" SHALL keep the entries marked with the ring. "This pair only" SHALL keep the current pair's mosaics. "Same mod" and "Same collection" SHALL keep the mosaics that name the current mod, or the current collection or none when "None" is current. Rows pinned at the top SHALL be kept by every filter.

#### Scenario: Counting rows are kept
- **WHEN** "Compatible only" is checked and an entry's score is still counting
- **THEN** the entry is listed until its score shows no matching tile

#### Scenario: None stays
- **WHEN** the user checks "Has mosaics" in the collection list of a sandbox of a mod the catalog lists
- **THEN** the list still starts with "None"

### Requirement: Choices kept for the page
Each list SHALL keep its sort and filter choices until the app page is reloaded, also for other sandboxes. A reload SHALL bring back the default sort and no filter.

#### Scenario: Kept for another sandbox
- **WHEN** the user sorts the mod list by "Name", chooses another mod without mosaics, and opens the mod list of the new sandbox
- **THEN** the list is sorted by "Name"

#### Scenario: Reload
- **WHEN** the user sorts the mod list by "Name" and reloads the app page
- **THEN** the mod list is sorted by "Mosaics first"

### Requirement: Rows settle, then stay
While a list is settling, its rows SHALL be sorted again as titles, mosaics and scores become known, at most every 300ms. The list SHALL stop settling when the pointer moves inside it or an arrow key is pressed in it. Once it stopped, a title or score becoming known SHALL show in its row without moving any row.

#### Scenario: Score arrives while settling
- **WHEN** the user opens the mod list sorted by "Match ratio" before any score is known, and does not touch the list
- **THEN** each mod moves to its place as its score arrives

#### Scenario: Score arrives after the pointer moved
- **WHEN** the user opens the same list and moves the pointer over it before the scores arrive
- **THEN** each score shows in its row and no row moves

### Requirement: Rows are sorted again
A list SHALL be sorted again with what is known, and settle again, when it opens, when the user goes back from a page or from the details page to the main list, when the search text changes and when the user chooses a sort, also the one already chosen.

#### Scenario: Back from a page
- **WHEN** the pointer stopped the mod list, scores arrived since, and the user opens a mod's page and goes back
- **THEN** the main list is sorted with those scores, and that mod is highlighted and in view

#### Scenario: Back from the details page
- **WHEN** the pointer stopped the mod list, scores arrived since, and the user opens the details page and goes back
- **THEN** the main list is sorted with those scores, and the row highlighted before is highlighted and in view

### Requirement: Opening highlights the current entry
When a list opens, its highlighted row SHALL be the current entry, scrolled into view. When the current entry cannot be chosen, as the tile of a tile link, the next row that can be chosen SHALL be highlighted. When the list shows no current entry, as when a filter hides it, the first row SHALL be highlighted. Typing in the search field SHALL highlight the first row that matches.

#### Scenario: Current mod highlighted
- **WHEN** a sandbox runs, with a collection, a mod that no mosaic pairs with it, and the user opens the mod list
- **THEN** the current mod is highlighted, although the mods with mosaics come first

#### Scenario: Tile link
- **WHEN** the tile viewer runs with a tile and the user opens the collection list
- **THEN** "None" is highlighted

#### Scenario: Current entry filtered out
- **WHEN** "Unsaved" is checked in the mod list's filter menu and the current mod is in the catalog, and the user opens the mod list again
- **THEN** the first row is highlighted

#### Scenario: Typing
- **WHEN** the mod list is open with the current mod highlighted and the user types text that another mod's title holds
- **THEN** the first row that matches is highlighted

### Requirement: Rows with mosaics open a page
In the mod and collection lists, choosing an entry with mosaics, with a click or Enter, SHALL open its page in place of the main list instead of opening a combination. The page SHALL start with a "Back" row named after the entry, then its options (see "Page options"). "Back", and Backspace in an empty search field, SHALL return to the main list. An entry without mosaics SHALL be chosen directly.

#### Scenario: Open Country Map's page
- **WHEN** the user chooses, in the mod list of a sandbox with a collection, a mod that one mosaic pairs with that collection
- **THEN** the list shows "Back" named after that mod, then the mosaic, then "Without a mosaic", and no sandbox was opened

#### Scenario: Entry without mosaics
- **WHEN** the user chooses a mod without mosaics in the same list
- **THEN** a sandbox runs that mod with the collection

### Requirement: Page options
A page SHALL list its entry's mosaics sorted by "Match ratio", each with the mosaic icon and its score with aliases, then "Without a mosaic", with the entry's score without aliases and no icon. Choosing a mosaic SHALL be choosing it in the mosaic list. Choosing "Without a mosaic" SHALL be choosing the entry. When the page's entry is the current one and the sandbox is opened from a mosaic, the page SHALL NOT list "Without a mosaic".

#### Scenario: Scores of the options
- **WHEN** the user opens the page, in the mod list of a sandbox with a collection of `n` tiles, of a mod whose tile type matches those tiles only after its mosaic's aliases rename their fields
- **THEN** the mosaic shows `n/n` and "Without a mosaic" shows `0/n`

#### Scenario: Without a mosaic
- **WHEN** the user chooses "Without a mosaic" on that page
- **THEN** a sandbox runs that mod with the collection, with no `mosaic`

#### Scenario: Current mosaic's page
- **WHEN** a mosaic runs and the user opens its mod's page in the mod list
- **THEN** the page lists the mosaic marked current, and no "Without a mosaic"

### Requirement: An entry's best score
An entry with mosaics SHALL show, in the main list, the best score among the options its page would show for the current search, as "Match ratio" orders them, and SHALL sort and filter by it. Until every one of those options has its score, it SHALL show the loading mark.

#### Scenario: Best of the options
- **WHEN** a sandbox runs with a collection of `n` tiles, and the user opens the mod list, which holds a mod whose tile type matches those tiles only after its mosaic's aliases rename their fields
- **THEN** that mod shows `n/n`, its mosaic's score, and not `0/n`

### Requirement: Search
Typing in the search field SHALL show only the entries whose title holds the typed text, ignoring letter case, and, in the mod and collection lists, the entries with a mosaic whose title holds it. In the mosaic list, an unsaved combination SHALL be found by its mod's and collection's titles. While the search field has text, the rows pinned at the top SHALL be hidden. Each page SHALL be searched the same way, "Without a mosaic" being found by its entry's title.

#### Scenario: Search the mods
- **WHEN** the user opens the mod list of a combination sandbox and types text that only one listed mod's title holds
- **THEN** the list shows that mod and no other mod

#### Scenario: None hidden
- **WHEN** the user opens the collection list and types text that a collection's title holds
- **THEN** the list does not show "None"

### Requirement: Entries found through their mosaics
An entry shown only because some of its mosaics match the search SHALL show, in its badge, the number of matching mosaics, named "<m> of <n> mosaics match", and, under its title, the first matching mosaic's title with the mosaic icon, followed by "+<k> more" for the others. Its page SHALL open with the same search text, so it lists only the matching mosaics, and not "Without a mosaic". Back SHALL bring back the main list's search text.

#### Scenario: Found by its mosaic
- **WHEN** the user types, in the mod list of a sandbox with a collection, text that only one mosaic's title holds, and that mosaic pairs a mod with the collection
- **THEN** the list shows that mod with the mosaic's title under its title, and its badge is named `1 of 1 mosaics match`

#### Scenario: Page with the search
- **WHEN** the user then chooses that mod
- **THEN** the page's search field holds the typed text, and the page lists the mosaic and no "Without a mosaic"

#### Scenario: Found by its own title
- **WHEN** the user types text that the mod's own title holds in the same list and chooses that mod
- **THEN** the page's search field is empty, and the page lists the mosaic and "Without a mosaic"

### Requirement: Tried combinations in the mosaic list
The mosaic list SHALL also hold the recently used combinations (see `recently-used`), each titled "Unsaved combination", with its `<mod> + <collection>` under its title, the ring, no mosaic icon and its score without aliases. When the sandbox is not opened from a mosaic, the mosaic list SHALL start with its own pair as a pinned "Unsaved combination" row, marked current, also when no file of it is recently used.

#### Scenario: Current unsaved pair
- **WHEN** a run link opens, with a collection of `n` tiles, a mod whose tile type no tile matches, and the user opens the mosaic list
- **THEN** the first row is "Unsaved combination", marked current, with `<mod title> + <collection title>` and `0/n`

#### Scenario: Tried pair
- **WHEN** the user tried a mod with a collection that no mosaic pairs it with, then opened a mosaic, and opens the mosaic list
- **THEN** the list holds an "Unsaved combination" with `<mod title> + <collection title>` of the tried pair and the ring

### Requirement: Choosing a tried combination
Choosing a tried combination SHALL open its mod with its collection (see "Open a combination" in `mod-stage`), with no `mosaic`, no `sites` and no other params. Choosing the current pinned row SHALL close the list and open nothing.

#### Scenario: Back to a tried pair
- **WHEN** the user chooses a tried "Unsaved combination"
- **THEN** a sandbox runs its mod with its collection, from a run link with no `sites`

### Requirement: Scores with aliases
A mosaic's score SHALL count the tiles of its collection that match its mod's tile type after the mosaic's aliases rename their fields, as the mod receives them when the mosaic runs. Scores of mod and collection entries, of "Without a mosaic" and of unsaved combinations SHALL count without aliases.

#### Scenario: Laureates on the map
- **WHEN** the user opens the mosaic list of any combination sandbox, and a listed mosaic's `n` tiles match its mod's tile type only after its aliases rename their fields
- **THEN** that mosaic shows `n/n`

### Requirement: Measured ahead
When a combination sandbox is shown and its mod file is loaded, the app SHALL load the files that give the lists' titles and mosaics, but no tile. When the pointer rests on a capsule or the keyboard focuses it, and when its list opens, the app SHALL start measuring the scores that list shows. The stage bar's measures SHALL make at most 6 requests at a time, all lists together.

#### Scenario: Refused link
- **WHEN** the app is opened at a run link with both a `collection` and a `tile`
- **THEN** no file of the lists is requested, since the mod file is not loaded and the link requests no file (see `mod-stage`)

#### Scenario: Hovering the mod capsule
- **WHEN** a sandbox runs a mod with a collection and the pointer rests on the mod capsule
- **THEN** the tile type files of the listed mods are requested, before the mod list is opened

#### Scenario: Opened after hovering
- **WHEN** the pointer rested on the mod capsule until the scores were measured, and the user opens the mod list
- **THEN** every mod shows its score at once, with no loading mark

#### Scenario: Hovering the mosaic capsule
- **WHEN** the pointer rests on the mosaic capsule
- **THEN** the scores of the listed mosaics are measured, loading each mosaic's collection tiles once

### Requirement: Highlighted rows stay readable
In the mod, collection and mosaic lists, the row the pointer or the keyboard highlights SHALL draw all its text, including its secondary text (details, aliases, the score and the muted score), in the accent's foreground color on the accent background. That pair meets 4.5:1 in both color schemes (see `theme`, "Token contrast"). Rows that are not highlighted SHALL keep their colors.

#### Scenario: Aliases of a highlighted mosaic
- **WHEN** the mosaic list of a mosaic with aliases is open in the light color scheme and the row of that mosaic is highlighted
- **THEN** its alias items have the computed color of `--tes-accent-foreground`, and a contrast of at least 4.5:1 with the row's background

#### Scenario: Dark color scheme
- **WHEN** the same row is highlighted in the dark color scheme
- **THEN** its aliases have a contrast of at least 4.5:1 with the row's background

### Requirement: Details button
Each list SHALL have a button after its filter button, behind a divider, named "Details", with the tooltip "Details". Pressing it SHALL show the list's details page (see "Details page") in place of the rows, and while that page is shown the button SHALL be shown pressed, as the filter button is, and pressing it again SHALL go back.

#### Scenario: Open the details
- **WHEN** the user opens the mosaic list of a mosaic and presses "Details"
- **THEN** the list shows the details page, and the "Details" button is shown pressed

#### Scenario: Press again
- **WHEN** the details page of the mod list is shown and the user presses "Details"
- **THEN** the main list is shown, and the "Details" button is not pressed

#### Scenario: Pressed in both color schemes
- **WHEN** the details page is shown, in the light and in the dark color scheme
- **THEN** the "Details" button has the accent background and the accent foreground, as a pressed filter button has, which meet 4.5:1 in both schemes (see `theme`, "Token contrast")

#### Scenario: Toolbar on a phone
- **WHEN** the user opens the mod list on a 360×740 viewport
- **THEN** the search field, the sort, filter and "Details" buttons are on one row, inside the list

### Requirement: Details page
The details page SHALL start with a "Back" row, highlighted, then hold the current entry's details (see "Details of each list") as text the user can select, each as a term and its value. Addresses SHALL be shown resolved against the app's address.

#### Scenario: Back row first
- **WHEN** the user opens the mod list and presses "Details"
- **THEN** the page starts with a "Back" row, which is highlighted

#### Scenario: Values wrap on a phone
- **WHEN** the user opens the details page of the mosaic list on a 360×740 viewport
- **THEN** the run link wraps inside the list, and the list does not scroll sideways

### Requirement: Details of each list
The mod list's details page SHALL hold "Mod" and the mod's address, then "Version" once its file is loaded. The collection list's SHALL hold "Collection" and its address, "Tile" and the tile's address for a tile link, or "Collection" and "None". The mosaic list's SHALL hold "Mosaic" and the mosaic file's address, or "Unsaved combination", then "Run link" and the app's full address with the sandbox's run link as its hash.

#### Scenario: Mosaic details
- **WHEN** the user opens the details page of the mosaic list of a mosaic, with the app at `https://example.org/`
- **THEN** the page shows "Mosaic" with the mosaic file's address, and "Run link" with `https://example.org/` followed by the sandbox's run link hash

#### Scenario: Mod details
- **WHEN** a mod runs and the user opens the details page of the mod list
- **THEN** the page shows "Mod" with the mod file's address, and "Version" with the version its mod file declares

#### Scenario: No collection
- **WHEN** a sandbox runs a mod without a collection and the user opens the details page of the collection list
- **THEN** the page shows "Collection" with "None"

### Requirement: Leaving the details page
"Back", Backspace in an empty search field and the "Details" button SHALL go back to what the list showed before the details page, the main list or an entry's page, with its search text and its highlighted row. Typing in the search field SHALL also go back, with the typed text as the search. Choosing a sort or checking a filter SHALL go back too. Escape SHALL close the list, and the list SHALL open again on its main list.

#### Scenario: Back
- **WHEN** the user highlights a mod in the mod list, opens the details page and chooses "Back"
- **THEN** the main list is shown with that mod highlighted

#### Scenario: Typing
- **WHEN** the details page of the mod list is shown and the user types text that only one listed mod's title holds
- **THEN** the main list shows that mod and no other mod

#### Scenario: From an entry's page
- **WHEN** the user opens a mod's page in the mod list, then the details page, then presses Backspace with the search field empty
- **THEN** that mod's page is shown again

#### Scenario: Opened again
- **WHEN** the user closes the mod list with Escape while its details page is shown, and opens it again
- **THEN** the list shows its main list

### Requirement: Copy and open buttons
Each detail whose value is an `http:` or `https:` address SHALL have, after its value, a "Copy" button named after the term and an "Open" link named after the term and where it goes (see "Opening a detail"). A detail whose viewer is switched off SHALL have no "Open" link. Other values, such as the version, "None", "Unsaved combination" or a local file's address, SHALL have neither.

#### Scenario: Names
- **WHEN** the user opens the details pages of the mod, collection and mosaic lists of a mosaic
- **THEN** the controls are "Copy mod" and "Open mod in the mod viewer", "Copy collection" and "Open collection in the collection viewer", "Copy mosaic" and "Open mosaic in the mosaic viewer", and "Copy run link" and "Open run link in a new tab"

#### Scenario: No buttons
- **WHEN** the user opens the details page of an unsaved combination's mosaic list, and of the mod list
- **THEN** "Unsaved combination" and the version have no "Copy" button and no "Open" link

#### Scenario: Not a web address
- **WHEN** the current mod was opened from a local file and the user opens the details page of the mod list
- **THEN** the mod's address has no "Copy" button and no "Open" link

#### Scenario: Viewer switched off
- **WHEN** the instance switches off `mosaic_viewer` and the user opens the details page of the mosaic list of a mosaic
- **THEN** "Mosaic" has a "Copy mosaic" button and no "Open" link, and "Run link" keeps "Open run link in a new tab"

### Requirement: Copying a detail
A "Copy" button SHALL put its value on the clipboard and show "Copied" at the button for a moment, or "Cannot copy" when the clipboard refuses, also announced to assistive technologies.

#### Scenario: Copy the run link
- **WHEN** the user presses "Copy run link" on the mosaic list's details page
- **THEN** the clipboard holds the run link's full address, and "Copied" shows at the button

#### Scenario: Copy refused
- **WHEN** the user presses "Copy mod" and the clipboard refuses the text
- **THEN** "Cannot copy" shows at the button

### Requirement: Opening a detail
An "Open" link SHALL open, in a new tab, its kind's viewer showing the detail's address (the mod viewer and the collection viewer and the mosaic viewer with it as `target`, the tile viewer with it as `tile`), or, for the run link, the run link itself, without giving that tab the app's window or the app's address. "Copy" SHALL still copy the detail's own address.

#### Scenario: Open the mosaic in its viewer
- **WHEN** the user follows "Open mosaic in the mosaic viewer" on the mosaic list's details page of a mosaic
- **THEN** a new tab opens `#/run?mod=mosaic_viewer&target=` followed by the mosaic file's address, with no opener and no referrer, and shows the mosaic viewer for that mosaic

#### Scenario: Open the run link
- **WHEN** the user follows "Open run link in a new tab" on the mosaic list's details page
- **THEN** a new tab opens the run link's full address, with no opener and no referrer

### Requirement: Details buttons are easy to tap
The "Details" button and each "Copy" button and "Open" link SHALL be at least 32px wide and tall.

#### Scenario: Buttons on a phone
- **WHEN** the user opens the details page of the mosaic list on a 360×740 viewport
- **THEN** "Copy run link" and "Open run link in a new tab" are each at least 32px wide and tall
