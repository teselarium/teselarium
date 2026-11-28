/**
 * The pins mod: a mod the e2e tests own (e2e/test_mods.ts), whose tile type
 * needs a `place`, so no tile of Three items matches it until a mosaic
 * renames `title` to `place`.
 *
 * It lists each tile's place as an `<li>`. It keeps its engine API object and
 * its mount context on `globalThis.probe`, so a test can wait for its mount
 * and send requests as this mod.
 */

function readPlace(tile) {
  const place = tile.metadata.place;
  if (typeof place !== "string") {
    return tile.source;
  }
  return place;
}

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default function mount(engine, context) {
  globalThis.probe = { engine, context };
  const heading = document.createElement("h1");
  heading.textContent = context.mod.title;
  const pinList = document.createElement("ul");
  for (const tile of context.tiles) {
    const item = document.createElement("li");
    item.textContent = readPlace(tile);
    pinList.append(item);
  }
  const main = document.createElement("main");
  main.append(heading, pinList);
  document.body.replaceChildren(main);
}
