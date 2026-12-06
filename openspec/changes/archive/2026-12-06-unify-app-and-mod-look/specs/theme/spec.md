# Spec Delta

## MODIFIED Requirements

### Requirement: Theme tokens
The system SHALL define a fixed set of theme tokens. Each token SHALL be a CSS custom property whose name starts with `--tes-`, with one value for the light color scheme and one for the dark color scheme. The color tokens SHALL be the role colors listed below, and each SHALL have different light and dark values. Tokens that are not colors SHALL have the same value in both color schemes.

#### Scenario: Token names
- **WHEN** the tokens are listed
- **THEN** their names are exactly `--tes-background`, `--tes-foreground`, `--tes-card`, `--tes-card-foreground`, `--tes-popover`, `--tes-popover-foreground`, `--tes-primary`, `--tes-primary-foreground`, `--tes-secondary`, `--tes-secondary-foreground`, `--tes-link`, `--tes-muted`, `--tes-muted-foreground`, `--tes-accent`, `--tes-accent-foreground`, `--tes-highlight`, `--tes-highlight-foreground`, `--tes-destructive`, `--tes-destructive-foreground`, `--tes-warning`, `--tes-success`, `--tes-border`, `--tes-input`, `--tes-ring`, `--tes-font-sans`, `--tes-font-mono`, `--tes-font-size`, `--tes-line-height`, `--tes-space-1`, `--tes-space-2`, `--tes-space-3`, `--tes-space-4`, `--tes-space-6`, `--tes-radius`, `--tes-shadow`, `--tes-shadow-sm`, `--tes-content-width` and `--tes-reading-width`

#### Scenario: Color tokens differ between color schemes
- **WHEN** the tokens are resolved for the light and for the dark color scheme
- **THEN** each of the twenty-four tokens from `--tes-background` to `--tes-ring` in the list above has a different value in each, and every other token has the same value in both

#### Scenario: Old token names are gone
- **WHEN** the tokens are resolved for the light color scheme
- **THEN** no token name starts with `--tes-color-`, and there is no `--tes-font-body`

#### Scenario: Resolved tokens are plain data
- **WHEN** the tokens are resolved for the dark color scheme
- **THEN** the result is a mapping from each token name to a string, and a structured clone of it deep-equals it

### Requirement: Token contrast
In each color scheme, every text role SHALL have a contrast ratio of at least 4.5:1, as WCAG defines it, on each surface it is drawn on. The text roles `--tes-foreground`, `--tes-muted-foreground`, `--tes-primary`, `--tes-link`, `--tes-destructive`, `--tes-warning` and `--tes-success` are drawn on `--tes-background`, `--tes-card` and `--tes-muted`. Each role's `-foreground` token is drawn on that role.

#### Scenario: Text roles on the surfaces
- **WHEN** the tokens are resolved for the light and for the dark color scheme
- **THEN** each of `--tes-foreground`, `--tes-muted-foreground`, `--tes-primary`, `--tes-link`, `--tes-destructive`, `--tes-warning` and `--tes-success` has a contrast ratio of at least 4.5 on each of `--tes-background`, `--tes-card` and `--tes-muted`

#### Scenario: Foreground on its role
- **WHEN** the tokens are resolved for the light and for the dark color scheme
- **THEN** `--tes-card-foreground` on `--tes-card`, `--tes-popover-foreground` on `--tes-popover`, `--tes-primary-foreground` on `--tes-primary`, `--tes-secondary-foreground` on `--tes-secondary`, `--tes-accent-foreground` on `--tes-accent`, `--tes-highlight-foreground` on `--tes-highlight`, `--tes-destructive-foreground` on `--tes-destructive` and `--tes-muted-foreground` on `--tes-muted` each have a contrast ratio of at least 4.5

## ADDED Requirements

### Requirement: Quiet surfaces stand apart from the page
In each color scheme, `--tes-muted` and `--tes-secondary` SHALL differ from `--tes-background`, so a button or a quiet fill can be told from the page. `--tes-muted` SHALL be darker than `--tes-background` in the light color scheme and lighter in the dark one, and `--tes-secondary` SHALL be further from `--tes-background` than `--tes-muted` is.

#### Scenario: Light surfaces
- **WHEN** the tokens are resolved for the light color scheme
- **THEN** the relative luminance of `--tes-muted` is lower than that of `--tes-background`, and that of `--tes-secondary` is lower than that of `--tes-muted`

#### Scenario: Dark surfaces
- **WHEN** the tokens are resolved for the dark color scheme
- **THEN** the relative luminance of `--tes-muted` is higher than that of `--tes-background`, and that of `--tes-secondary` is higher than that of `--tes-muted`

### Requirement: App page titles follow the heading scale
The level 1 heading of the app's own pages, such as Settings, SHALL have the same computed font size, font weight and line height as a level 1 heading in a mod that adds no styles, in both color schemes.

#### Scenario: Settings title
- **WHEN** the app is opened at `#/settings`, and a mod that adds no styles shows an `<h1>`
- **THEN** the Settings page's level 1 heading and the mod's `<h1>` have the same computed font size, font weight and line height

#### Scenario: Settings title on a phone
- **WHEN** the app is opened at `#/settings` on a 360×740 viewport
- **THEN** the Settings page's level 1 heading has the same computed font size as on a 1280×800 viewport

### Requirement: App components and the base stylesheet match
Each base-stylesheet element that mirrors an app component SHALL have the same computed background color, text color, border color, border width, border radius and box shadow as that component, in both color schemes. A difference SHALL be allowed only when the theme's documentation names it with its reason.

#### Scenario: The mirrored pairs
- **WHEN** the pairs of mirrored elements are listed
- **THEN** they are: the plain button and the app's outline button; the submit button and the app's default button; the `secondary`, `destructive`, `ghost` and `link` buttons and the app's buttons of those variants; `<article>` and the card; and a text `<input>` and the app's input

#### Scenario: Plain button in both color schemes
- **WHEN** a mod that adds no styles shows a plain `<button>`, and the app shows its outline button, first in the light and then in the dark color scheme
- **THEN** in each color scheme, both have the same computed background color, text color, border color, border width, border radius and box shadow

#### Scenario: Card
- **WHEN** a mod that adds no styles shows an `<article>`, and the app's Settings page shows its cards, in the light color scheme
- **THEN** the article and a card have the same computed background color, border color, border radius and box shadow

#### Scenario: Named exception
- **WHEN** a plain `<button>` in a mod and the app's outline button each have the keyboard focus
- **THEN** their focus rings may differ, since the theme's documentation names the focus ring as an exception: the mods' ring is solid, because a translucent ring would need a color literal
