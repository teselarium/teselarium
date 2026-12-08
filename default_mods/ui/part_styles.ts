// The styles of the shared parts. Each part module exports its CSS, and its
// builder adds it to the frame the first time the part is built, so a mod
// gets the CSS of the parts it uses and no other.

/** A part's CSS, named after the part so it is added once. */
export interface PartStyle {
  part: string;
  css: string;
}

/** The theme's cascade layer: the base stylesheet declares it first, so a mod's unlayered rules win over both. */
const THEME_LAYER = "teselarium";

/** The attribute that marks the `<style>` holding the parts' CSS. */
const PART_STYLES_ATTRIBUTE = "data-tes-part-styles";

/** The part styles each `<style>` holds, in the order they were added. */
const addedPartStyles = new WeakMap<HTMLStyleElement, PartStyle[]>();

function findPartStyleElement(): HTMLStyleElement {
  const existing = document.head.querySelector<HTMLStyleElement>(
    `style[${PART_STYLES_ATTRIBUTE}]`,
  );
  if (existing !== null) {
    return existing;
  }
  const styleElement = document.createElement("style");
  styleElement.setAttribute(PART_STYLES_ATTRIBUTE, "");
  document.head.append(styleElement);
  return styleElement;
}

function isPartAdded(partStyles: PartStyle[], part: string): boolean {
  for (const partStyle of partStyles) {
    if (partStyle.part === part) {
      return true;
    }
  }
  return false;
}

/** The CSS of the parts, in the theme's layer. */
export function writeLayeredCss(partStyles: PartStyle[]): string {
  const cssBlocks: string[] = [];
  for (const partStyle of partStyles) {
    cssBlocks.push(partStyle.css.trim());
  }
  const layeredCss = `@layer ${THEME_LAYER} {\n${cssBlocks.join("\n")}\n}`;
  return layeredCss;
}

/**
 * Adds a part's CSS to the frame's one `<style>` of part styles, in the
 * theme's layer, unless that part's CSS is already there.
 */
export function addPartStyle(partStyle: PartStyle): void {
  const styleElement = findPartStyleElement();
  const partStyles = addedPartStyles.get(styleElement) ?? [];
  if (isPartAdded(partStyles, partStyle.part)) {
    return;
  }
  partStyles.push(partStyle);
  addedPartStyles.set(styleElement, partStyles);
  styleElement.textContent = writeLayeredCss(partStyles);
}
