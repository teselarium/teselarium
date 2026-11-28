# About

The About section is a page section, always shown at the bottom of the sidebar. Its index page is `pages/about/index.md`, at `#/about`. An instantiation replaces that file to describe itself, and may add sibling pages (`pages/about/<page>.md`, at `#/about/<page>`).

About pages work like every page section: see [Pages](../homepage/README.md) for the files and addresses, the allowed HTML, links and images, and how pages share the mods' look.

The vanilla About page ends with the GitHub mark inside a link to the repository, with the text `Teselarium on GitHub`. The mark is a tinted image (`data-tes-tint`, see [Tinted images](../homepage/README.md#tinted-images)), so it takes the link's color in light and dark. The mark is `public/icons/github.svg`, referenced from the page as `../../icons/github.svg`, the same file the sidebar's GitHub row draws (see [External links](../README.md#external-links)).
