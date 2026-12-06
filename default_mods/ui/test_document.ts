// The unit tests' shared fixture: each test starts from an empty document.

/** Empties the document's head and body, so no test sees another's styles or elements. */
export function clearDocument(): void {
  document.head.replaceChildren();
  document.body.replaceChildren();
}

/** The text of the frame's one `<style>` of part styles, or `null` when there is none. */
export function readPartStylesText(): string | null {
  const styleElements = document.head.querySelectorAll(
    "style[data-tes-part-styles]",
  );
  if (styleElements.length !== 1) {
    return null;
  }
  return styleElements[0].textContent;
}
