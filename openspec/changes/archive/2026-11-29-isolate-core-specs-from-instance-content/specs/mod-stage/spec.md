# Spec Delta

## MODIFIED Requirements

### Requirement: Pages in the history
Showing a page SHALL give it a history entry in the same history as the sandboxes. Back and forward SHALL move between pages and sandboxes, showing each sandbox in the state it was left in. Reloading the app page on a page's entry SHALL show that page. Opening a link or a section after going back SHALL drop the forward entries, pages included, and close every sandbox that no remaining entry points to.

#### Scenario: Back from a page to a mod
- **WHEN** a mod sets a value in its frame's memory, the user opens Settings and presses the browser's back button
- **THEN** the mod is visible again, its frame was not reloaded and the value is still in its memory

#### Scenario: Forward to a page
- **WHEN** the user went back from Settings to a mod and presses the browser's forward button
- **THEN** the Settings page is shown

#### Scenario: Reload on a page
- **WHEN** the user opened About and the app page is reloaded
- **THEN** the About page is shown, and the browser's back button shows what was shown before About

#### Scenario: New section after going back
- **WHEN** the user opened a mod through a link, then Settings, went back twice to Home, and opens Mods
- **THEN** that mod's frame is removed

### Requirement: Open a mosaic from a run link
The app SHALL open a mosaic for the address hash `#/run` with the query parameter `mosaic` (a mosaic reference) and any other parameters, which the mod receives in its context. The app SHALL load the mosaic file, then open its mod with its collection as a run link with that `mod` and `collection` would, in a new sandbox that becomes the visible one. Relative references in the link SHALL be resolved against the app's address.

#### Scenario: Laureates on the map
- **WHEN** the app is opened at `#/run?mosaic=./mosaics/notes.yaml`, whose mosaic names a mod and a collection
- **THEN** that mod runs in a new visible sandbox with that collection
- **AND** the address is still a run link whose only field is that `mosaic`

#### Scenario: Link parameters reach the mod
- **WHEN** the app is opened at `#/run?mosaic=./mosaics/notes.yaml&from=x`
- **THEN** the mod's context `params` is `{ "from": "x" }`

#### Scenario: Mosaic of a switched-off mod
- **WHEN** a mosaic names `mod_viewer`, `mod_viewer` is switched off, and the app is opened at a run link to that mosaic
- **THEN** the sandbox shows the error that says `mod_viewer` is switched off, and no file of `mod_viewer` is requested

#### Scenario: Mosaic of a mod for another API
- **WHEN** a mosaic names a mod with `api: "^0.3.0"`
- **THEN** the app asks the mod API question before starting the mod, as for a run link to that mod

### Requirement: A mosaic link has no mod, collection or tile
A run link with a non-empty `mosaic` SHALL NOT also have a non-empty `mod`, `collection`, `tile` or `sites`. Such a link SHALL open a sandbox that shows an error saying that a link to a mosaic cannot also have a mod, a collection, a tile or sites. It SHALL request no file and SHALL NOT start a mod frame.

#### Scenario: Mosaic and mod
- **WHEN** the app is opened at `#/run?mosaic=./mosaics/notes.yaml&mod=mod_viewer`
- **THEN** the stage shows an error that says a link to a mosaic cannot also have a mod, a collection, a tile or sites
- **AND** no file is requested and no mod frame is shown

#### Scenario: Mosaic and collection
- **WHEN** the app is opened at a run link with both a `mosaic` and a `collection`
- **THEN** the stage shows the same error and requests no file

#### Scenario: Mosaic and sites
- **WHEN** the app is opened at a run link with both a `mosaic` and a `sites`
- **THEN** the stage shows the same error and requests no file

### Requirement: Reload the tiles of a mosaic
For a sandbox opened from a mosaic with a collection, "Reload tiles" SHALL load the collection again, rename the reloaded tiles with the mosaic's aliases and validate them against the mod's tile type, as at the start. The mosaic file SHALL NOT be requested again: the mod's config, the aliases and the grants SHALL stay those of the start.

#### Scenario: Reloaded laureates keep their aliases
- **WHEN** a mod was opened from a mosaic whose aliases make each of the `n` tiles of its collection match the mod's tile type, and the user presses "Reload tiles"
- **THEN** the mod receives `tiles.changed` with the `n` tiles, each with the fields the aliases rename
- **AND** the mosaic file is not requested again

### Requirement: Sites of a mosaic in a run link
The app SHALL accept `sites` in a run link with `mod`: a mosaic reference, resolved against the app's address. Before the mod's frame starts, the app SHALL load that mosaic file and grant its `show` lines to the sandbox (see `mod-sandbox`), and nothing else of it: its mod, collection, config and aliases SHALL NOT be used, and the mount context's `mosaic` SHALL be `null`. `sites` SHALL NOT be in the mod's `params`.

#### Scenario: Covers kept for another mod
- **WHEN** the app is opened at `#/run?mod=./mods/notes&collection=./tiles/notes&sites=./mosaics/covers.yaml`, where `covers.yaml` pairs another mod and declares `show` for `https://covers.example.net`
- **THEN** the notes mod runs with that collection, images from `https://covers.example.net` load, the mount context's `mosaic` is `null`, and its `params` is `{}`

#### Scenario: Shared link after a reload
- **WHEN** the user copies the link of a sandbox with `sites` and opens it in a new page
- **THEN** the mod runs with the same collection and the same granted lines

### Requirement: Open a combination
Choosing an entry in a stage bar list, or "Stop using these sites", SHALL open the chosen run link in a new sandbox that becomes visible, takes the visible sandbox's opener and section, and gets a new history entry with that run link. The previous sandbox SHALL then be closed and its mod stopped. Forward entries SHALL be dropped as for any opened link.

#### Scenario: Back to the previous combination
- **WHEN** the user chose another mod in the mod list of a mosaic and presses the browser's back button
- **THEN** the mosaic runs again, in a new sandbox, and the chosen mod's sandbox is still open behind the forward entry

#### Scenario: Close after a swap
- **WHEN** the mosaic explorer opened a mosaic, the user chose another mod in the stage bar, and presses ×
- **THEN** the mosaic explorer is visible in the state it was left in

#### Scenario: Section after a swap
- **WHEN** the user swapped the mod of a mosaic opened from Mosaics, then opens Home and Mosaics again
- **THEN** the swapped sandbox is visible and the Mosaics item is the current one

### Requirement: A home mod is not replaced by a combination
When the visible sandbox is the home mod shown at `#/`, choosing an entry in a stage bar list SHALL open the chosen run link as a followed link does: in a new sandbox whose opener is the home mod, with a new history entry. The home mod SHALL keep running.

#### Scenario: Swap from a home mod
- **WHEN** an instantiation's Home targets a mod with a collection, and the user chooses another mod in its mod list
- **THEN** that mod is the visible mod, and closing it shows the home mod again
