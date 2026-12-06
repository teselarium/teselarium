# Spec Delta

## MODIFIED Requirements

### Requirement: Edit mode on a phone
On a 360×740 viewport, edit mode SHALL be one column: the tabs on one row, the form's rows stacking their label above their field, the textarea at full width, and "Save" and "Cancel" at least 32px tall in the save bar at the bottom of the frame, without scrolling sideways.

#### Scenario: Form on a phone
- **WHEN** the viewer edits a draft with three alias rows and two `show` lines on a 360×740 viewport
- **THEN** every row fits the width, labels sit above their fields, and the page does not scroll sideways

#### Scenario: Save bar on a phone
- **WHEN** the viewer edits a draft on a 360×740 viewport, scrolled to the top of the form
- **THEN** "Save" and "Cancel" are visible at the bottom of the frame, each at least 32px tall

## ADDED Requirements

### Requirement: Edit form groups its fields
The edit mode's "Form" tab SHALL group its fields in four `<fieldset>` elements with these legends, in this order: "General" (title, description, mod's address, collection's address), "Aliases", "Sites" and "Config". A group's explanation, when it has one, SHALL be its description (`aria-describedby`).

#### Scenario: Groups of the form
- **WHEN** the viewer edits a draft
- **THEN** the "Form" tab has the groups "General", "Aliases", "Sites" and "Config", in this order, each a group whose accessible name is its legend
- **AND** the "Aliases" group's accessible description is its explanation of what an alias renames

#### Scenario: Groups in both color schemes
- **WHEN** the viewer edits a draft, in the light and in the dark color scheme
- **THEN** in each color scheme, each group's computed border color is the value of `--tes-border` and its border style is `solid`

### Requirement: Edit tabs look selected, not pressed
The "Form" and "YAML" tabs SHALL be the base stylesheet's tabs, with no `data-tes-variant`, so the selected tab is drawn as the selected segment.

#### Scenario: Selected Form tab
- **WHEN** the viewer edits a draft and the "Form" tab is selected
- **THEN** neither tab has a `data-tes-variant` attribute, and the "Form" tab's computed background color is the value of `--tes-card`

### Requirement: Alias fields in a grid
The "Aliases" group SHALL lay out one field per field of the mod's tile type in columns at least 14rem wide, as many as fit. A required field SHALL show its name followed by a "required" badge, and its field's accessible name SHALL still include "required".

#### Scenario: Aliases on a wide frame
- **WHEN** the viewer edits a draft whose mod's tile type declares six fields on a 1280×800 viewport
- **THEN** the alias fields are in at least two columns
- **AND** a required field's name is followed by a badge with the text "required", and its field's accessible name contains the field's name and "required"

#### Scenario: Aliases on a phone
- **WHEN** the same draft is edited on a 360×740 viewport
- **THEN** the alias fields are in one column, each fitting the width

### Requirement: Site rows under one header
The "Sites" group SHALL show the column headings "Host" and "Reason" once, above the rows, and one row per `show` line with its host field, reason field and "Remove" button. The fields SHALL keep the accessible names "Host of site N" and "Reason of site N" without showing them. "Remove" and "Add a site" SHALL show an icon before their text.

#### Scenario: Sites on a wide frame
- **WHEN** the viewer edits a draft with two `show` lines on a 1280×800 viewport
- **THEN** the "Sites" group shows "Host" and "Reason" once, each row's host and reason fields are side by side under them, and the fields' accessible names are "Host of site 1", "Reason of site 1", "Host of site 2" and "Reason of site 2"
- **AND** no visible text "Host of site" is shown

#### Scenario: Sites on a phone
- **WHEN** the same draft is edited on a 360×740 viewport
- **THEN** each row shows its host field above its reason field, both fitting the width, and the column headings are hidden

### Requirement: The save bar stays in view
While editing, the match count, "Cancel" and "Save" SHALL be in a bar at the bottom of the frame that stays in view while the form scrolls. The page SHALL leave room below its last field, so the bar never covers a field when scrolled to the end.

#### Scenario: Save without scrolling
- **WHEN** the viewer edits a draft whose form is taller than the frame, on a 1280×800 viewport, scrolled to the top
- **THEN** "Save", "Cancel" and the match count are visible at the bottom of the frame

#### Scenario: Last field not covered
- **WHEN** the same form is scrolled to the end
- **THEN** the bottom of the "Config" group is above the top of the save bar

#### Scenario: Save bar in both color schemes
- **WHEN** the viewer edits a draft, in the light and in the dark color scheme
- **THEN** in each color scheme, the save bar's computed background color is the value of `--tes-background` and its top border color is the value of `--tes-border`
