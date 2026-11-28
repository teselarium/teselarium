# Spec Delta

## MODIFIED Requirements

### Requirement: API version in the mount context
The mount context SHALL have `api` with `version`, the app's mod API version as a string.

#### Scenario: Sample mod reads the version
- **WHEN** a mod whose `api` range matches the app's mod API version is mounted
- **THEN** its mount context's `api` has exactly one property, `version`, which is the app's mod API version

#### Scenario: Mod without a range reads the version
- **WHEN** a mod file without `api` is opened
- **THEN** the mod's mount context's `api.version` is the app's mod API version

#### Scenario: Plain data
- **WHEN** the mount context of a mod is built and a structured clone of its `api` is made
- **THEN** the clone deep-equals the context's `api`

### Requirement: Inspect reports the API range
The result of `mods.inspect` SHALL also have `api`, the mod's range or `null` when it declares none, and `apiCompatible`: `true` when the range matches the app's mod API version, `false` when it does not, and `null` when there is no range. Inspecting SHALL NOT show the dialog.

#### Scenario: Inspect the sample mod
- **WHEN** a mod with `open` granted for the app's origin inspects a mod whose `api` range matches the app's mod API version
- **THEN** the result has that range as `api` and `apiCompatible` `true`

#### Scenario: Inspect a mod for another API
- **WHEN** a mod with `open` granted for the app's origin inspects a mod with `api: "^0.3.0"`
- **THEN** the result has `api` `"^0.3.0"` and `apiCompatible` `false`, and no dialog is shown

#### Scenario: Inspect a mod without a range
- **WHEN** a mod with `open` granted for the app's origin inspects a mod file without `api`
- **THEN** the result has `api` `null` and `apiCompatible` `null`
