# Design

## Context

See proposal.md for why. The pieces this touches today:

- The sidebar's rows come from `VANILLA_SECTIONS` (`src/main/sections/vanilla_sections.ts`), checked by `validateRegistry` in `main.tsx` before the stage exists. A broken registry shows `StartErrorScreen` instead of the app. A section's target is a page or a mod link, and its item is tied to history and `aria-current` (`SidebarItem.tsx`).
- `Sidebar.tsx` renders the `main` and `footer` items in `SectionList`, then the theme control in `ThemeList`, both inside the one scrolling area `SidebarItems`, for the sidebar and for the drawer.
- Every row starts with `SidebarIconCell`, and `readSidebarRowClass` gives the row its look. A section's icon is a lucide icon or an image drawn as a `currentColor` mask (`SectionIcon.tsx`).
- Tooltips go through `HoverTooltip`, so a tap on a phone leaves none.
- lucide-react 1.61 has no brand icons.
- Pages are markdown. Their links to other sites already open in a new tab with `noopener noreferrer` (`page_markdown.tsx`), and `data-tes-color-scheme` on a page's element forces a color scheme inside it; it does not switch an image by the app's scheme.

## Goals / Non-Goals

**Goals:**

- One place to add or remove an external link: one entry of one array, with no change to the sidebar's code.
- External link rows that look and behave like the other rows in every sidebar state, with no new layout rule.
- One GitHub mark file, shared by the sidebar and the About page.

**Non-Goals:**

- Links in a footer across the page, or in the stage bar.
- Showing the links on the Settings page, or letting the user hide them.
- A new kind of section target. Sections keep a page or a mod link.
- Fetching icons from the network or a brand-icon library.

## Decisions

### A separate `EXTERNAL_LINKS` array, not a third kind of section target

`src/main/sections/external_links.ts` holds `EXTERNAL_LINKS` and `validateExternalLinks`, next to `vanilla_sections.ts`. `main.tsx` checks both and passes the links to `App` and then `Sidebar`, as it does the sections. The errors join `StartErrorScreen` as a third titled group, each error naming the link.

Alternatives:

- **`{ href }` as a section target.** Reuses the registry and the sidebar's list, but sections carry history, `aria-current`, page folders, Settings switches and a stage route (`buildStageRouting`). A link would have to switch each of those off, and every future reader of a section would have to ask whether it is a real one. Rejected: it mixes two concepts (Single Responsibility).
- **A hard-wired GitHub row.** The cheapest now, but Mastodon or LinkedIn would then mean new sidebar code each time. Rejected by the user.

The link's icon reuses the section icon type (`SectionIcon`: lucide or image, with `tint`), so no second icon model exists and a lucide icon still works for a generic link.

### A new `SidebarLinkItem`, sharing the row look

A new component, `SidebarLinkItem.tsx`, renders `<li>` > `<a href target="_blank" rel="noopener noreferrer">` with `SidebarIconCell`, `SectionIcon`, `readSidebarRowClass` and the same expanded label or rail tooltip. It does not extend `SidebarItem`: that one's props are a section, an `onActivate` and `isCurrent`, none of which apply. What both share (the cell, the row class, the icon, the tooltip) is already in modules, so nothing is copied (DRY).

The accessible name is the label plus a visually hidden `opens in a new tab`, so a screen reader user knows the row leaves the app. The tooltip text is only the label, which is part of that name, as the conventions ask. The row has a plain click: no `preventDefault`, no history. A middle click, `Ctrl+click` and a long press on a phone work as for any link, with no extra code.

### Its own list in the same scrolling area

`Sidebar.tsx` renders `ExternalLinkList` (a `<ul>` with the `LIST_CLASS` used by the others) between `SectionList` and `ThemeList`, inside `SidebarItems`, for the sidebar and for the drawer. The list is a separate `<ul>` and not part of the `<nav aria-label="Sections">`: those are not sections, and the landmark's name would then be wrong. It is its own `<nav aria-label="External links">`, rendered only when the array is not empty, so an empty array leaves no gap. It lives inside the scrolling area, so on a short viewport the first row and the collapse toggle stay put (the "Sidebar fits short viewports" requirement holds with no change).

The spacing is the one of `ThemeList` (`pt-1`), so rows do not drift when a list is added or removed.

### One SVG, in `public/icons/github.svg`

lucide has no GitHub icon, and adding a brand-icon package for one mark would add a dependency for no other reason. The mark ships as `public/icons/github.svg`, a single-path monochrome SVG with an opaque fill, and is referenced as an image with `tint` left on. The tinted mask only reads the shape's alpha, so the fill does not matter in the sidebar.

The About page uses the same file as an `<img>` inside the link, where the fill does show. A mid-grey fill (about `#6e7681`) reads on both the light and the dark canvas, so one file serves both color schemes, and no second dark file or script is needed. The check is part of the tests: the About page's mark is visible in both schemes. The tinted mask loads the file by its address relative to the app, as `SectionIcon` already does.

Alternative: a second, white file for dark, chosen with `data-tes-color-scheme`. Rejected: that attribute forces a scheme for the element's whole subtree rather than following the app's, so it cannot swap an image.

### Home and About content

Home gets one bullet in "Next steps": a link to the repository, worded as the place to send feedback (the page already asks for it). About ends with a short paragraph: the mark as an image inside a link to the repository, with the text `Teselarium on GitHub` beside it, so the link has a text name. These are markdown edits, with no code, and the "Vanilla pages" requirement leaves their wording to the instance owner, so no `app-pages` requirement changes.

### Where the address is kept

The repository's address appears in three places: the array, the Home page and the About page. The pages are content that an instantiation rewrites, so they cannot read the array, and a build step to inject it would be heavier than the duplication. The e2e test reads the address from the rendered pages and the sidebar and expects the same one, so a mismatch fails.

## Risks / Trade-offs

- [A mid-grey mark is less crisp than a themed one on the About page] → It is decorative next to a text link, so the text carries the meaning; the sidebar's mark follows the text color exactly.
- [A row that leaves the app looks like a section] → The hidden `opens in a new tab` name and the spec's no-`aria-current` rule; the link is also a separate `<nav>` with its own name.
- [An instantiation with many links makes the sidebar tall] → The links share the scrolling area, so a tall list scrolls on a short viewport and never pushes the toggle out.
- [The address is repeated in three places] → An e2e test compares them (above).
- [`http:` addresses in the array] → Allowed by the spec, since an instantiation may link its own intranet; `javascript:` and other schemes are rejected at start.

## Open Questions

None.
