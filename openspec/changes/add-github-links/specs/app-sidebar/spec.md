# Spec Delta

## ADDED Requirements

### Requirement: External links list
The sidebar SHALL show a list of external links that an instantiation can change. Each link SHALL have an id, a label, a web address (`http:` or `https:`) and an icon (a lucide icon or an image, as for sections). Ids SHALL match `[a-z][a-z0-9_-]*` and SHALL be unique among the links. When the list breaks a rule, the app SHALL NOT start and SHALL report an error that names the link.

#### Scenario: Duplicate id
- **WHEN** the app starts with two external links with the id `github`
- **THEN** the app does not render the sidebar or the stage, and reports an error that names `github` as a duplicate

#### Scenario: Invalid id
- **WHEN** the app starts with an external link whose id is `My GitHub`
- **THEN** the app reports an error that names `My GitHub` and the allowed pattern

#### Scenario: Address that is not a web address
- **WHEN** the app starts with an external link `github` whose address is `javascript:alert(1)`
- **THEN** the app reports an error that names `github` and says the address must be an `http:` or `https:` address

#### Scenario: Empty label
- **WHEN** the app starts with an external link `github` whose label is empty
- **THEN** the app reports an error that names `github` and says the label is empty

### Requirement: Vanilla external links
The vanilla list SHALL hold one link: GitHub, to `https://github.com/teselarium/teselarium`, with the GitHub mark as its icon.

#### Scenario: Vanilla sidebar
- **WHEN** the vanilla sidebar is expanded on a 1280×800 viewport
- **THEN** the sidebar shows one external link named `GitHub`, after About and before the theme control

### Requirement: External link rows
The sidebar SHALL show one row per external link, in the list's order, after the `footer` items and before the theme control. A row SHALL be a link to the link's address that opens in a new browsing context, without giving the opened page access to the app's window or address. With no external links, the sidebar SHALL show no row and no space for them.

#### Scenario: Opens in a new tab
- **WHEN** the user activates the GitHub row
- **THEN** `https://github.com/teselarium/teselarium` opens in a new tab, and the opened page has no `window.opener`

#### Scenario: Between About and the theme control
- **WHEN** the vanilla sidebar is expanded
- **THEN** the item after About is the GitHub link, and the item after it is the theme control

#### Scenario: No external links
- **WHEN** an instantiation's list of external links is empty
- **THEN** the sidebar shows no external link row and the item after About is the theme control

### Requirement: External links are not sections
Activating an external link's row SHALL add no history entry and leave the visible page or sandbox as it is. The row SHALL never be marked as the current item.

#### Scenario: App keeps its place
- **WHEN** the Home page is shown and the user activates the GitHub row
- **THEN** the app's tab keeps its address and the Home page, and no history entry is added

#### Scenario: Never the current item
- **WHEN** the Home page is shown
- **THEN** the Home item is the current one, and no external link row has `aria-current`

### Requirement: External link rows in every sidebar state
An external link's row SHALL have the look of a section item: its icon first, in the same icon cell, and expanded, its label to the right. In the rail it SHALL show the icon only, with a tooltip with the link's label. The accessible name SHALL be the label followed by `opens in a new tab`. The row SHALL be shown in the drawer of a narrow viewport and SHALL scroll with the section items on a short viewport. The tooltip SHALL open only where the primary pointer can hover.

#### Scenario: Expanded row
- **WHEN** the sidebar is expanded
- **THEN** the GitHub row shows the GitHub mark and then the text `GitHub`, and its accessible name is `GitHub, opens in a new tab`

#### Scenario: Tooltip in the rail
- **WHEN** the sidebar is collapsed and the pointer rests on the GitHub icon
- **THEN** a tooltip with the text `GitHub` is shown

#### Scenario: Tooltip on focus
- **WHEN** the sidebar is collapsed and the GitHub row receives keyboard focus
- **THEN** a tooltip with the text `GitHub` is shown

#### Scenario: Tap on a phone
- **WHEN** on a 375×700 touch-only viewport, the sidebar is open over the content and the user taps the GitHub row
- **THEN** the repository opens in a new tab and no tooltip is shown

#### Scenario: Drawer on a phone viewport
- **WHEN** the user expands the sidebar on a 360×740 viewport
- **THEN** the drawer shows the GitHub row after About and before the theme control, and no part of the row is outside the viewport

#### Scenario: Short viewport
- **WHEN** the sidebar is expanded on a 915×412 viewport
- **THEN** the "Collapse sidebar" button is fully inside the viewport, and scrolling the sidebar's items brings the GitHub row and the theme control into view

#### Scenario: Mark follows the color scheme
- **WHEN** the color scheme changes from `light` to `dark`
- **THEN** the GitHub mark is drawn in the dark value of the item's text color, and it is visible in both color schemes

## MODIFIED Requirements

### Requirement: Sidebar buttons keep their place
The hamburger button, every section item's icon, every external link's icon, the theme control and the collapse toggle SHALL each keep the same horizontal position when the sidebar changes between expanded and collapsed, and the hamburger button SHALL also keep its position when the sidebar is hidden or shown again. In the expanded sidebar, labels SHALL be shown to the right of the icons.

#### Scenario: Collapse does not move the icons
- **WHEN** the sidebar is expanded on a 1280×800 viewport and the user collapses it
- **THEN** the hamburger button's, the Mods icon's, the GitHub icon's, the theme control's and the collapse toggle's left edges are where they were before, within 1 pixel

#### Scenario: Hiding does not move the hamburger
- **WHEN** the sidebar is expanded and the user presses the hamburger button
- **THEN** the hamburger button's bounding box is where it was before, within 1 pixel

### Requirement: Theme control in the sidebar
The sidebar SHALL show the theme control (see `theme`) after the `footer` items and the external links. It SHALL be a button, not a section item: it SHALL never be marked as the current item. Its icon SHALL show the current choice: a sun and moon for System, a sun for Light, a moon for Dark. Expanded, it SHALL show the label `Theme`. In every state a tooltip SHALL name it and the current choice, and each change SHALL be announced to assistive technologies.

#### Scenario: Below About
- **WHEN** the vanilla sidebar is expanded
- **THEN** the item after About is the GitHub link, and the item after it is a button whose accessible name says `Theme` and the current choice

#### Scenario: Tooltip in the rail
- **WHEN** the sidebar is collapsed, the choice is Dark and the pointer rests on the theme control
- **THEN** a tooltip with the text `Theme: Dark` is shown

#### Scenario: Tooltip when expanded
- **WHEN** the sidebar is expanded, the choice is Light and the pointer rests on the theme control
- **THEN** a tooltip with the text `Theme: Light` is shown
