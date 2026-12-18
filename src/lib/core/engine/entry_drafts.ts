import { isBrowserFileAddress } from "../../files/index.ts";
import type { YamlMapping } from "../../files/index.ts";
import { readRequiredText, throwInvalidParams } from "./mod_methods.ts";

// What `collections.draft` and `mosaics.draft` share: the mode a draft
// starts in, named as the interface names the user's choice, and the
// answer, whose addresses `userCatalog.save` takes as they are.

/** How a draft starts: from a stored entry, as a copy of an entry, or new. */
export type DraftMode = "edit" | "copy" | "new";

const DRAFT_MODES: readonly DraftMode[] = ["edit", "copy", "new"];

/** What `<kind>.draft` answers: the draft's first text, and the `entry` and `copiedFrom` its save takes. */
export interface DraftStart {
  content: string;
  /** The stored entry the draft saves over, or `null`. */
  entry: string | null;
  /** The address the draft is a copy of, or `null`. */
  copiedFrom: string | null;
}

function isDraftMode(value: unknown): value is DraftMode {
  return DRAFT_MODES.includes(value as DraftMode);
}

/** Reads `mode`, or raises `INVALID_PARAMS` naming `method`. */
export function readDraftMode(params: YamlMapping, method: string): DraftMode {
  const mode = params.mode;
  if (!isDraftMode(mode)) {
    throwInvalidParams(method, '"mode" must be "edit", "copy" or "new"');
  }
  return mode;
}

/**
 * Reads the entry a draft starts from, `key`, such as `collection`: a
 * non-empty string for `edit` and `copy`, and absent for `new`, which
 * starts from nothing. Raises `INVALID_PARAMS` naming `method`.
 */
export function readDraftReference(
  params: YamlMapping,
  key: string,
  mode: DraftMode,
  method: string,
): string | null {
  if (mode !== "new") {
    return readRequiredText(params, key, method);
  }
  if (params[key] !== undefined) {
    throwInvalidParams(method, `"${key}" is not taken in mode "new"`);
  }
  return null;
}

/**
 * Refuses `edit` for an entry that is not stored in this browser, the only
 * entries a save writes over. `kindPlural` names them, such as
 * `collections`.
 */
export function checkEditableSource(
  source: string,
  mode: DraftMode,
  kindPlural: string,
  method: string,
): void {
  if (mode === "edit" && !isBrowserFileAddress(source)) {
    throwInvalidParams(
      method,
      `only ${kindPlural} stored in this browser can be edited, and "${source}" is not; start a copy with mode "copy"`,
    );
  }
}

/** The answer of a draft started in `mode` from the entry at `source`, or from nothing for `new`. */
export function buildDraftStart(
  content: string,
  mode: DraftMode,
  source: string | null,
): DraftStart {
  const start: DraftStart = {
    content,
    entry: mode === "edit" ? source : null,
    copiedFrom: mode === "copy" ? source : null,
  };
  return start;
}
