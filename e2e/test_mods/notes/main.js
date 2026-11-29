/**
 * The notes mod: a mod the e2e tests own (e2e/test_mods.ts), whose tile type
 * needs a `title` and a `text`, so one tile of Three items matches it.
 *
 * It lists each tile as an `<li>` with its title and its text. It keeps its
 * engine API object and its mount context on `globalThis.probe`, so a test
 * can wait for its mount and send requests as this mod.
 */

function readField(tile, field) {
  const value = tile.metadata[field];
  if (typeof value !== "string") {
    return "";
  }
  return value;
}

function buildNoteItem(tile) {
  const item = document.createElement("li");
  item.textContent = `${readField(tile, "title")}: ${readField(tile, "text")}`;
  return item;
}

/** Entry point called by the frame loader with the engine API object and the mount context. */
export default function mount(engine, context) {
  globalThis.probe = { engine, context };
  const heading = document.createElement("h1");
  heading.textContent = context.mod.title;
  const noteList = document.createElement("ul");
  for (const tile of context.tiles) {
    noteList.append(buildNoteItem(tile));
  }
  const main = document.createElement("main");
  main.append(heading, noteList);
  document.body.replaceChildren(main);
}
