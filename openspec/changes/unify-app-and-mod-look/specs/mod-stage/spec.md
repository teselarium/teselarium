# Spec Delta

## MODIFIED Requirements

### Requirement: Open a mosaic from a run link
The app SHALL open a mosaic for the address hash `#/run` with the query parameter `mosaic` (a mosaic reference) and any other parameters, which the mod receives in its context. The app SHALL load the mosaic file, then open its mod with its collection as a run link with that `mod` and `collection` would, in a new sandbox that becomes the visible one. Relative references in the link SHALL be resolved against the app's address.

#### Scenario: Mosaic run link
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
- **WHEN** a mosaic names a mod with `api: "^1.0.0"`
- **THEN** the app asks the mod API question before starting the mod, as for a run link to that mod
