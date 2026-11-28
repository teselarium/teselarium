# Spec Delta

## MODIFIED Requirements

### Requirement: Sites from a mosaic
For a sandbox opened with `sites`, the system SHALL grant the named mosaic's `show` lines as for a mod opened from that mosaic (see "Grant a mosaic's show permissions"), list them in the mount context's permissions after the mod's own, and report each refused line as "Report a mosaic's refused lines" says. Blocked requests SHALL name the mosaic file as they do for a mosaic.

#### Scenario: Covers of the books' mosaic for Flashcards
- **WHEN** a mod that declares no permission is opened with `sites` naming a mosaic from the app's origin that has four `show` lines
- **THEN** `context.permissions.granted` holds the mosaic's four `show` lines

#### Scenario: Refused line of a foreign sites mosaic
- **WHEN** a sandbox is opened with `sites` naming a mosaic from another origin, and the user chooses Show without them
- **THEN** a warning issue names each refused host, its reason and the mosaic file's address
