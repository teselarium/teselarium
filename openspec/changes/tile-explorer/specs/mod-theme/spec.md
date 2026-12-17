# Spec Delta

## ADDED Requirements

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
