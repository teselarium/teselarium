# Proposal

## Why

The default mods don't look like parts of one app. The three viewers use three page layouts: the mod viewer puts its title above its card, the collection and mosaic viewers inside it. The mosaic viewer shows five large headings for one-line contents and puts "Open mosaic", its main action, below the permissions table. Titles that open another viewer are ghost buttons that look like plain text. Each mod builds its own badges, alerts and sections, and copies layout CSS from another mod with a "keep both copies alike" comment, because a default mod can't import another mod's files.

`unify-app-and-mod-look` gives the base stylesheet the pieces a coherent layout needs (data lists, link buttons, tabs, icons in buttons). This change gives the default mods one shared interface built on them, and redesigns the viewers and explorers with it. It stays internal to the default mods: whether these parts are worth offering to other mod authors will be decided once they've been used here.

## What Changes

- **A shared interface folder, `default_mods/ui/`**: the parts the default mods share, each with its styles and a function that builds it: page header, action row, card grid, data list, empty state, badges, alerts, the stacking table, and icons. A part is added only when a default mod uses it. It isn't a mod: the build doesn't serve it, and each default mod bundles what it imports from it. A default mod may import from `default_mods/ui/` and from npm packages, and still nothing else outside its folder.
- **One page layout for the viewers**: the mod, collection and mosaic viewers each start with a header card (the tile viewer keeps its single card, and gets the same parts inside it): the title as the page's heading, its badges, its description, its source, and the viewer's actions, the main one first. The details follow as data lists, in cards.
- **Mosaic viewer**: the mod and the collection become two cards side by side (stacked on a phone), config and aliases become one "Details" card, and empty values are shown as empty states instead of "(none)" under a heading.
- **Titles that open a viewer look like links**: the mosaic viewer's mod and collection titles and the collection viewer's tile names use the `link` button variant.
- **Explorers**: each card shows its title, badges, description and actions in the same order, with the actions at the bottom, lined up across the cards of a row.
- **Icons on actions**: Open, View, Edit, Check, Download, Import, Add and Remove show a `lucide` icon before their text. The icon is decorative: the accessible name stays the text.
- The explorers' `build…Item` functions, which build a grid cell holding a card, are renamed so "item" means only the item part.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `default-mod-build`: the `ui/` folder of `default_mods/` is not a mod and is not served, and default mods may import it.
- `default-mods`: the default mods' own styles and the shared parts take every color, border, background, font, radius and shadow from the theme's tokens; the viewers share one page layout; titles that open a viewer are link buttons; details are data lists; empty values are empty states; explorer cards share one layout; actions have icons.

## Impact

- **Code**: new `default_mods/ui/`; every default mod's `src/` (viewers, explorers, their tests and look cases); `build/default_mod_build.ts` and the default mods Vite plugin (skip `ui/`, allow its imports, rebuild the mods in dev when it changes); `.oxlintrc.json` (allow imports from `default_mods/ui/`); `vite.config.ts` (a Vitest project for `default_mods/ui/**/*.test.ts`); `tsconfig.default_mods.json` if it needs the new folder.
- **Dependencies**: adds `lucide` (ISC). It and `lucide-react` are both pinned to the exact version `1.61.0` (`lucide-react` was `^1.61.0`) and updated together. Each default mod bundles only the icons it imports.
- **Docs**: `default_mods/README.md` (the `ui/` folder and the import rule), the default mods' component docs under `docs/modules/`, and the theme README, which no longer calls the default mods short examples of plain HTML and points to the book list sample instead.
- **Phones and color schemes**: every layout requirement has a scenario at 360×740 or 412×915: the header card's actions wrap, the mosaic viewer's cards stack, data lists stack, and no viewer scrolls sideways. Colors come only from tokens, so both color schemes follow. The look cases check the parts in light and in dark.
- **Mod API**: no change. `default_mods/ui/` is internal to the default mods, and the mods use only the engine API as before.
- **Depends on**: `unify-app-and-mod-look`, for the link variant, data lists, tabs and icons in buttons.
- **Out of scope**: the mosaic viewer's edit mode (`rework-mosaic-editor`), making the shared parts available to other mods, and catalog icons (Mods, Tiles, Mosaics) in the viewers.
