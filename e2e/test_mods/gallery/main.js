/**
 * The gallery mod: a mod the e2e tests own (e2e/test_mods.ts), the mods' side
 * of the parity check (e2e/theme_parity.spec.ts). It shows each plain element
 * the base stylesheet draws as an app component, marked with
 * `data-gallery-item` as in the app's component gallery, and adds no styles
 * of its own.
 *
 * It keeps its engine API object and its mount context on `globalThis.probe`,
 * so a test can wait for its mount.
 */

const GALLERY_HTML = `
<h1>Gallery</h1>
<p>
  <button type="submit" data-gallery-item="button-default">default</button>
  <button type="button" data-tes-variant="secondary" data-gallery-item="button-secondary">secondary</button>
  <button type="button" data-tes-variant="destructive" data-gallery-item="button-destructive">destructive</button>
  <button type="button" data-gallery-item="button-outline">outline</button>
  <button type="button" data-tes-variant="ghost" data-gallery-item="button-ghost">ghost</button>
  <button type="button" data-tes-variant="link" data-gallery-item="button-link">link</button>
</p>
<article data-gallery-item="card"><p>Card</p></article>
<input type="text" aria-label="Field" data-gallery-item="input">
`;

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default function mount(engine, context) {
  globalThis.probe = { engine, context };
  document.body.insertAdjacentHTML("beforeend", GALLERY_HTML);
}
