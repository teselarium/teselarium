# Theme Module

## Introduction

The app and its mods share one look: a set of design tokens with a light and a dark value each, a classless base stylesheet built on them, and the user's choice of theme (System, Light or Dark), resolved to a color scheme, `light` or `dark`. The app's own interface and every mod frame follow the same color scheme, and switch together without reloading.

A mod gets all of it by default and needs to learn nothing: plain HTML in its frame already looks right in light and dark. Any CSS the mod writes wins over the theme, so it stays free to look however its author wants.

### Theme tokens

Each token is a CSS custom property. The color tokens are roles, named like shadcn/ui's under the `--tes-` prefix, and have a different value in each color scheme. The other tokens are the same in both. The app's own interface uses the same tokens: shadcn's variables in the app are aliases of them.

| Token | Light | Dark | For |
|---|---|---|---|
| `--tes-background` | `#fdf9f0` | `#0f141d` | the page |
| `--tes-foreground` | `#1d2433` | `#f2ede3` | text on the page |
| `--tes-card` | `#ffffff` | `#18202c` | cards (`<article>`), alerts, form fields |
| `--tes-card-foreground` | `#1d2433` | `#f2ede3` | text on `card` |
| `--tes-popover` | `#ffffff` | `#18202c` | dialogs |
| `--tes-popover-foreground` | `#1d2433` | `#f2ede3` | text on `popover` |
| `--tes-primary` | `#1f4e9c` | `#78a6f2` | selection, pressed buttons, the primary button |
| `--tes-primary-foreground` | `#ffffff` | `#0f141d` | text on `primary` |
| `--tes-secondary` | `#ece4d4` | `#222b3a` | quiet fills one step beyond `muted`: secondary buttons and badges |
| `--tes-secondary-foreground` | `#1d2433` | `#f2ede3` | text on `secondary` |
| `--tes-link` | `#0b6f6c` | `#4fc3bb` | links, link buttons, "important" alerts, highlighted code titles |
| `--tes-muted` | `#f6f1e7` | `#141a25` | buttons and quiet fills: plain buttons, tab lists, code, `pre`, table row hover |
| `--tes-muted-foreground` | `#5b6170` | `#a4abb9` | secondary text, table headers, placeholders |
| `--tes-accent` | `#f2c14e` | `#e9b949` | the hover fill of buttons, always behind dark text |
| `--tes-accent-foreground` | `#1d2433` | `#0f141d` | text on `accent` |
| `--tes-highlight` | `#9cc46f` | `#8fbb62` | tag badges (`data-tes-variant="tag"` on a `<span>`) |
| `--tes-highlight-foreground` | `#1d2433` | `#0f141d` | text on `highlight` |
| `--tes-destructive` | `#b3261e` | `#f08a7a` | errors, alerts, invalid fields, destructive buttons |
| `--tes-destructive-foreground` | `#ffffff` | `#0f141d` | text on a filled destructive button |
| `--tes-warning` | `#8a5a00` | `#f5b04a` | warnings |
| `--tes-success` | `#3a6f22` | `#8fd18a` | success |
| `--tes-border` | `#e3d9c6` | `#283245` | borders and separators |
| `--tes-input` | `#cbbfa8` | `#3a465c` | field borders, the switch's track |
| `--tes-ring` | `#1f4e9c` | `#78a6f2` | focus rings |
| `--tes-font-sans` | `system-ui, -apple-system, "Segoe UI", Roboto, sans-serif` | same | text |
| `--tes-font-mono` | `ui-monospace, "SF Mono", Menlo, Consolas, monospace` | same | code |
| `--tes-font-size` | `1rem` | same | |
| `--tes-line-height` | `1.5` | same | |
| `--tes-space-1` / `-2` / `-3` / `-4` / `-6` | `0.25rem` / `0.5rem` / `0.75rem` / `1rem` / `1.5rem` | same | spacing |
| `--tes-radius` | `0.625rem` | same | corners |
| `--tes-shadow` | `0 10px 15px -3px rgb(0 0 0 / 0.12), 0 4px 6px -4px rgb(0 0 0 / 0.12)` | same | dialogs, player placeholders on hover |
| `--tes-shadow-sm` | `2px 2px 0 rgb(0 0 0 / 0.06)` | same | raised elements: buttons, cards, alerts, `kbd`, the selected tab, and the app's panels |
| `--tes-content-width` | `65rem` | same | the most a mod's `<body>` is wide in the `contained` layout |
| `--tes-reading-width` | `55rem` | same | the most a page's content is wide; mods can use it for long text |

The palette comes from Gaudí's trencadís mosaics: cobalt and turquoise glazes, saffron and leaf-green shards, on stone and white ceramic, or on night blue in dark. `accent` follows shadcn's meaning, the hover fill, not a brand color, and so does `secondary`, a quiet fill. Links are `link`; selection and the main action are `primary`.

**Quiet surfaces.** In light, the page is the lightest surface after the cards, and `muted` is a step darker, so a plain button stands out from the page; `secondary` is a step darker again. In dark, `muted` and `secondary` are steps lighter than the page. A unit test checks that order in both color schemes.

**The small shadow.** `--tes-shadow-sm` is hard and unblurred: a blurred shadow beside a running mod's frame slows the mod down in WebKit. It is the same in both color schemes, so it is nearly invisible in dark, where the lighter surfaces give the depth.

**Contrast.** In each color scheme, every text role (`foreground`, `muted-foreground`, `primary`, `link`, `destructive`, `warning`, `success`) has a contrast of at least 4.5:1 on `background`, `card` and `muted`. Each `-foreground` has at least 4.5:1 on its role: `card-foreground` on `card`, `popover-foreground` on `popover`, `primary-foreground` on `primary`, `secondary-foreground` on `secondary`, `accent-foreground` on `accent`, `highlight-foreground` on `highlight`, `destructive-foreground` on `destructive`, and `muted-foreground` on `muted`. A unit test checks every pair, so a mod can rely on these pairs reading well.

**Renamed tokens.** The tokens used to have other names. The old names are gone, with no aliases: a mod that still uses one gets no value.

| Old name | New name |
|---|---|
| `--tes-color-background` | `--tes-background` |
| `--tes-color-surface` | `--tes-card` for cards and fields, `--tes-muted` for quiet fills, `--tes-popover` for dialogs |
| `--tes-color-text` | `--tes-foreground` |
| `--tes-color-text-muted` | `--tes-muted-foreground` |
| `--tes-color-border` | `--tes-border` (fields: `--tes-input`) |
| `--tes-color-accent` | `--tes-primary` (for links: `--tes-link`) |
| `--tes-color-accent-text` | `--tes-primary-foreground` |
| `--tes-color-focus` | `--tes-ring` |
| `--tes-color-danger` | `--tes-destructive` |
| `--tes-color-warning` | `--tes-warning` |
| `--tes-color-success` | `--tes-success` |
| `--tes-font-body` | `--tes-font-sans` |

From mod API `0.3.0`, `secondary` takes shadcn's meaning, a quiet fill (see the [engine module](../engine/README.md#mod-api-version)):

| Before `0.3.0` | From `0.3.0` |
|---|---|
| `--tes-secondary` for teal text (links) | `--tes-link` |
| `--tes-secondary-foreground` on teal | no replacement: teal is a text color |
| `<span data-tes-variant="secondary">`, a green tag | `<span data-tes-variant="tag">` |
| `<button data-tes-variant="secondary">`, a teal outline | `<button data-tes-variant="secondary">` is now a quiet fill; a teal action is `data-tes-variant="link"` |

### The base stylesheet

Unless the mod opts out, its frame gets the tokens and a base stylesheet before the mod runs. The base stylesheet styles plain HTML elements, with no classes to learn, and gives them the look of the app's components:

- the page: background, text color, font, size and line height; `<body>` has no margin, padding `--tes-space-4` and fills the frame, at most `--tes-content-width` wide and centered in the `contained` layout (see [Write HTML, get the app's look](#write-html-get-the-apps-look));
- headings (`h1` and `h2` slightly tightened), paragraphs, links (`link`, underlined), `hr`, `small`, `blockquote`, `code`, `kbd` (with the small shadow), `samp`, `pre`;
- buttons: a plain `<button>` is an outline button, filled with `muted` and raised by `--tes-shadow-sm`, and a `<button type="submit">` a primary button; hover (an `accent` fill, with everything inside the button in its text color) and `:disabled`. A pressed (`aria-pressed="true"`) or active button has no shadow. An `<svg>` inside a button is 1rem square, does not shrink, and takes the button's text color, so an icon sits next to the text. A `<button data-tes-size="icon">` is an icon button, a 2.25rem square with no padding holding one centered icon, named by its `aria-label`, in its variant's look;
- form fields (`input`, `select`, `textarea`): the `card` surface, `input` border, radius, padding, the page's font, a placeholder in `muted-foreground`, and no shadow;
- field groups: a `<fieldset>` has a 1px `border` border, the theme's radius and `--tes-space-4` padding in place of the browser's groove, and can shrink in a narrow frame; its `<legend>` has a font weight of 600;
- focus rings: a solid 3px `ring` outline on buttons and fields, a 2px one with a small offset on anything else (links, `[tabindex]`);
- pressed buttons (`button[aria-pressed="true"]`) and current items (`[aria-current]`): a 3px outline in `--tes-primary`;
- tabs: an element with `role="tablist"` is a segmented control on `muted`, and its `role="tab"` elements are segments without border or fill. The tab with `aria-selected="true"` is filled with `card` and has the small shadow, and no outline, so it does not look focused; keyboard focus keeps the focus ring;
- lists, description lists, tables (full width, headers in `muted-foreground`, a `muted` row on hover, and a separator under the header row and under each row but the last). The separator is drawn on the row (`tr`), not on its cells, so a row a mod stacks in a narrow frame, as a block or a grid, keeps one line under the whole row instead of one under each value. A mod drops it with `tr { border-bottom: none; }`;
- `img`, `video`, `canvas`, `svg`: never wider than their container;
- `<dialog>` (`popover`, border, radius, shadow, padding) and its backdrop;
- `[hidden]`: still hidden, whatever else the base stylesheet gives the element, but not against a mod's own rule that sets `display` (see [The layer](#the-layer-your-css-always-wins));
- short color transitions, none when the user prefers reduced motion.

**Long words.** The page's text wraps long words: a word that does not fit on a line, such as a bare URL, breaks at the line's end, so text alone never makes the frame scroll sideways. Words that fit are never split, and tables, flex items and grid tracks stay at least as wide as their longest word (`overflow-wrap: break-word`, not `anywhere`). Every element inherits it from `<body>`. A mod that wants the browser's default back overrides it like any other base style:

```css
body {
  overflow-wrap: normal;
}
```

It sets no layout beyond spacing and the body's width in the `contained` layout. Checkboxes, radio buttons and range inputs take the primary color through `accent-color`, and the browser's own controls and scrollbars follow the color scheme through `color-scheme`.

### Write HTML, get the app's look

Mods don't get Tailwind or shadcn/ui, and need no classes. Well-written, accessible HTML already looks like Teselarium: the base stylesheet styles elements by their meaning. The sample book list mod (`public/samples/mods/book_list/main.js`) is the plain-HTML example: its grid of books, its select, its card in a `<dialog>` and its badges all take the theme's look, and its own CSS sets layout, and the books' corner shape and shadow, from `--tes-radius` and `--tes-shadow`. The [default mods](../../../mods/README.md) get the same look, but build their pages from a shared interface of their own (see the [default mods folder](../../../../../default_mods/README.md#the-shared-interface)), so they are not short examples of plain HTML.

**Width.** The frame fills the stage area, but in the `contained` layout, the default, the base stylesheet keeps `<body>` at most `--tes-content-width` wide (65rem) and centered, so a cover grid or a line of text does not run across a wide screen. The space beside the body still belongs to the frame: the wheel scrolls the mod there, and the scrollbar stays at the frame's edge. In theater mode, which the user turns on from the stage bar, and in fullscreen, the body has no limit:

```css
/* What the base stylesheet does, in the layer `teselarium`. */
html[data-tes-layout="contained"] body {
  max-width: var(--tes-content-width);
  margin-inline: auto;
}
```

The layout is the attribute `data-tes-layout` on the frame's `<html>`, `"contained"`, `"theater"` or `"fullscreen"`. The frame loader sets it before `mount` is called and updates it on every `layout.changed`, before the mod's handlers run; mods that opt out of the theme styles get it too. The same value is `context.layout`, and the event `layout.changed` pushes `{ layout }` each time it changes (see [Frame layout](../engine/README.md#frame-layout)). A mod that draws to its width, such as a canvas or a map, redraws on the event:

```js
export default function mount(engine, context) {
  drawMap(context.layout);
  engine.on("layout.changed", function redrawMap(params) {
    drawMap(params.layout);
  });
}
```

A mod that needs the full width in every layout, such as media, a map or a game, opts out with one unlayered rule:

```css
body { max-width: none; }
```

A mod can keep long text at a reading width with `--tes-reading-width` (55rem), the width of the app's pages:

```css
.notes { max-width: var(--tes-reading-width); }
```

**The vocabulary.** Each pattern has one name, shadcn/ui's when shadcn has it, and the same name in the app and in mods. In a mod, the hook is an HTML element or an ARIA role when one exists, otherwise `data-tes-part="<name>"`, with `data-tes-variant` for variants. `primary` names shadcn's `default` button, because a button without a variant is already the outline button. The pairs marked "checked" are compared by the [parity check](#parity-with-the-app).

| Name | App component | Mod hook |
|---|---|---|
| primary button | `Button` (`default`), checked | `<button type="submit">`, or `data-tes-variant="primary"` on a `<button>` |
| outline button | `Button variant="outline"`, checked | a plain `<button>`, or `data-tes-variant="outline"` (also on a submit button, so a page keeps one primary action) |
| secondary button | `Button variant="secondary"`, checked | `<button data-tes-variant="secondary">`, a quiet fill in `secondary` |
| ghost button | `Button variant="ghost"`, checked | `<button data-tes-variant="ghost">`, no border, fill or shadow |
| destructive button | `Button variant="destructive"`, checked | `<button data-tes-variant="destructive">` |
| link button | `Button variant="link"`, checked | `<button data-tes-variant="link">`, `link` and underlined, no border, fill, shadow or padding |
| icon button | `Button size="icon"`, checked, its size too | `<button data-tes-size="icon">` holding one icon, its name in `aria-label`: a 2.25rem square with no padding, keeping its variant's look (combine with `data-tes-variant`) |
| card | `Card`, checked | `<article>` |
| input | `Input`, checked | `<input>`, `<select>`, `<textarea>`; `<textarea data-tes-variant="code">` for code, in `--tes-font-mono` |
| invalid field | `aria-invalid` on a field | `aria-invalid="true"`: a destructive border and ring |
| alert | `Alert variant="destructive"`, checked | `role="alert"` |
| status | `Alert`, checked | `role="status"` |
| badge | `Badge`, each variant checked | a `<span>` with `data-tes-variant`: `primary` (filled), `secondary` (a quiet fill), `tag` (filled with `highlight`, for tags such as genres), and `outline`, `destructive`, `success`, `warning` (outlines in their role) |
| switch | `Switch` | `<input type="checkbox" role="switch">` |
| field group | shadcn's field set | `<fieldset>` and `<legend>` |
| item | `Item` (`src/main/Item.tsx`) with `ItemContent`, `ItemDescription` and `ItemActions`, a row of a list or a card | none |
| field | `Field` with `FieldLabel` and `FieldDescription` | none |
| empty | `Empty` with `EmptyDescription`, a list with nothing in it | none |
| tabs | shadcn's tabs | `role="tablist"` holding `role="tab"` elements, the selected one with `aria-selected="true"` |
| data list | none (a consensus name) | `<dl data-tes-variant="data-list">`: terms in `muted-foreground` and their values in two columns, stacked when the frame is narrower than 30rem |
| accordion | shadcn's accordion | `<details>` and `<summary>` |
| dialog | `Dialog` | `<dialog>` |
| dialog title, description, status and footer | `StageDialogTitle` (an `<h2>`), `StageDialogDescription`, `StageDialogStatus` (`role="status"`) and `StageDialogFooter`, in the app's stage dialogs | in a `<dialog>`: an `<h2>`, a `<p>` and a `role="status"` element |
| popover description | `StagePopoverDescription`, in the stage bar's popovers | none |
| settings section | `SettingsSection`: a `Card` whose title is an `<h2>` | `<article>` with an `<h2>` |
| coming soon | `ComingSoonLabel`, after the name of a section not yet available | none |
| keyboard key | shadcn's kbd | `<kbd>` |
| loading | none | `aria-busy="true"`: a slow pulse |

```html
<article>
  <h2>Book List</h2>
  <p>A very simple list of books.</p>
  <dl data-tes-variant="data-list">
    <dt>Version</dt><dd><span data-tes-variant="secondary">1.0.0</span></dd>
    <dt>Genres</dt><dd><span data-tes-variant="tag">Dystopian</span></dd>
  </dl>
  <button type="submit">Open</button>
  <button type="button" data-tes-variant="link">Details</button>
</article>

<div role="tablist" aria-label="View">
  <button type="button" role="tab" aria-selected="true">Form</button>
  <button type="button" role="tab" aria-selected="false">YAML</button>
</div>

<fieldset>
  <legend>Covers</legend>
  <label><input type="checkbox" role="switch"> Show covers</label>
</fieldset>

<p role="status">Saved.</p>
```

An empty `role="status"` or `role="alert"` element draws nothing, so a live region can wait for its text without showing an empty box. Any other `data-tes-variant` value leaves the element's plain look, and so does an unprefixed `data-variant`, which shadcn/ui and other libraries use for their own components.

**Rendered tile bodies.** A tile body the engine renders (see [Tile bodies](../engine/README.md#tile-bodies)) is plain HTML, styled like any other, plus two elements of its own, which the stylesheet selects by attribute, and the diagrams the tile body element draws:

- A player placeholder, `button[data-tes-player]`, is a slot of fixed size, the same whatever its title: at most 20rem wide (never wider than its container) and three lines high. Its `<span>` is the visible box, with the outline button's look: a play mark, then the player's title (its first inner `<span>`) on two lines, cut with "…" when it is longer, the second line left empty for a short title, then the player's site (its last inner `<span>`) on one line in `muted-foreground`. On hover and keyboard focus, the box takes the accent colors and a shadow and grows to show the whole title, over the content below, so the page does not move; the focus ring goes around the box.
- An alert, `aside[data-tes-alert]`, has a left border and a bold title, its first `<p>`, both in its kind's color: `note` in `primary`, `tip` in `success`, `important` in `link`, `warning` in `warning` and `caution` in `destructive`.

```html
<button type="button" class="tes-player" data-tes-player="https://www.youtube.com/embed/aqz-KE-bpKQ"><span class="tes-player-box"><span class="tes-player-title">Big Buck Bunny</span><span class="tes-player-host">youtube.com</span></span></button>

<aside class="tes-alert" data-tes-alert="warning">
  <p class="tes-alert-title">Warning</p>
  <p>Spoilers below.</p>
</aside>
```

A diagram the `<tes-tile-body>` element drew, `figure[data-mermaid-source]` (see [Diagrams](../tile_bodies/README.md#diagrams)), is centered and never wider than its container: a diagram wider than that scrolls sideways. Its colors come from the theme tokens when it is drawn, not from the stylesheet.

Display math, `math[display="block"]` (see [Math](../tile_bodies/README.md#math)), is a block of its own with a vertical margin, and scrolls sideways when the formula is wider than its container, so the page does not widen. Inline math flows with the text. Every `<math>` gets the font family `"STIX Two Math", "STIX Math", "Cambria Math", "Latin Modern Math", math`: browsers stretch brackets and enlarge `∑` and `∫` only with a font that has an OpenType `MATH` table, and Chromium on Linux resolves the generic `math` family to a text font, such as FreeSerif, even when a math font is installed. Naming the common ones first lets each browser use the math font the system has: STIX Two Math on macOS and iOS, Cambria Math on Windows, STIX Math or Latin Modern Math from Linux packages such as `fonts-stix` and `fonts-lmodern`. On a system with none of them, Chromium and WebKit draw formulas with one-line brackets and small operators; Firefox builds them from Unicode parts. The app ships no math font. A formula that failed, kept as code (`code.language-math`), looks like code; the math classes are for the mod's own CSS.

Highlighted code (see [Highlighted code](../tile_bodies/README.md#highlighted-code)) colors its tokens from the theme's roles, so it follows the frame's color scheme and changes with it without a reload:

| Classes | Color |
|---|---|
| `hljs-keyword`, `hljs-built_in`, `hljs-literal` | `primary` |
| `hljs-string`, `hljs-regexp`, `hljs-addition` | `success` |
| `hljs-number` | `warning` |
| `hljs-title`, `hljs-function`, `hljs-class` | `link` |
| `hljs-comment`, `hljs-quote` | `muted-foreground`, italic |
| `hljs-deletion` | `destructive` |

The stylesheet matches these classes by attribute, as in `span[class~="hljs-keyword"]`, so it keeps no class selectors. Every other token keeps the code's color. These roles read at 4.5:1 on `muted`, the code's background (see Contrast above). A mod that opts out of the theme styles gets the code uncolored.

**Undoing a pattern.** When an element means something else in a mod, for example an `<article>` that should not look like a card, one unlayered rule undoes the pattern (see the next section):

```css
article {
  padding: 0;
  border: none;
  background: none;
}
```

### Parity with the app

Each base-stylesheet element that mirrors an app component has the component's computed background color, text color, border color and width, radius and box shadow, in both color schemes. The app's side of each pair is a project component in `src/main/` that wraps the vendored shadcn one and carries the overrides that make it match: `Button` (with `buttonVariants` in `button_variants.ts`, for a link drawn as a button), `Card`, `Input`, `Badge` (its variants in `badge_variants.ts`) and `Alert`, which also gives the default alert the role `status`, since shadcn's alert is always `role="alert"`. The lint makes project code import those five from the wrappers only. The app's other fields (`Checkbox`, `Switch`, `NativeSelect`) take `shadow-none` where they are used, since fields have no shadow.

An e2e test, `e2e/theme_parity.spec.ts`, compares each pair checked in the vocabulary table, between a component gallery that only the e2e builds have (`#/settings/component-gallery`, `src/test/gallery/`) and a test mod that shows the plain elements with no styles of its own (`e2e/test_mods/gallery/`). A change to one side of a pair updates the other in the same change (see `docs/code_conventions.md`, "Docs"). The check reads any radius of 9999px or more as fully rounded: the base stylesheet writes `9999px`, and Tailwind's `rounded-full` a value each browser computes to its own large number, though both draw the same pill. It compares looks, not sizes, since a button's width follows its text; the icon button, whose size is the pattern, has its own check that the two are the same square.

The named exceptions, which the check leaves out:

- **The focus ring.** The mods' ring is a solid 3px `--tes-ring` outline, because shadcn's translucent ring would need a color literal.

### The layer: your CSS always wins

The tokens and the base stylesheet are in the cascade layer `teselarium`. Any style a mod adds outside a layer takes precedence over them, whatever its specificity:

```css
/* Wins over the base stylesheet's button rule. */
button {
  color: rgb(0, 0, 255);
}
```

This includes the base stylesheet's `[hidden] { display: none; }`. A mod's own rule that sets `display` on an element shows it even while it has the `hidden` attribute. So a rule for elements the mod hides and shows should skip the hidden ones:

```css
/* An item with `hidden` stays hidden: the rule does not apply to it. */
li:not([hidden]) {
  display: grid;
}
```

A mod overrides a token the same way, for the whole frame or for one part of it. Everything that uses the token follows, including the base stylesheet:

```css
:root {
  --tes-primary: #db2777;
}
```

A mod that puts its own styles in a layer must declare its layer after `teselarium` to win, for example with `@layer teselarium, mod;` at the top of its style.

### The color scheme attribute

The frame's `<html>` element has `data-tes-color-scheme="light"` or `"dark"`. The frame loader sets it before `mount` is called and updates it on every `theme.changed`, before the mod's handlers run. Mods that opt out of the theme styles get it too.

The tokens follow the attribute, so a mod's own CSS can use it for anything the tokens do not cover:

```css
[data-tes-color-scheme="dark"] .map {
  filter: brightness(0.8);
}
```

### Color scheme sections

The attribute works on any element, not only `<html>`. An element with `data-tes-color-scheme="light"` or `"dark"` uses that color scheme's tokens for itself and its contents, whatever the frame's color scheme, and the base stylesheet gives it that color scheme's background and text colors. It keeps its color scheme when the frame's changes:

```html
<section data-tes-color-scheme="dark">
  <h2>Always dark</h2>
  <p>Even when the app is light.</p>
</section>
```

### Reading token values from JavaScript

Mods that draw with JavaScript (canvas, maps, charts) get the resolved values in the mount context as `context.theme`:

```js
export default function mount(engine, context) {
  drawChart(context.theme.tokens["--tes-primary"]);
  engine.on("theme.changed", function redraw(theme) {
    drawChart(theme.tokens["--tes-primary"]);
  });
}
```

`context.theme` is `{ colorScheme, tokens }`: `colorScheme` is `"light"` or `"dark"`, and `tokens` maps each token name to its value for that color scheme. It is the theme current when the mod's frame connects, so it is right even when the user switched while the mod was loading. Mods that opt out get it too.

When the color scheme changes, every running mod, visible or hidden, receives `theme.changed` once, with the same `{ colorScheme, tokens }`. A new choice that resolves to the same color scheme sends nothing. The frame's colors switch by themselves; the event is for what the mod draws itself.

The value in effect for an element, including the mod's own overrides, can also be read from the computed style:

```js
const primary = getComputedStyle(document.documentElement)
  .getPropertyValue("--tes-primary")
  .trim();
```

### Opting out

A mod that wants a blank frame sets `theme: "none"` in its mod file (see the [mod module](../../mod/README.md)):

```yaml
mod:
  title: "my_mod"
  version: "0.1.0"
  entrypoint: "./main.js"
  theme: "none"
```

Its frame has neither the tokens nor the base stylesheet: the browser's defaults apply. Player placeholders of rendered tile bodies are then plain buttons, which still open their player when clicked. It still receives `context.theme`, `theme.changed` and the color scheme attribute, so it can follow the app with its own styles. It also gets the layout attribute, `context.layout` and `layout.changed`, but no width limit. `theme: "default"` is the default.

### Do not use `prefers-color-scheme`

Inside a frame, `@media (prefers-color-scheme: dark)` and `matchMedia("(prefers-color-scheme: dark)")` follow the operating system, not the app: a user who chose Light on a dark system would get the dark rules. Use the color scheme attribute, the tokens or `context.theme` instead:

```css
/* Instead of @media (prefers-color-scheme: dark) { … } */
[data-tes-color-scheme="dark"] .photo {
  opacity: 0.85;
}
```

### The theme choice

The Settings page has a Theme control with System, Light and Dark (see [Settings](../../../main/settings/README.md)). System, the default, follows the operating system and changes with it while the app is open. The choice is kept in the app's storage under the key `teselarium.theme-choice`, outside the `teselarium.mod-storage:` keys, so no mod can read or change it. A missing or unknown stored value counts as System. When the storage cannot be read or written, the choice still applies until the page is closed.

The app's own interface (header, sidebar, Settings page, stage bar, issue list, load errors, action dialog) uses the same tokens, through Tailwind CSS and shadcn/ui, so it always matches the mods. Markdown pages get the frames' own base stylesheet in a shadow root (see [Pages](../../../main/homepage/README.md#pages-look-like-mods)). A page's content is at most `--tes-reading-width` wide and centered in the page area, and fills the page area when it is narrower; pages have no theater mode. The sidebar's colors are the app-only aliases `--sidebar`, `--sidebar-foreground`, `--sidebar-accent`, `--sidebar-accent-foreground`, `--sidebar-border` and `--sidebar-ring` in `src/main/app.css`, from `--tes-card`, `--tes-card-foreground`, `--tes-accent`, `--tes-accent-foreground`, `--tes-border` and `--tes-ring`; mods do not get them.

## Module Details

Implemented in `src/lib/core/theme/`. Other modules import only from the public entry point `src/lib/core/theme/index.ts`. The module imports nothing from the rest of the app.

### Tokens and styles

- `THEME_TOKENS`: the frozen token table, a list of `ThemeToken` (`name`, `light`, `dark`).
- `buildTheme(colorScheme)`: the `Theme` (`colorScheme`, `tokens`) for a color scheme. Plain data.
- `buildThemeTokenStyles()`: the tokens as CSS in the layer `teselarium`: the light values on `:root` and `[data-tes-color-scheme="light"]`, then the dark values on `[data-tes-color-scheme="dark"]`, each block with its `color-scheme`. The app adds it to its page.
- `THEME_FRAME_STYLES`: the token styles followed by the base stylesheet (`base_stylesheet.css`), the text the frame document puts in a `<style>`. It never contains a closing style tag.
- Types: `ColorScheme` (`"light" | "dark"`), `ThemeToken`, `ThemeTokens`, `Theme`.

Example:

```ts
import { buildTheme, buildThemeTokenStyles } from "./lib/core/theme/index.ts";

const theme = buildTheme("dark");
// theme.tokens["--tes-background"] is "#0f141d"

const style = document.createElement("style");
style.textContent = buildThemeTokenStyles();
document.head.append(style);
document.documentElement.dataset.tesColorScheme = theme.colorScheme;
```

### Theme choice

- `resolveColorScheme(choice, systemPrefersDark)`: the `ColorScheme` of a `ThemeChoice` (`"system" | "light" | "dark"`).
- `readThemeChoice(storage)`: the stored choice, or `"system"` when it is missing, unknown or cannot be read.
- `writeThemeChoice(storage, choice)`: stores the choice and ignores a storage that cannot be written.
- `THEME_CHOICE_KEY`: `"teselarium.theme-choice"`.
- Types: `ThemeChoice`, `ThemeStorage` (the `getItem` and `setItem` of `Storage`; the app passes `localStorage`).

Example:

```ts
import { readThemeChoice, resolveColorScheme } from "./lib/core/theme/index.ts";

const choice = readThemeChoice(window.localStorage);
const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const colorScheme = resolveColorScheme(choice, systemPrefersDark);
```

The app keeps its theme in `src/main/theme/app_theme.ts`: it reads the choice, follows the operating system, sets the attribute on the page and tells the [stage](../stage/README.md), which pushes `theme.changed` to the running mods (see the [engine module](../engine/README.md)).
