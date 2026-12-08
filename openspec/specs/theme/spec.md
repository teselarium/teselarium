# theme Specification

## Purpose

Gives the app and its mods one shared look: a set of design tokens with light and dark values, the user's choice of theme (System, Light or Dark) and how it resolves to a color scheme, and the app's own interface following that color scheme.

## Requirements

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

### Requirement: Theme choice
The Settings page and the sidebar SHALL each have a Theme control with the choices System, Light and Dark, showing the current choice. The sidebar's control SHALL be a button that, on each press, moves to the next choice in the order System, Light, Dark and back to System. Changing the choice in either control SHALL update the other and apply it to the app and to every running mod at once, visible or hidden, without reloading the page or any mod's frame.

#### Scenario: Default choice
- **WHEN** the app is opened for the first time at `#/settings`
- **THEN** the Theme control shows System

#### Scenario: Choose Dark
- **WHEN** the operating system prefers light, a mod is running, and the user opens Settings and chooses Dark
- **THEN** the app switches to the dark color scheme, and going back shows the mod's frame in the dark color scheme
- **AND** the mod's frame was not reloaded

#### Scenario: Choose from the sidebar
- **WHEN** the operating system prefers light, a mod is visible, and the user presses the sidebar's theme control until the choice is Dark
- **THEN** the app and the mod's frame switch to the dark color scheme without reloading the frame, and the Settings page's Theme control shows Dark

#### Scenario: No Theme control in the header
- **WHEN** the app is opened
- **THEN** the page has no header, and the only Theme controls are the sidebar's and, at `#/settings`, the Settings page's

#### Scenario: Each press moves to the next choice
- **WHEN** the choice is System and the user presses the sidebar's theme control three times
- **THEN** the choice is Light, then Dark, then System again, and after each press the control's tooltip and accessible name say `Theme: <choice>`

### Requirement: Resolve the color scheme
The system SHALL resolve the theme choice to a color scheme, `light` or `dark`. Light and Dark SHALL resolve to themselves. System SHALL resolve to the operating system's preference, and SHALL follow it when it changes while the app is open.

#### Scenario: System follows the operating system
- **WHEN** the choice is System and the operating system prefers dark
- **THEN** the color scheme is `dark`

#### Scenario: Operating system changes while the app is open
- **WHEN** the choice is System and the operating system's preference changes from light to dark
- **THEN** the color scheme becomes `dark` without reloading the page

#### Scenario: An explicit choice ignores the operating system
- **WHEN** the choice is Light and the operating system prefers dark
- **THEN** the color scheme is `light`

### Requirement: The theme choice is remembered
The system SHALL keep the theme choice in the app's storage, under a key that no mod storage slot can use, and SHALL restore it when the app is opened again. A missing or unknown stored value SHALL count as System. When the storage cannot be read or written, the choice SHALL still apply until the page is closed.

#### Scenario: Choice kept after a reload
- **WHEN** the user chooses Dark and the app page is reloaded
- **THEN** the Theme control shows Dark and the color scheme is `dark`

#### Scenario: Unknown stored value
- **WHEN** the stored theme choice is `"purple"`
- **THEN** the Theme control shows System

#### Scenario: Storage cannot be written
- **WHEN** writing to the app's storage fails and the user chooses Dark
- **THEN** the color scheme is `dark` and no error is shown

#### Scenario: Mods cannot reach the choice
- **WHEN** the user chose Dark and a running mod sends `storage.get` with any key
- **THEN** the result is never the stored theme choice

### Requirement: The app follows the color scheme
The app's own interface (the sidebar, the Settings page, the stage bar, the issue list, the loading and load error messages and the action dialog) SHALL take its colors, fonts and spacing from the theme tokens of the current color scheme, so it matches the mods.

#### Scenario: Dark app
- **WHEN** the color scheme is `dark`
- **THEN** the page's background color is the dark value of `--tes-background` and the stage bar's text color is the dark value of `--tes-foreground`

#### Scenario: Back to light
- **WHEN** the color scheme changes from `dark` to `light`
- **THEN** the page's background color becomes the light value of `--tes-card` without reloading the page

#### Scenario: Action dialog follows the color scheme
- **WHEN** the color scheme is `dark` and a mod's action dialog is shown
- **THEN** the dialog's background color is the dark value of `--tes-popover` and its text color is the dark value of `--tes-popover-foreground`

#### Scenario: Dark sidebar
- **WHEN** the color scheme is `dark`
- **THEN** the sidebar's background color is the dark value of `--tes-card` and the current item's text color is the dark value of `--tes-accent-foreground`

### Requirement: Token contrast
In each color scheme, every text role SHALL have a contrast ratio of at least 4.5:1, as WCAG defines it, on each surface it is drawn on. The text roles `--tes-foreground`, `--tes-muted-foreground`, `--tes-primary`, `--tes-link`, `--tes-destructive`, `--tes-warning` and `--tes-success` are drawn on `--tes-background`, `--tes-card` and `--tes-muted`. Each role's `-foreground` token is drawn on that role.

#### Scenario: Text roles on the surfaces
- **WHEN** the tokens are resolved for the light and for the dark color scheme
- **THEN** each of `--tes-foreground`, `--tes-muted-foreground`, `--tes-primary`, `--tes-link`, `--tes-destructive`, `--tes-warning` and `--tes-success` has a contrast ratio of at least 4.5 on each of `--tes-background`, `--tes-card` and `--tes-muted`

#### Scenario: Foreground on its role
- **WHEN** the tokens are resolved for the light and for the dark color scheme
- **THEN** `--tes-card-foreground` on `--tes-card`, `--tes-popover-foreground` on `--tes-popover`, `--tes-primary-foreground` on `--tes-primary`, `--tes-secondary-foreground` on `--tes-secondary`, `--tes-accent-foreground` on `--tes-accent`, `--tes-highlight-foreground` on `--tes-highlight`, `--tes-destructive-foreground` on `--tes-destructive` and `--tes-muted-foreground` on `--tes-muted` each have a contrast ratio of at least 4.5

### Requirement: App canvas and panels
The app's canvas, behind its panels and pages, SHALL be `--tes-card` in the light color scheme and `--tes-background` in the dark one. The sidebar, the stage bar and the visible sandbox's frame SHALL be panels apart from each other and from the viewport's edges, each with a `--tes-border` border and a shadow. Pages SHALL be drawn on the canvas, not in a panel. No theme token SHALL change for this.

#### Scenario: White canvas in light
- **WHEN** the color scheme is `light` and a mod is visible
- **THEN** the app page's background color is the light value of `--tes-card`, and the sidebar, the stage bar and the mod's frame each have a non-empty computed box shadow and do not touch each other

#### Scenario: Canvas in dark
- **WHEN** the color scheme is `dark`
- **THEN** the app page's background color is the dark value of `--tes-background`

#### Scenario: Mods keep their background
- **WHEN** the color scheme is `light` and a mod that adds no styles runs
- **THEN** its frame's `<body>` background color is the light value of `--tes-background`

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

### Requirement: App alerts announce by urgency
The app's destructive alert SHALL have the role `alert`, so assistive technology interrupts the user for it. The app's default alert SHALL have the role `status`, so it is announced without interrupting, as a mod's `role="status"` element is.

#### Scenario: Default alert
- **WHEN** the app shows its default alert with text
- **THEN** the alert's role is `status`, and it has no element with the role `alert`

#### Scenario: Destructive alert
- **WHEN** the app shows its destructive alert with text
- **THEN** the alert's role is `alert`
