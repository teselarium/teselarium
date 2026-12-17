# mod-theme Specification

## Purpose

Gives every running mod the app's theme: the color scheme and the resolved tokens in its mount context, a `theme.changed` event, and, unless the mod opts out, the tokens and a classless base stylesheet in its frame that its own CSS always overrides, so a mod looks right in light and dark with no extra work.

## Requirements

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

### Requirement: Theme changed event
When the resolved color scheme changes, the engine SHALL push `theme.changed` with `{ colorScheme, tokens }` to every running mod, visible or hidden, once per change. A new theme choice that resolves to the same color scheme SHALL push nothing.

#### Scenario: Visible and hidden mods are told
- **WHEN** the mod explorer opened the mod viewer, so the explorer's sandbox is hidden, and the color scheme changes from `light` to `dark`
- **THEN** the `theme.changed` handlers of both mods receive `colorScheme` `"dark"` once

#### Scenario: Same color scheme, no event
- **WHEN** the operating system prefers dark, the choice is System, and the user chooses Dark
- **THEN** no running mod receives `theme.changed`

### Requirement: Color scheme attribute
The `<html>` element of every mod frame SHALL have the attribute `data-tes-color-scheme` set to the current color scheme before the mod's `mount` is called. On `theme.changed`, the attribute SHALL be updated before the mod's handlers are called. This SHALL hold also for mods that opt out of the theme styles.

#### Scenario: Attribute at mount
- **WHEN** the color scheme is `dark` and a mod reads `document.documentElement.dataset.tesColorScheme` inside `mount`
- **THEN** it reads `"dark"`

#### Scenario: Attribute before the handlers
- **WHEN** the color scheme changes to `light` and a mod's `theme.changed` handler reads the attribute
- **THEN** it reads `"light"`

### Requirement: Base stylesheet by default
The frame of a mod that does not opt out SHALL have the theme tokens and a base stylesheet before the mod runs. The base stylesheet SHALL style plain HTML elements, without classes, from the tokens of the frame's color scheme: the page, text, headings, links, buttons, form fields, lists, tables, images, code, `<dialog>`, focus rings and pressed buttons (`aria-pressed="true"`).

#### Scenario: Page follows the color scheme
- **WHEN** the color scheme is `dark` and a mod that adds no styles is running
- **THEN** the computed background color of its frame's `<body>` is the dark value of `--tes-background` and its computed text color is the dark value of `--tes-foreground`

#### Scenario: Colors switch without a reload
- **WHEN** the color scheme changes from `dark` to `light` while that mod is running
- **THEN** the computed background color of its `<body>` becomes the light value of `--tes-background`
- **AND** the frame was not reloaded

#### Scenario: Pressed button
- **WHEN** a mod that adds no styles shows a `<button aria-pressed="true">`
- **THEN** the button's computed outline color is the value of `--tes-primary`

#### Scenario: Tokens are readable as CSS variables
- **WHEN** a mod that adds no styles sets an element's color to `var(--tes-primary)`
- **THEN** the element's computed color is the value of `--tes-primary` for the current color scheme

#### Scenario: Token values readable from JavaScript
- **WHEN** the color scheme is `dark` and a mod that adds no styles reads `getComputedStyle(document.documentElement).getPropertyValue("--tes-primary")`
- **THEN** the trimmed result is the dark value of `--tes-primary`

#### Scenario: Old token names are not defined
- **WHEN** a mod that adds no styles reads `--tes-color-accent` from its frame's `<html>` computed style
- **THEN** it gets an empty string

### Requirement: Color scheme sections
An element in the frame of a mod that does not opt out, whose `data-tes-color-scheme` attribute is `"light"` or `"dark"`, SHALL use that color scheme's tokens for itself and its contents, whatever the frame's color scheme, and SHALL get that color scheme's background and text colors from the base stylesheet.

#### Scenario: Dark section in a light frame
- **WHEN** the color scheme is `light` and a mod shows a `<section data-tes-color-scheme="dark">` holding a paragraph whose color is `var(--tes-foreground)`
- **THEN** the section's computed background color is the dark value of `--tes-background` and the paragraph's computed color is the dark value of `--tes-foreground`

#### Scenario: Section keeps its color scheme
- **WHEN** a mod shows a `<section data-tes-color-scheme="light">` and the color scheme changes from `light` to `dark`
- **THEN** the section's computed background color is still the light value of `--tes-background`

### Requirement: Mod styles override the base stylesheet
The tokens and the base stylesheet SHALL be in the cascade layer `teselarium`, so any style a mod adds outside a layer SHALL take precedence over them whatever its specificity, including a new value for a token.

#### Scenario: Mod rule wins
- **WHEN** a mod adds the style `button { color: rgb(0, 0, 255); }`
- **THEN** its buttons' computed color is `rgb(0, 0, 255)`

#### Scenario: Mod overrides a token
- **WHEN** a mod adds the style `:root { --tes-primary: rgb(255, 0, 0); }` and shows a `<button aria-pressed="true">`
- **THEN** the button's computed outline color is `rgb(255, 0, 0)`

### Requirement: Opt out of the theme styles
The frame of a mod whose file sets `theme: "none"` SHALL have neither the theme tokens nor the base stylesheet. The mod SHALL still receive `theme` in its mount context, the `theme.changed` event and the color scheme attribute.

#### Scenario: Blank frame
- **WHEN** a mod with `theme: "none"` is running
- **THEN** reading `--tes-primary` from its frame's `<html>` computed style gives an empty string, and its `<body>` has the browser's default margin

#### Scenario: Opted-out mod still gets the theme
- **WHEN** the color scheme changes to `dark` while a mod with `theme: "none"` is running
- **THEN** its `theme.changed` handlers receive `colorScheme` `"dark"` and its `<html>` attribute `data-tes-color-scheme` is `"dark"`

### Requirement: Default mods take the theme's look
The default mods `mod_explorer` and `mod_viewer` SHALL take their colors and fonts from the theme, and SHALL only add styles for layout, which the base stylesheet does not cover.

#### Scenario: Dark default mods
- **WHEN** the color scheme is `dark` and the mod explorer and the mod viewer are opened
- **THEN** the computed background color of each frame's `<body>` is the dark value of `--tes-background`

### Requirement: Semantic HTML looks like the app
The base stylesheet SHALL give semantic HTML the look of the app's matching components, without classes: a plain `<button>` is an outline button, `<button type="submit">` a primary button, `<article>` a card, `role="alert"` a destructive alert, `role="status"` an informational alert, a checkbox with `role="switch"` a switch, a field with `aria-invalid="true"` an invalid field, `<details>` an accordion, and `aria-busy="true"` a loading state.

#### Scenario: Buttons look like the app's buttons
- **WHEN** a mod that adds no styles shows a plain `<button>` and a `<button type="submit">`
- **THEN** the plain button's computed background color is the value of `--tes-muted` and its border color is the value of `--tes-border`
- **AND** the submit button's computed background color is the value of `--tes-primary` and its text color is the value of `--tes-primary-foreground`

#### Scenario: Plain button stands out from the page
- **WHEN** a mod that adds no styles shows a plain `<button>`, in the light and in the dark color scheme
- **THEN** in each color scheme, the button's computed background color differs from the `<body>`'s

#### Scenario: Article is a card
- **WHEN** a mod that adds no styles shows an `<article>`
- **THEN** its computed background color is the value of `--tes-card`, its border color is the value of `--tes-border` and its border radius is the value of `--tes-radius`

#### Scenario: Alerts
- **WHEN** a mod that adds no styles shows a `<div role="alert">` and a `<div role="status">`, each holding text
- **THEN** the alert's computed border color and text color are the value of `--tes-destructive`
- **AND** the status's computed border color is the value of `--tes-border` and its text color is the value of `--tes-foreground`

#### Scenario: Switch
- **WHEN** a mod that adds no styles shows an `<input type="checkbox" role="switch">` that is checked
- **THEN** its computed `appearance` is `none` and its computed background color is the value of `--tes-primary`

#### Scenario: Invalid field
- **WHEN** a mod that adds no styles shows an `<input aria-invalid="true">`
- **THEN** its computed border color is the value of `--tes-destructive`

#### Scenario: A mod undoes a pattern
- **WHEN** a mod adds the style `article { background: none; border: none; }` and shows an `<article>`
- **THEN** the article's computed background color is transparent and its border width is `0px`

### Requirement: Variant attributes
The base stylesheet SHALL read the attribute `data-tes-variant` for app variants that have no semantic HTML. On a `<button>`, the values `primary`, `secondary`, `outline`, `ghost`, `destructive` and `link` SHALL give the app's button of that variant. A `<span>` with the attribute SHALL be a badge, with the values `primary`, `secondary`, `outline`, `destructive`, `success`, `warning` and `tag`. Any other value SHALL leave the element's plain look.

#### Scenario: Destructive button
- **WHEN** a mod that adds no styles shows a `<button data-tes-variant="destructive">`
- **THEN** its computed background color is the value of `--tes-destructive`

#### Scenario: Primary button that does not submit
- **WHEN** a mod that adds no styles shows a `<button type="button" data-tes-variant="primary">`
- **THEN** its computed background color is the value of `--tes-primary` and its text color is the value of `--tes-primary-foreground`

#### Scenario: Secondary button is a quiet fill
- **WHEN** a mod that adds no styles shows a `<button data-tes-variant="secondary">`, in the light and in the dark color scheme
- **THEN** in each color scheme, its computed background color is the value of `--tes-secondary` and its text color is the value of `--tes-secondary-foreground`

#### Scenario: Link button
- **WHEN** a mod that adds no styles shows a `<button data-tes-variant="link">`
- **THEN** its computed text color is the value of `--tes-link`, its background is transparent, its border width is `0px`, and its text is underlined

#### Scenario: Outline submit button
- **WHEN** a mod that adds no styles shows a `<button type="submit" data-tes-variant="outline">`
- **THEN** its computed background color is the value of `--tes-muted` and its border color is the value of `--tes-border`

#### Scenario: Success badge
- **WHEN** a mod that adds no styles shows a `<span data-tes-variant="success">granted</span>`
- **THEN** its computed text color is the value of `--tes-success`, its border color is the value of `--tes-success`, and its border radius is larger than `0px`

#### Scenario: Tag badge
- **WHEN** a mod that adds no styles shows a `<span data-tes-variant="tag">Dystopian</span>`, in the light and in the dark color scheme
- **THEN** in each color scheme, its computed background color is the value of `--tes-highlight` and its text color is the value of `--tes-highlight-foreground`

#### Scenario: Secondary badge is a quiet fill
- **WHEN** a mod that adds no styles shows a `<span data-tes-variant="secondary">1.1.0</span>`
- **THEN** its computed background color is the value of `--tes-secondary` and its text color is the value of `--tes-secondary-foreground`

#### Scenario: Unknown variant
- **WHEN** a mod that adds no styles shows a `<button data-tes-variant="sparkly">` and a `<span data-tes-variant="sparkly">`
- **THEN** the button looks like a plain button and the span has no border and no background color

#### Scenario: Unprefixed attribute is ignored
- **WHEN** a mod that adds no styles shows a `<button data-variant="destructive">`
- **THEN** the button looks like a plain button

### Requirement: Long words wrap
In the frame of a mod that does not opt out of the theme styles, the base stylesheet SHALL let the page's text break inside a word that does not fit on a line, such as a bare URL, so that text alone never makes the frame's document scroll sideways. It SHALL NOT break words that fit, and SHALL NOT make a table's or a flex item's content narrower than its longest word. The rule SHALL be in the cascade layer `teselarium`, so a mod's own style overrides it.

#### Scenario: Bare URL in a narrow frame
- **WHEN** a mod that adds no styles shows a paragraph holding the link text `https://en.wikipedia.org/wiki/Bob_Dylan` in a frame 338px wide
- **THEN** the link wraps inside the paragraph, and the frame's document cannot scroll sideways

#### Scenario: Words that fit are not broken
- **WHEN** a mod that adds no styles shows the paragraph "The Nobel Prize in Literature" in a frame 338px wide
- **THEN** no word of the paragraph is split across two lines

#### Scenario: A mod's own style wins
- **WHEN** a mod sets `body { overflow-wrap: normal; }` outside a layer
- **THEN** the computed `overflow-wrap` of its `<body>` is `normal`

#### Scenario: Opted-out mods are not changed
- **WHEN** a mod whose file sets `theme: "none"` is running
- **THEN** the computed `overflow-wrap` of its `<body>` is the browser's default, `normal`

### Requirement: Table rows have one separator each
In the frame of a mod that does not opt out of the theme styles, the base stylesheet SHALL draw the line between table rows once per row, under the row, not under each cell. A row that a mod lays out as a block or a grid SHALL keep one line under the whole row. A table with columns SHALL show one line under its header row and under each row but the last.

#### Scenario: Stacked row
- **WHEN** a mod that sets only `display: block` on a table's parts shows a table of two rows of two cells in a frame 338px wide
- **THEN** the first row has one line, under its second cell, and none between its two cells

#### Scenario: Table with columns
- **WHEN** a mod that adds no styles shows a table with a header row and two rows
- **THEN** a line runs under the header row and under the first row, across the table's width, and none under the last row

### Requirement: Raised elements have the small shadow
The base stylesheet SHALL give `--tes-shadow-sm` to buttons, except ghost and link buttons, to `<article>`, to non-empty `role="alert"` and `role="status"` elements, and to `<kbd>`. A pressed or active button SHALL have no shadow. Form fields SHALL have no shadow.

#### Scenario: Shadows on raised elements
- **WHEN** a mod that adds no styles shows a plain `<button>`, an `<article>` and a `<p role="status">Saved.</p>`
- **THEN** each one's computed box shadow is the value of `--tes-shadow-sm`

#### Scenario: Pressed button
- **WHEN** a mod that adds no styles shows a `<button aria-pressed="true">`
- **THEN** its computed box shadow is `none`

#### Scenario: No shadow
- **WHEN** a mod that adds no styles shows a `<button data-tes-variant="ghost">`, a `<button data-tes-variant="link">` and an `<input type="text">`
- **THEN** each one's computed box shadow is `none`

### Requirement: Field groups
The base stylesheet SHALL draw a `<fieldset>` as a group of fields: a `--tes-border` border with the `--tes-radius` radius and the theme's spacing inside, instead of the browser's groove. Its `<legend>` SHALL be in the fieldset's text color with a font weight of 600.

#### Scenario: Fieldset and legend
- **WHEN** a mod that adds no styles shows a `<fieldset>` with a `<legend>`, in the light and in the dark color scheme
- **THEN** in each color scheme, the fieldset's computed border style is `solid`, its border color is the value of `--tes-border` and its border radius is the value of `--tes-radius`
- **AND** the legend's computed font weight is `600`

### Requirement: Tabs
The base stylesheet SHALL draw an element with `role="tablist"` as a segmented control filled with `--tes-muted`, and its `role="tab"` elements as segments. The tab with `aria-selected="true"` SHALL be filled with `--tes-card` and have the small shadow, and SHALL NOT have the pressed button's outline, so it does not look focused.

#### Scenario: Selected tab
- **WHEN** a mod that adds no styles shows a `role="tablist"` holding two `<button role="tab">`, the first with `aria-selected="true"`, in the light and in the dark color scheme
- **THEN** in each color scheme, the tab list's computed background color is the value of `--tes-muted`, the first tab's is the value of `--tes-card` with the box shadow `--tes-shadow-sm`, and the first tab's outline style is `none` while it does not have the keyboard focus

#### Scenario: Tabs on a phone
- **WHEN** a mod that adds no styles shows a tab list of two tabs on a 360×740 viewport
- **THEN** both tabs are on one row, inside the frame

### Requirement: Data list
The base stylesheet SHALL draw a `<dl data-tes-variant="data-list">` in two columns, terms in the first and values in the second, when its frame is 30rem wide or wider, and SHALL stack each term above its value in a narrower frame. Terms SHALL be in `--tes-muted-foreground`.

#### Scenario: Wide frame
- **WHEN** a mod that adds no styles shows a data list of two terms and their values on a 1280×800 viewport
- **THEN** each value is on the same row as its term, to its right
- **AND** each term's computed text color is the value of `--tes-muted-foreground`

#### Scenario: Data list on a phone
- **WHEN** the same mod runs on a 360×740 viewport
- **THEN** each value is below its term, and the frame's document cannot scroll sideways

### Requirement: Icons in buttons
The base stylesheet SHALL size an `<svg>` inside a `<button>` to 1rem by 1rem, keep it from shrinking, and draw it in the button's text color, so a mod can put an icon next to a button's text.

#### Scenario: Icon in a button
- **WHEN** a mod that adds no styles shows a `<button>` holding an `<svg>` and the text "Download"
- **THEN** the svg's computed width and height are `16px`, and its computed color is the button's text color

### Requirement: Icon buttons
The base stylesheet SHALL read `data-tes-size="icon"` on a `<button>` as the app's icon button: a square as tall as a plain button (2.25rem), with no padding, its one icon centered. It SHALL keep the look of the button's variant, and combine with `data-tes-variant`. The button's text SHALL be its accessible name only, given with `aria-label`, so the icon is the only thing drawn. Any other value of `data-tes-size` SHALL leave the button's plain size.

#### Scenario: Icon button
- **WHEN** a mod that adds no styles shows a `<button data-tes-size="icon" aria-label="View Kallocain">` holding an `<svg>`
- **THEN** its computed width and height are equal and at least `32px`, and the svg is centered in it

#### Scenario: Ghost icon button
- **WHEN** a mod that adds no styles shows a `<button data-tes-size="icon" data-tes-variant="ghost">` holding an `<svg>`
- **THEN** it has no border, fill or shadow, and the size of an icon button

#### Scenario: Same as the app's icon button
- **WHEN** the parity check compares the app's icon button with a mod's `<button data-tes-size="icon">`, in the light and in the dark color scheme
- **THEN** their size, radius, colors, border and shadow match; the focus ring is the base stylesheet's for every button, the parity check's named exception
