# Spec Delta

## MODIFIED Requirements

### Requirement: Provenance
Each entry SHALL keep its provenance. A stored entry keeps the picked folder's name, or `null` for a single file, its path inside that folder or its file name, when it was first imported or saved, when it was last updated, whether it changed since export (see "Changed since export"), and, for a copy, the address it was copied from. A remote entry keeps when it was added. Times SHALL be ISO 8601 strings in UTC. Mods read it as `provenance` (see `mod-engine-api`).

#### Scenario: Imported from a folder
- **WHEN** the user imports the folder `my-mosaics`, which holds `maps/nobel_map.yaml`
- **THEN** the entry's provenance has the folder `my-mosaics`, the path `maps/nobel_map.yaml` and its import time, no update time, not changed since export, and no copy address

#### Scenario: Updated
- **WHEN** the user updates that entry from a changed file
- **THEN** its provenance keeps the import time and has the update time

#### Scenario: Copy
- **WHEN** the user saves a copy of a mosaic the instance catalog lists
- **THEN** the new entry's provenance has no folder, its file name as path, changed since export, and that mosaic's address as the copy address

### Requirement: Update one entry
`userCatalog.update` with `{ mosaic }`, the address of a stored entry, SHALL show a dialog with "Choose file…" and a drop zone. The picked file SHALL be reviewed as that entry's update, whatever its name, as "Changed", "Unchanged" or "Not a mosaic". "Update" SHALL replace the entry's file at the same address and record the update time. A `mosaic` that is not a stored entry SHALL be refused with error code `-32602` and no dialog.

#### Scenario: Update from a file
- **WHEN** the visible mod sends `userCatalog.update` for a stored entry and the user picks `nobel_map (2).yaml`, whose content differs
- **THEN** the review lists it as "Changed", and "Update" replaces the entry's file at the same address

#### Scenario: Not a stored entry
- **WHEN** a mod sends `userCatalog.update` with the address of a mosaic the instance catalog lists as its `mosaic`
- **THEN** the response has an error with code `-32602` whose message says that the mosaic is not stored in this browser

### Requirement: Add by URL
`userCatalog.add` SHALL show a dialog titled "Add a mosaic" with a field for the mosaic's address and an "Add" button. The app SHALL read the mosaic file, without its mod or collection, and add it as a remote entry. When the address is not `http:` or `https:`, the file cannot be read, it is not a mosaic, or the catalog already lists it, the dialog SHALL say why and add nothing.

#### Scenario: Added
- **WHEN** the user types `https://mosaics.example.net/maps/laureates.yml` and presses "Add"
- **THEN** the mosaic is in the catalog, listed by the user and remote, and the request resolves with `true`

#### Scenario: Already listed
- **WHEN** the user types the address of a mosaic the instance catalog lists
- **THEN** the dialog says that the catalog already lists this mosaic, and nothing is added

#### Scenario: Missing file
- **WHEN** the typed address answers HTTP 404
- **THEN** the dialog shows the error naming the address and `404`, and nothing is added
