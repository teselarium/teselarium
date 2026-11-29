# Spec Delta

## MODIFIED Requirements

### Requirement: Theme in the mount context
The mount context SHALL have `theme` with `colorScheme` (`"light"` or `"dark"`) and `tokens`, a mapping from each theme token name to its value for that color scheme. The theme SHALL be the one current when the mod's frame connects, not when the mod started loading.

#### Scenario: Dark mount context
- **WHEN** the color scheme is `dark` and a mod is opened
- **THEN** the context's `theme.colorScheme` is `"dark"` and `theme.tokens["--tes-background"]` is the dark value of `--tes-background`

#### Scenario: Color scheme changed while the mod loads
- **WHEN** a mod is opened while the color scheme is `light`, and the color scheme changes to `dark` before the mod's frame connects
- **THEN** the context's `theme.colorScheme` is `"dark"`

#### Scenario: Structured clone of the theme
- **WHEN** the mount context of a mod is built and a structured clone of its `theme` is made
- **THEN** the clone deep-equals the context's `theme`
