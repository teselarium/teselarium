# Spec Delta

## ADDED Requirements

### Requirement: App badges and alerts match the base stylesheet
The app's badges and alerts SHALL have the same computed background color, text color, border color, border width, border radius and box shadow as the base stylesheet's matching elements, in both color schemes, apart from differences the theme's documentation names with their reason.

#### Scenario: The mirrored pairs
- **WHEN** the pairs of mirrored badges and alerts are listed
- **THEN** they are: each badge variant (`primary`, `secondary`, `outline`, `destructive`, `success`, `warning` and `tag`) and the app's badge of that variant; `role="alert"` and the app's destructive alert; and `role="status"` and the app's default alert

#### Scenario: Status badges in both color schemes
- **WHEN** a mod that adds no styles shows a `<span data-tes-variant="warning">` and the app shows its `warning` badge, first in the light and then in the dark color scheme
- **THEN** in each color scheme, both have the same computed background color, text color, border color, border width, border radius and box shadow

#### Scenario: Error alert
- **WHEN** a mod that adds no styles shows a `<div role="alert">` with text, and the app shows its destructive alert, in the light and in the dark color scheme
- **THEN** in each color scheme, both have the computed border color and text color of `--tes-destructive`, and the same box shadow
