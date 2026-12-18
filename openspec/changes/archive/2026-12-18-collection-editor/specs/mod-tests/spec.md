# Spec Delta

## MODIFIED Requirements

### Requirement: Scripted answers
`answer(method, value)` SHALL queue the answer to the next request for `method`, which SHALL be `links.open`, `files.save`, `ui.confirm`, `players.open`, `userCatalog.import`, `userCatalog.update`, `userCatalog.add`, `userCatalog.export`, `userCatalog.remove`, `userCatalog.history` or `userCatalog.exportFolder` with a boolean value, `userCatalog.save` with a mosaic or collection address or `null`, `mods.open` or `mosaics.open` with `null`, or `catalog.list` with a catalog (see "Scripted catalog"). The request SHALL resolve with the queued value without any dialog. A `mods.open` or `mosaics.open` answered this way SHALL NOT open anything, and a `userCatalog.*` request answered this way SHALL NOT change the user catalog. Requests without a queued answer SHALL be answered as in the mount check, and `mods.check` and `mosaics.check`, which cannot be answered, SHALL be answered with error code `-32002`. In cases, no request that needs the user SHALL be a finding, answered or not.

#### Scenario: Confirm answered yes
- **WHEN** a case calls `answer("ui.confirm", true)` and the mod then sends `ui.confirm`
- **THEN** the request resolves with `true`, no dialog is shown, and the report has no finding about `ui.confirm`

#### Scenario: No answer queued
- **WHEN** the mod sends `ui.confirm` in a case that queued no answer
- **THEN** the request resolves with `false`

#### Scenario: Wrong answer type
- **WHEN** a case calls `answer("ui.confirm", "yes")`
- **THEN** the call throws an error that says the answer to `ui.confirm` must be a boolean

#### Scenario: Player answered
- **WHEN** a case calls `answer("players.open", true)` and the mod then sends `players.open` with a player address of its tiles
- **THEN** the request resolves with `true`, no dialog is shown and nothing is requested from the player's site

#### Scenario: Mosaic open answered
- **WHEN** a case calls `answer("mosaics.open", null)` and the mod then sends `mosaics.open` for a fixture mosaic
- **THEN** the request resolves with `null`, nothing is opened, and the case's `requests` holds the `mosaics.open` with its `mosaic`

#### Scenario: Mosaic check in a case
- **WHEN** the mod sends `mosaics.check` in a case
- **THEN** the request is answered with error code `-32002`, nothing is checked, and the report has no finding about `mosaics.check`

#### Scenario: Import answered
- **WHEN** a case calls `answer("userCatalog.import", true)` and the mod then sends `userCatalog.import`
- **THEN** the request resolves with `true`, no dialog is shown, the user catalog is unchanged, and the case's `requests` holds the `userCatalog.import`

#### Scenario: Unanswered removal
- **WHEN** the mod sends `userCatalog.remove` for a fixture mosaic in a case that queued no answer
- **THEN** the request resolves with `false`, and the user catalog is unchanged

#### Scenario: Save answered
- **WHEN** a case calls `answer("userCatalog.save", "teselarium-browser:///fixture/laureates_my_way.yaml")` and the mod then sends `userCatalog.save` with a draft
- **THEN** the request resolves with that address, no dialog is shown, nothing is saved, and the case's `requests` holds the `userCatalog.save` with its `content`

#### Scenario: Wrong save answer
- **WHEN** a case calls `answer("userCatalog.save", true)`
- **THEN** the call throws an error that says the answer to `userCatalog.save` must be an address or `null`

