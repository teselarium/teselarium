# Tasks

## 1. External links list and its check

- [x] 1.1 Add `src/main/sections/external_links.ts` with the `ExternalLinkDefinition` type (id, label, web address, icon, reusing the section icon type) and `validateExternalLinks`, which returns one error per broken rule, each naming the link (pattern, duplicate id, empty label, address that is not `http:` or `https:`). Write the unit tests first in `external_links.test.ts` for each rule and for a valid list, and verify they pass with `npx vitest run src/main/sections`.
- [x] 1.2 Add the vanilla `EXTERNAL_LINKS` array with the GitHub entry (`https://github.com/teselarium/teselarium`, label `GitHub`), and a unit test that it passes `validateExternalLinks`. Verify with `npx vitest run src/main/sections`.
- [x] 1.3 Add `public/icons/github.svg`: one single-path SVG with an opaque mid-grey fill (about `#6e7681`). Verify the file loads at `/icons/github.svg` in `npm run dev` and is drawn in the sidebar in task 2.
- [x] 1.4 Check the array in `main.tsx` next to `validateRegistry`, and show its errors in `StartErrorScreen` under their own title, each naming the link. Extend `StartErrorScreen.test.tsx` for the new group, and verify with `npx vitest run src/main`.
- [x] 1.5 Document the array in `docs/modules/main/README.md` (the registry section and the file table). Verify that every file named in the document exists.

## 2. The sidebar rows

- [x] 2.1 Add `SidebarLinkItem.tsx`: a link that opens in a new tab with `noopener noreferrer`, built from `SidebarIconCell`, `SectionIcon` and `readSidebarRowClass`, with the label when expanded, the tooltip through `HoverTooltip` in the rail, and the accessible name `<label>, opens in a new tab`. Write its tests first in `SidebarLinkItem.test.tsx` (new-tab attributes, accessible name, no `aria-current`, no history entry, rail tooltip, expanded label), and verify they pass with `npx vitest run src/main/sidebar`.
- [x] 2.2 Add the external links list to `Sidebar.tsx` and `App.tsx`: its own `<nav aria-label="External links">` between `SectionList` and `ThemeList`, inside `SidebarItems`, in the sidebar and in the drawer, rendered only when the array is not empty. Extend `Sidebar.test.tsx` (order after About and before the theme control, no list for an empty array, the same list in the drawer), and verify with `npx vitest run src/main/sidebar src/App.test.tsx`.
- [x] 2.3 Update the existing tests that assume the theme control follows About, in `Sidebar.test.tsx` and `e2e/app_sidebar.spec.ts`, and add the helper for the new list to `e2e/app_layout.ts`. Verify that none of the old assertions is left by running `npx vitest run src/main/sidebar` and `npx playwright test e2e/app_sidebar.spec.ts --list`.
- [x] 2.4 Add e2e tests in `e2e/app_sidebar.spec.ts` for the new requirements: opens in a new tab with no `window.opener` and the app keeps its address; never the current item; GitHub then Theme order; the icons keep their left edge when collapsing; tooltip on hover and on focus in the rail; a 360×740 viewport with the drawer; a 915×412 viewport where scrolling shows the row and the toggle stays visible; a `@mobile` tap that leaves no tooltip; the mark visible and following the text color in light and dark. Verify with `npx playwright test e2e/app_sidebar.spec.ts`.
- [x] 2.5 Document the rows in `docs/modules/main/README.md` (the sidebar, "Fixed icon axis", "Short viewports" and the file table). Verify that the text matches the spec's names and order.

## 3. Home and About content

- [x] 3.1 Add the repository link to "Next steps" in `public/pages/home/index.md`, worded as the place to send feedback. Verify it in `npm run dev`: the link opens the repository in a new tab.
- [x] 3.2 Add the GitHub mark, as an image inside a link with the text `Teselarium on GitHub`, at the end of `public/pages/about/index.md`. Verify it in `npm run dev`: the mark and the text are visible in the light and the dark scheme, and the link opens the repository in a new tab. (Superseded by 3.6, which makes the mark follow the text color.)
- [x] 3.3 Add e2e tests in `e2e/app_pages.spec.ts`: the Home and About links open `https://github.com/teselarium/teselarium` in a new tab and have the same address as the sidebar's row; the About mark is visible in both color schemes and on a 360×740 viewport. Verify with `npx playwright test e2e/app_pages.spec.ts`.
- [x] 3.4 Mention the new links in `docs/modules/main/homepage/README.md` and `docs/modules/main/about/README.md`. Verify the text matches the pages.
- [x] 3.5 Add tinted images to pages: allow `data-tes-tint` on `<img>` in `page_sanitize_schema.ts`, share the tinted box with `SectionIcon.tsx` in one function, and add an `img` component to `page_markdown.tsx` that draws a marked image as that box (`1.25em` square, `role="img"` and `aria-label` from `alt`, hidden when `alt` is empty), leaving other images as they are. Write the tests first in `page_markdown.test.tsx` (kept attribute, mask and `currentColor`, accessible name, empty `alt`, plain image unchanged, `style` removed from the author's HTML, relative address resolved), and verify with `npx vitest run src/main/pages src/main/sidebar`.
- [x] 3.6 Use it in the About page: replace the image in `public/pages/about/index.md` with `<a href="https://github.com/teselarium/teselarium"><img src="../../icons/github.svg" alt="" data-tes-tint> Teselarium on GitHub</a>`. Verify it in `npm run dev`: the mark and the text have the same color in the light and the dark scheme.
- [x] 3.7 Extend the About tests in `e2e/app_pages.spec.ts`: the mark's color equals the link text's color in both color schemes, and on a 360×740 viewport it is inside the viewport; add an e2e test with a tinted image in a served page inside a `data-tes-color-scheme="dark"` section. Verify with `npx playwright test e2e/app_pages.spec.ts`.
- [x] 3.8 Document tinted images in `docs/modules/main/homepage/README.md` (the allowed HTML list and "Links and images", with the silhouette and the CORS limits), and update the About text in `docs/modules/main/about/README.md` and the mid-grey remark in the homepage doc. Verify the text matches the spec.

## 4. Release and verification

- [x] 4.1 Add `.changeset/add-github-links.md` with a `patch` bump and a one-line summary for the people who use or instantiate the app, following the "Bump rule" of `docs/releasing.md`. Verify with `npx changeset status`.
- [x] 4.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`, and verify that all pass.
