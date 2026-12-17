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
  <button type="button" data-tes-size="icon" aria-label="View" data-gallery-item="button-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button>
</p>
<article data-gallery-item="card"><p>Card</p></article>
<input type="text" aria-label="Field" data-gallery-item="input">
<p>
  <span data-tes-variant="primary" data-gallery-item="badge-primary">primary</span>
  <span data-tes-variant="secondary" data-gallery-item="badge-secondary">secondary</span>
  <span data-tes-variant="outline" data-gallery-item="badge-outline">outline</span>
  <span data-tes-variant="destructive" data-gallery-item="badge-destructive">destructive</span>
  <span data-tes-variant="success" data-gallery-item="badge-success">success</span>
  <span data-tes-variant="warning" data-gallery-item="badge-warning">warning</span>
  <span data-tes-variant="tag" data-gallery-item="badge-tag">tag</span>
</p>
<div role="alert" data-gallery-item="alert-destructive">Alert</div>
<div role="status" data-gallery-item="alert-default">Status</div>
`;

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default function mount(engine, context) {
  globalThis.probe = { engine, context };
  document.body.insertAdjacentHTML("beforeend", GALLERY_HTML);
}
