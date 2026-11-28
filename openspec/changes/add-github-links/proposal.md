# Proposal

## Why

The app has no way to reach the project's GitHub repository, where people can report problems, read the code and follow the project. The Home page asks for feedback but gives no place to send it. Mastodon, LinkedIn and other accounts will follow, and each should be one line to add, not a new piece of interface.

## What Changes

- The sidebar gets a list of external links, shown between the `footer` items (Settings and About) and the Theme control. Each row looks like a section item (icon cell, then label when expanded; in the rail, the label is its accessible name and tooltip) but is a plain link that opens in a new tab, without access to the app's window or address.
- The rows come from a new `EXTERNAL_LINKS` array, next to `VANILLA_SECTIONS` in `src/main/sections/`, which an instantiation edits. Each entry has an id, a label, a web address and an icon. The vanilla array holds one entry: GitHub, at `https://github.com/teselarium/teselarium`. The app checks the array before it starts, as it does the section registry.
- External links are not sections: they have no page or mod, no history entry and no `aria-current`, so the section registry keeps its two kinds of target.
- The GitHub mark ships as a monochrome SVG in `public/`, since lucide has no brand icons. The sidebar draws it with its existing tinted-image icon, in the item's text color.
- The vanilla Home page gets a link to the repository, in "Next steps", and the About page gets the GitHub mark with a link to the repository. Both are content edits: the "Vanilla pages" requirement leaves the pages' wording to the instance owner.
- Pages get tinted images: an `<img>` with `data-tes-tint` in a page's markdown is drawn as a mask in the page's text color, as the sidebar draws its icons, so a single-color SVG follows the text color and the app's light and dark choice. The About page's mark uses it. A page author cannot style anything (`style` is removed), so the app does it.
- On a phone viewport (narrow, touch) the rows appear in the drawer, as the Theme control does, and in the rail's scrolling area when the viewport is short. Where the pointer cannot hover, no tooltip is left on screen.
- Both color schemes: the sidebar's mark follows the item's text color, so it is legible in light and dark. The About page's mark is a tinted image too, so it follows the text color in both.
- No mod API change: the mod API version does not bump.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `app-pages`: a page's markdown may mark an image as tinted (`data-tes-tint` on `<img>`), which is drawn in the page's text color.
- `app-sidebar`: adds the external links list (its registry, its rows, its place after the `footer` items, how it behaves in the rail, the drawer and short viewports), and states that the Theme control comes after it.

## Impact

- Code: `src/main/sections/` (the new array and its check), `src/main/sidebar/` (the new row and list, placed in `Sidebar.tsx` for the sidebar and the drawer), `src/main.tsx` and `src/App.tsx` (pass the array to the sidebar and report its errors in `StartErrorScreen`), and `src/main/pages/` (the sanitizer's schema and the page's image rendering).
- Content: `public/pages/home/index.md`, `public/pages/about/index.md` and the new SVG files in `public/`.
- Docs: `docs/modules/main/README.md` (the sidebar, the registry and the file table), the pages doc (`docs/modules/main/homepage/README.md`: allowed HTML, images), and the Home and About page docs.
- Tests: unit tests of the array's check, the row and the tinted image; e2e tests in `e2e/app_sidebar.spec.ts` and `e2e/app_pages.spec.ts`, including a phone viewport and both color schemes.
- Dependencies: none.
- A changeset: a patch bump, since the app is 0.x and the change is not breaking (the Bump rule of `docs/releasing.md`).
