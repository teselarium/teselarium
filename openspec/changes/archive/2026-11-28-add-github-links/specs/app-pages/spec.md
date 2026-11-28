# Spec Delta

## MODIFIED Requirements

### Requirement: Allowed HTML in pages
HTML in a page's markdown SHALL be rendered, keeping only text formatting, headings, lists, tables, images, links, code, `<article>`, `<section>`, `<header>`, `<footer>`, `<aside>`, `<details>` and `<summary>`; `role` with the values `alert` and `status`; `data-tes-variant` on `<span>`; `data-tes-tint` on `<img>`; and `data-tes-color-scheme`. Every other element and attribute SHALL be removed, including scripts, frames, forms, `style` and event handler attributes.

#### Scenario: Card from markdown
- **WHEN** a page's markdown holds `<article><h2>Start here</h2></article>`
- **THEN** the page shows a card holding the heading `Start here`

#### Scenario: Badge from markdown
- **WHEN** a page's markdown holds `<span data-tes-variant="success">New</span>`
- **THEN** the page shows a success badge `New`

#### Scenario: Script removed
- **WHEN** a page's markdown holds `<script>window.pwned = true</script>`
- **THEN** the page holds no `<script>` element and `window.pwned` is undefined

#### Scenario: Event handler removed
- **WHEN** a page's markdown holds `<img src="x.png" onerror="window.pwned = true">`
- **THEN** the image has no `onerror` attribute and `window.pwned` is undefined

#### Scenario: Style attribute removed
- **WHEN** a page's markdown holds `<p style="position: fixed">Text</p>`
- **THEN** the paragraph has no `style` attribute

#### Scenario: Style attribute removed from a tinted image
- **WHEN** a page's markdown holds `<img src="./logo.svg" data-tes-tint style="width: 100vw">`
- **THEN** the tinted image is drawn at the size the app gives it, not `100vw`

## ADDED Requirements

### Requirement: Tinted images in pages
An `<img>` with `data-tes-tint` in a page's markdown SHALL be drawn in the page's text color, taking the shape of the image and none of its colors. It SHALL follow the app's color scheme as the page's text does, and it SHALL be as tall as the text line. Its `alt` SHALL be its accessible name; with an empty `alt` it SHALL be hidden from assistive technologies. An image without `data-tes-tint` SHALL stay a plain image. Its address resolves as for any image in a page.

#### Scenario: Follows the text color
- **WHEN** a page's markdown holds `<img src="./logo.svg" alt="Logo" data-tes-tint>` and the color scheme changes from `light` to `dark`
- **THEN** the image is drawn in the page's text color, which becomes the dark value of `--tes-foreground` without reloading the app page

#### Scenario: Accessible name
- **WHEN** a page's markdown holds `<img src="./logo.svg" alt="Logo" data-tes-tint>`
- **THEN** the page holds an image named `Logo`

#### Scenario: Decorative image
- **WHEN** a page's markdown holds `<img src="./logo.svg" alt="" data-tes-tint>` inside a link with text
- **THEN** the image is hidden from assistive technologies and the link's name is its text

#### Scenario: Plain image
- **WHEN** a page's markdown holds `<img src="./logo.svg" alt="Logo">`
- **THEN** the page shows the image in its own colors

#### Scenario: Phone viewport
- **WHEN** a page with a tinted image in a link is shown on a 360×740 viewport
- **THEN** the image is fully inside the viewport and next to the link's text

#### Scenario: Scheme section
- **WHEN** a tinted image is inside an element with `data-tes-color-scheme="dark"` on a light page
- **THEN** the image is drawn in the dark value of the text color
