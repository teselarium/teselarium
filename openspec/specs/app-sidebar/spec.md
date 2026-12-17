# app-sidebar Specification

## Purpose

Lets users move between the parts of the app from a left sidebar built from a section registry that instantiations can change: which sections exist, their icons and targets, which one is active, how switching between them keeps each section's place, and how the sidebar expands, collapses, hides and resizes.

## Requirements

### Requirement: Section registry
The sidebar SHALL be built from a section registry. Each section SHALL have an id, a label, an icon, a target (a page, or a mod link), a group (`main` or `footer`), whether it is optional, and whether it is coming soon. Ids SHALL match `[a-z][a-z0-9_-]*`, SHALL be unique, and SHALL NOT be `run`. When the registry breaks a rule, the app SHALL NOT start and SHALL report an error that names the section.

#### Scenario: Reserved id
- **WHEN** the app starts with a registry holding a section with the id `run`
- **THEN** the app does not render the sidebar or the stage, and reports an error that names the section `run` and says the id is reserved

#### Scenario: Duplicate id
- **WHEN** the app starts with a registry holding two sections with the id `guides`
- **THEN** the app reports an error that names `guides` as a duplicate

#### Scenario: Invalid id
- **WHEN** the app starts with a registry holding a section with the id `My Guides`
- **THEN** the app reports an error that names `My Guides` and the allowed pattern

### Requirement: Vanilla sections with Tiles and Collections
The vanilla registry SHALL hold, in the `main` group and in this order: Home (a page, always shown), Tiles (the mod link `tile_explorer`, optional), Collections (the mod link `collection_explorer`, optional), Mods (the mod link `mod_explorer`, optional), Mosaics (the mod link `mosaic_explorer`, optional) and Guides (a page, optional); and in the `footer` group: Settings (a page, always shown) and About (a page, always shown). The `footer` group SHALL be shown right after the `main` group, with a divider between them.

#### Scenario: Vanilla sidebar
- **WHEN** the vanilla app is opened for the first time on a 1280×800 viewport
- **THEN** the sidebar's navigation lists Home, Tiles, Collections, Mods, Mosaics and Guides, then Settings and About below them

#### Scenario: Footer follows the main group
- **WHEN** the vanilla sidebar is shown on a 1280×1200 viewport
- **THEN** a divider is between Guides and Settings, and the space between Guides' item and Settings' item is less than twice the height of an item

#### Scenario: Tiles opens the tile explorer
- **WHEN** the user clicks the Tiles item in the vanilla sidebar
- **THEN** the tile explorer is the visible mod, the address is `#/run?mod=tile_explorer` and the Tiles item is the current one

#### Scenario: Collections opens the collection explorer
- **WHEN** the user clicks the Collections item in the vanilla sidebar
- **THEN** the collection explorer is the visible mod, the address is `#/run?mod=collection_explorer` and the Collections item is the current one

#### Scenario: Mosaics opens the mosaic explorer
- **WHEN** the user clicks the Mosaics item in the vanilla sidebar
- **THEN** the mosaic explorer is the visible mod, the address is `#/run?mod=mosaic_explorer` and the Mosaics item is the current one

#### Scenario: All items on a phone
- **WHEN** the vanilla app is opened on a 360×740 viewport and the user opens the sidebar
- **THEN** every item, Collections included, is shown without scrolling sideways

### Requirement: Section icons
Each sidebar item SHALL show its section's icon before its label. An icon SHALL be a lucide icon or an image. An image SHALL be drawn in the item's text color, following the color scheme, unless the section sets it not to be tinted, in which case it SHALL be drawn with its own colors. Icons SHALL be decorative: the item's accessible name SHALL be the label.

#### Scenario: Lucide icon
- **WHEN** the vanilla sidebar is shown
- **THEN** each item holds an icon element before its label, and the Mods item's accessible name is `Mods`

#### Scenario: Tinted image follows the color scheme
- **WHEN** a section's icon is a monochrome SVG image without the no-tint setting, and the color scheme changes from `light` to `dark`
- **THEN** the icon is drawn in the dark value of the item's text color

#### Scenario: Full-color image
- **WHEN** a section's icon is an image with the no-tint setting
- **THEN** the icon is an `<img>` showing the image's own colors

### Requirement: Sections of switched-off mods
A section whose target is a default mod that the instantiation switched off SHALL NOT be part of the app: it SHALL be shown neither in the sidebar nor on the Settings page.

#### Scenario: Explorer switched off
- **WHEN** `mod_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Mods item and the Settings page has no Mods switch

#### Scenario: Collection explorer switched off
- **WHEN** `collection_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Collections item and the Settings page has no Collections switch

#### Scenario: Tile explorer switched off
- **WHEN** `tile_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Tiles item and the Settings page has no Tiles switch

#### Scenario: Mosaic explorer switched off
- **WHEN** `mosaic_explorer` is switched off in the default mod settings
- **THEN** the sidebar has no Mosaics item and the Settings page has no Mosaics switch

### Requirement: Section navigation
Activating a section's item SHALL add a history entry and show, in the state it was left in: the last sandbox or page seen in that section, when the user comes from another section and it is still open; otherwise the section's start. Activating the item of the section already shown SHALL show its start. A mod section's start SHALL be its root sandbox while it is open, or a new one. A page section's start SHALL be its index page. No frame SHALL be reloaded.

#### Scenario: Back where you left off
- **WHEN** the user opens Mods, selects a mod in the explorer so the mod viewer is shown, opens Home, and then opens Mods again
- **THEN** the mod viewer is visible in the state it was left in, and its frame was not reloaded

#### Scenario: Activating the current section returns to its start
- **WHEN** the mod viewer opened from the explorer is visible and the user activates Mods
- **THEN** the mod explorer that was opened from Mods is visible in the state it was left in

#### Scenario: One explorer for repeated visits
- **WHEN** the user opens Mods, Home, Mods, Home and Mods again
- **THEN** the page holds exactly one mod explorer frame

#### Scenario: Closed root opens a new one
- **WHEN** the user closes the mod explorer opened from Mods and then opens Mods again
- **THEN** a new mod explorer sandbox is visible

#### Scenario: Last page of a page section
- **WHEN** the user is on `#/guides/first_steps`, opens Home, and opens Guides again
- **THEN** the address is `#/guides/first_steps` and that page is shown

#### Scenario: Back after switching sections
- **WHEN** the user opens Mods, then Home, then Mods, and presses the browser's back button
- **THEN** the Home page is shown, and pressing back again shows the mod explorer

### Requirement: Active section
The item of the section that the shown page or sandbox belongs to SHALL be marked as the current one (`aria-current="page"`). A page belongs to its section. A sandbox SHALL belong to the section whose item opened it, or to its opener's section when a mod opened it, or, for a link typed or followed in the page, to the section whose mod link it exactly equals, or to none. The section SHALL be kept with the history entry and restored after a reload.

#### Scenario: Viewer keeps Mods active
- **WHEN** the mod explorer opened from Mods opens the mod viewer
- **THEN** the Mods item is the current one

#### Scenario: Kept after a reload
- **WHEN** the mod viewer opened from the explorer is visible and the app page is reloaded
- **THEN** the Mods item is the current one

#### Scenario: Link to another mod
- **WHEN** the app is opened at the run link of a mod
- **THEN** no sidebar item is the current one

#### Scenario: Typed link to a section's mod
- **WHEN** the app is opened at `#/run?mod=mod_explorer`
- **THEN** the Mods item is the current one

### Requirement: Sidebar states
The sidebar SHALL be expanded, collapsed or hidden. Its first row SHALL have a hamburger button at its left that is always visible. It SHALL hide the sidebar from either other state, and SHALL show it again in the state it was in before. The hidden sidebar SHALL shrink to a chip that holds only the hamburger button, in the same place. The expanded sidebar SHALL have a button that collapses it, and the collapsed sidebar a button that expands it. Changing the state SHALL NOT reload any frame.

#### Scenario: Hide and restore
- **WHEN** the sidebar is collapsed and the user presses the hamburger button twice
- **THEN** after the first press no sidebar item is visible and the hamburger button is visible, and after the second press the sidebar is collapsed again

#### Scenario: Hamburger state
- **WHEN** the sidebar is hidden
- **THEN** the hamburger button has `aria-expanded="false"` and the accessible name `Show sidebar`

#### Scenario: Hidden sidebar leaves the width to the frame
- **WHEN** a mod is visible on a 1280×800 viewport and the user hides the sidebar
- **THEN** the mod's frame was not reloaded, and its left edge is left of the hamburger button's right edge

#### Scenario: Collapse keeps mods running
- **WHEN** a mod is visible and the user collapses the sidebar
- **THEN** the mod's frame was not reloaded and is wider than before

### Requirement: Collapsed icon rail
The collapsed sidebar SHALL show each item's icon only, in a rail wide enough for square icons. Hovering or focusing an item in the rail SHALL show a tooltip with the section's label.

#### Scenario: Tooltip on hover
- **WHEN** the sidebar is collapsed and the pointer rests on the Guides icon
- **THEN** a tooltip with the text `Guides` is shown

#### Scenario: Tooltip on focus
- **WHEN** the sidebar is collapsed and the Guides item receives keyboard focus
- **THEN** a tooltip with the text `Guides` is shown

### Requirement: Resize the sidebar
On viewports at least 768px wide, the expanded sidebar SHALL have a resize handle on its right edge. Dragging it SHALL set the width between 200px and the smaller of 400px and the viewport's width minus 784px, so the main area keeps at least 784px beside it. Dragging it narrower than 160px SHALL collapse the sidebar at once, without waiting for the release. The handle SHALL be a focusable separator whose arrow keys change the width by 16px. The visible frame SHALL follow the width without reloading.

#### Scenario: Drag wider
- **WHEN** the expanded sidebar is 240px wide on a 1280×800 viewport and the user drags its handle 100px to the right
- **THEN** the sidebar is 340px wide and the visible mod's frame is 100px narrower and was not reloaded

#### Scenario: Width is clamped
- **WHEN** the user drags the handle to 600px on a 1280×800 viewport
- **THEN** the sidebar is 400px wide

#### Scenario: The main area keeps 784px
- **WHEN** the stored sidebar is expanded at 400px and the app is opened on a 1100×800 viewport
- **THEN** the sidebar is 316px wide, and widening the viewport to 1280px makes it 400px wide

#### Scenario: Drag to collapse
- **WHEN** the user drags the handle to 120px, still holding it
- **THEN** the sidebar is collapsed, and it stays collapsed once the handle is released

#### Scenario: Drag back before releasing
- **WHEN** the user drags the handle to 120px and, still holding it, back to 300px, and releases it
- **THEN** the sidebar is expanded and 300px wide

#### Scenario: Resize with the keyboard
- **WHEN** the handle has focus and the user presses the right arrow key
- **THEN** the sidebar is 16px wider and the handle's `aria-valuenow` says the new width

#### Scenario: Drag over a mod's frame
- **WHEN** the user drags the handle to the right across the visible mod's frame
- **THEN** the sidebar keeps following the pointer until it is released

### Requirement: Expand the rail by dragging
On viewports at least 768px wide, the collapsed sidebar SHALL have the same resize handle on the rail's right edge. Dragging it to 160px or wider SHALL expand the sidebar at once, which then follows the pointer as when resizing. Releasing it narrower than 160px SHALL leave the sidebar collapsed. The handle's right arrow key SHALL expand the sidebar.

#### Scenario: Drag to expand
- **WHEN** the sidebar is collapsed and the user drags its handle to 300px and releases it
- **THEN** the sidebar is expanded and 300px wide

#### Scenario: Short drag stays collapsed
- **WHEN** the sidebar is collapsed and the user drags its handle to 120px and releases it
- **THEN** the sidebar is collapsed

#### Scenario: Expand with the keyboard
- **WHEN** the sidebar is collapsed, its handle has focus and the user presses the right arrow key
- **THEN** the sidebar is expanded

### Requirement: Sidebar layout is remembered
On viewports at least 984px wide, the sidebar's state (expanded, collapsed or hidden), the state hidden came from, and its width SHALL be kept in the app's storage, under a key that no mod storage slot can use, and restored when the app is opened again. A missing or invalid stored value SHALL give an expanded sidebar of 240px. When the storage cannot be read or written, the layout SHALL still apply until the page is closed.

#### Scenario: Collapsed after a reload
- **WHEN** the user collapses the sidebar and reloads the app page
- **THEN** the sidebar is collapsed

#### Scenario: Width after a reload
- **WHEN** the user resizes the sidebar to 320px and reloads the app page
- **THEN** the sidebar is 320px wide

#### Scenario: Invalid stored layout
- **WHEN** the stored sidebar layout is `"wide"`
- **THEN** the sidebar is expanded and 240px wide

#### Scenario: Mods cannot reach the layout
- **WHEN** the user collapsed the sidebar and a running mod sends `storage.get` with any key
- **THEN** the result is never the stored sidebar layout

### Requirement: Compact viewports
On viewports from 768px to 983px wide, where a 200px sidebar would leave the main area less than 784px, a sidebar stored as expanded SHALL show its icon rail, as when collapsed, without reloading any frame. A sidebar stored as collapsed or hidden SHALL keep its state. Widening the viewport to at least 984px SHALL restore the stored layout, and narrowing it under 768px SHALL apply the narrow viewports' rules.

#### Scenario: Narrowing the window
- **WHEN** a mosaic whose three capsules fit beside the icon rail on an 860px wide window is visible with the sidebar expanded at 240px, and the window narrows from 1280px to 860px wide
- **THEN** the sidebar shows its icon rail, the mod's frame was not reloaded, the stage bar shows the mod, collection and mosaic capsules, and its folded capsule was never shown while the window narrowed

#### Scenario: Widening the window from a narrow viewport
- **WHEN** the stored sidebar is expanded at 240px, a mosaic is visible on a 767px wide window, and the window widens to 1024px
- **THEN** the sidebar is never expanded while the window is narrower than 984px, it is expanded at 984px, and it is 240px wide at 1024px

#### Scenario: Opening the app on a compact viewport
- **WHEN** the stored sidebar is expanded at 240px and a link to a mosaic whose three capsules fit beside the icon rail on an 860px wide window opens the app on an 860×800 viewport
- **THEN** the sidebar shows its icon rail and the stage bar shows the three capsules

#### Scenario: Collapsed or hidden sidebar
- **WHEN** the stored sidebar is collapsed or hidden and the window narrows from 1280px to 860px
- **THEN** the sidebar keeps its state

#### Scenario: Phone viewport
- **WHEN** the stored sidebar is expanded and the app is opened on a 360×740 viewport
- **THEN** the narrow viewports' rules apply: the sidebar is collapsed, has no resize handle, and expanding it opens it over the content

### Requirement: Expanding on a compact viewport
On a compact viewport, the user SHALL still be able to expand the sidebar inline, 200px wide, with its button, `Ctrl+B` or its handle, without reloading any frame. Nothing done on a compact viewport SHALL be stored.

#### Scenario: The user expands it
- **WHEN** the sidebar shows its rail on an 860×800 viewport and the user presses `Ctrl+B`
- **THEN** the sidebar is expanded inline at 200px, the visible frame was not reloaded, and reloading the app page shows the rail again

### Requirement: Narrow viewports
On viewports narrower than 768px, the sidebar SHALL start collapsed whatever is stored, and SHALL have no resize handle. Expanding it SHALL open it over the content with a backdrop, without changing the visible frame's size. The open sidebar SHALL start with the same first row, its hamburger button where the rail's is. Choosing a section, activating the backdrop or pressing Escape SHALL collapse it again. Nothing done on a narrow viewport SHALL be stored.

#### Scenario: Starts collapsed
- **WHEN** the stored layout is expanded and the app is opened on a 375×700 viewport
- **THEN** the sidebar is collapsed and has no resize handle

#### Scenario: Expand over the content
- **WHEN** the user expands the sidebar on a 375×700 viewport while a mod is visible
- **THEN** the sidebar's labels are shown over the mod's frame, and the frame's width is unchanged

#### Scenario: Open sidebar keeps the first row
- **WHEN** the user expands the sidebar on a 375×700 viewport
- **THEN** the open sidebar shows a hamburger button and the `Teselarium` heading, and that hamburger button is where the rail's was, within 1 pixel

#### Scenario: Escape closes the drawer
- **WHEN** the expanded sidebar is open over the content on a 375×700 viewport and the user presses Escape
- **THEN** the sidebar is collapsed

### Requirement: Keyboard shortcut
Pressing `Ctrl+B`, or `Cmd+B` on macOS, while the app's page has focus SHALL toggle the sidebar between expanded and collapsed, and SHALL show a hidden sidebar in the state it was in before.

#### Scenario: Toggle with the keyboard
- **WHEN** the sidebar is expanded, the app's page has focus and the user presses `Ctrl+B`
- **THEN** the sidebar is collapsed

### Requirement: Coming-soon sections are disabled
A coming-soon section SHALL be shown in the sidebar as a disabled item that says it is coming soon, and SHALL NOT navigate when activated. The vanilla registry SHALL have no coming-soon section.

#### Scenario: An instantiation's coming-soon section
- **WHEN** an instantiation's registry has an optional section `Example Section` marked as coming soon, and the user clicks its item
- **THEN** the item has `aria-disabled="true"`, its tooltip or label says `Coming soon`, and the visible page or sandbox does not change

#### Scenario: No coming-soon item in the vanilla app
- **WHEN** the vanilla sidebar is shown
- **THEN** no item says `Coming soon`

### Requirement: Sidebar heading row
The sidebar's first row SHALL hold the hamburger button and then the `Teselarium` level 1 heading. The app SHALL have no header above the sidebar and the main area. The heading SHALL be visible only while the sidebar is expanded, and SHALL stay the page's accessible heading in every state.

#### Scenario: No app header
- **WHEN** the vanilla app is opened on a 1280×800 viewport
- **THEN** the page has no `banner` landmark, and the sidebar's first row holds the hamburger button followed by the `Teselarium` heading

#### Scenario: Heading in the rail
- **WHEN** the sidebar is collapsed
- **THEN** the `Teselarium` text is not visible, and the page still has a level 1 heading named `Teselarium`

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

### Requirement: Catalog kind icons
The Tiles, Collections, Mods and Mosaics items SHALL each show the icon of their catalog kind: a single tile, a rounded square with two lines of text, for tiles; and the same ones the stage bar and its lists show (see `stage-bar` and `combination-pickers`) for the others: loose shapes for collections, a dashed square with an arrow entering it towards its bottom right for mods, and a tile holding arranged shapes for mosaics. The tile, collection and mod icons SHALL be drawn with lines in the item's text color; the mosaic icon has its own colors (below). All four SHALL be the size of the other icons.

#### Scenario: Same icon in the sidebar and the stage bar
- **WHEN** a combination sandbox is visible
- **THEN** the mod capsule's icon has the same drawing as the Mods item's icon, the collection capsule's as the Collections item's, and the mosaic capsule's as the Mosaics item's

#### Scenario: Icons follow the text color
- **WHEN** the color scheme changes from `light` to `dark`
- **THEN** the Mods item's icon and the Tiles item's icon are drawn in the dark value of the item's text color

### Requirement: Colored mosaic icon
The mosaic icon SHALL be a tile outlined in the item's text color at a quarter of its opacity and filled with it at a tenth, holding four filled shapes in the theme's primary, secondary, destructive and warning colors, made more saturated. Where it sits on the accent background in the dark color scheme, its shapes SHALL be darkened towards the accent's text color, so they keep their contrast.

#### Scenario: Mosaic icon follows the color scheme
- **WHEN** the color scheme changes from `light` to `dark`
- **THEN** the Mosaics item's shapes are drawn from the dark values of their theme colors

#### Scenario: Mosaic icon on the current item
- **WHEN** the color scheme is `dark` and the Mosaics item is the current one
- **THEN** its shapes are darker than on a Mosaics item that is not current

### Requirement: Sidebar tooltips need a pointer that can hover
The sidebar's tooltips (its items' labels in the rail, the theme control's choice) SHALL open only on a device whose primary pointer can hover. On a device that cannot, tapping an item or the theme control SHALL NOT leave a tooltip on screen. Each tooltip's text SHALL also be in its element's accessible name.

#### Scenario: Tap a rail icon on a phone
- **WHEN** on a touch-only phone, with the sidebar collapsed, the user taps the Mods icon
- **THEN** the Mods section is shown and no tooltip is shown

#### Scenario: Tooltip on a desktop
- **WHEN** on a desktop, with the sidebar collapsed, the pointer rests on the Guides icon
- **THEN** a tooltip with the text `Guides` is shown

### Requirement: Sidebar fits short viewports
When the sidebar is taller than the space it has, its section items and the theme control SHALL scroll inside it, while its first row (the hamburger button and the heading) and the button that collapses or expands it stay visible and usable. This SHALL hold in the expanded and collapsed states.

#### Scenario: Landscape phone
- **WHEN** the sidebar is expanded on a 915×412 viewport
- **THEN** the "Collapse sidebar" button is fully inside the viewport, and pressing it collapses the sidebar
- **AND** scrolling the sidebar's items brings the theme control into view

#### Scenario: Tall viewport does not scroll
- **WHEN** the sidebar is expanded on a 1280×800 viewport
- **THEN** the sidebar's items cannot scroll

### Requirement: Drawer has no extra close button
The sidebar opened over the content on a narrow viewport SHALL have no close button of its own. Its hamburger button (see "Sidebar states"), its backdrop and the Escape key (see "Narrow viewports") SHALL close it.

#### Scenario: Only the hamburger button
- **WHEN** the user expands the sidebar on a 375×700 viewport
- **THEN** the open sidebar has no button named "Close", and pressing its hamburger button closes the drawer
