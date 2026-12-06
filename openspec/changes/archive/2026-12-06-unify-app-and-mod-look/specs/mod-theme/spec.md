# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
