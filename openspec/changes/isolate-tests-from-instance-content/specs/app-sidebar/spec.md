# Spec Delta

## MODIFIED Requirements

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
