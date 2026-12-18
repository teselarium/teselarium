import type { ModEngine } from "../mod_api.d.ts";
import { buildActionButton } from "./actions.ts";
import { buildStatusMessage } from "./alerts.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

// A viewer's kept drafts: the unsaved text of a draft, in the viewer's
// storage slot, one per entry it edits, and the offer to restore it.

/** What edit mode edits: a stored entry, a copy of an entry, or a new entry. */
export type DraftKind = "edit" | "copy" | "new";

/** The prefix of the viewer's storage keys of kept drafts. */
const DRAFT_KEY_PREFIX = "draft:";

/**
 * The storage key of a kept draft: `draft:<target>` for a stored entry,
 * `draft:copy:<target>` for a copy, and `draft:new:<target>|<collection>`
 * for a new entry (a new mosaic's mod and collection), so each entry keeps
 * its own draft.
 */
export function buildDraftKey(
  kind: DraftKind,
  target: string,
  collection: string | null = null,
): string {
  if (kind === "edit") {
    return `${DRAFT_KEY_PREFIX}${target}`;
  }
  if (kind === "copy") {
    return `${DRAFT_KEY_PREFIX}copy:${target}`;
  }
  return `${DRAFT_KEY_PREFIX}new:${target}|${collection ?? ""}`;
}

/** The kept draft's text, or `null` when none is kept. A storage that fails keeps none. */
export async function readKeptDraft(
  engine: ModEngine,
  key: string,
): Promise<string | null> {
  try {
    const value = await engine.request("storage.get", { key });
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

/** Keeps the draft's text, so leaving the page loses nothing. A failed write is ignored: the draft is still on the page. */
export async function keepDraft(
  engine: ModEngine,
  key: string,
  content: string,
): Promise<void> {
  try {
    await engine.request("storage.set", { key, value: content });
  } catch {
    // The draft stays on the page.
  }
}

/** Drops the kept draft, after a save, a discard or a cancel, or when its entry is gone. */
export async function dropDraft(engine: ModEngine, key: string): Promise<void> {
  try {
    await engine.request("storage.set", { key, value: null });
  } catch {
    // Nothing more to drop.
  }
}

/** The kept draft's buttons, on one line, wrapping onto more as needed. */
export const KEPT_DRAFT_STYLE: PartStyle = {
  part: "kept-draft",
  css: `
    form[aria-label="Kept draft"] { display: flex; flex-wrap: wrap; align-items: center; gap: var(--tes-space-2); margin-top: var(--tes-space-4); }
  `,
};

/** What the offer of a kept draft says, and what its buttons do. */
export interface KeptDraftOffer {
  /** The kind of entry, as the notice names it: `mosaic` or `collection`. */
  entryName: string;
  handleRestore: () => void;
  handleDiscard: () => void;
}

/**
 * The offer of a kept draft: a notice, "A draft of this <entry> was kept
 * from your last visit.", and a form named "Kept draft" with "Restore draft"
 * and "Discard", outline buttons.
 */
export function buildKeptDraftOffer(offer: KeptDraftOffer): HTMLElement[] {
  addPartStyle(KEPT_DRAFT_STYLE);
  const notice = buildStatusMessage(
    `A draft of this ${offer.entryName} was kept from your last visit.`,
  );
  const restoreButton = buildActionButton({
    label: "Restore draft",
    handleClick: offer.handleRestore,
    variant: "outline",
  });
  const discardButton = buildActionButton({
    label: "Discard",
    handleClick: offer.handleDiscard,
    variant: "outline",
  });
  const form = document.createElement("form");
  form.setAttribute("aria-label", "Kept draft");
  form.append(restoreButton, discardButton);
  const parts = [notice, form];
  return parts;
}
