import type { CollectionDraftFields } from "../tile/index.ts";

/** A top-level field of a collection that the save confirmation compares as text. */
export type CollectionTextField = "title" | "description";

/** One change of a collection draft against its saved version, as the save confirmation lists it. */
export type CollectionChange =
  | {
      kind: "field";
      field: CollectionTextField;
      before: string | null;
      after: string | null;
    }
  | { kind: "tile"; change: "added" | "removed"; source: string }
  | { kind: "order" };

const TEXT_FIELDS: readonly CollectionTextField[] = ["title", "description"];

function readTextField(
  fields: CollectionDraftFields | null,
  field: CollectionTextField,
): string | null {
  const value = fields?.[field] ?? null;
  return value === "" ? null : value;
}

/** The addresses the fields' tiles resolve to, each once, in entry order. */
function listSources(fields: CollectionDraftFields | null): string[] {
  const sources: string[] = [];
  for (const tile of fields?.tiles ?? []) {
    if (tile.source !== null && !sources.includes(tile.source)) {
      sources.push(tile.source);
    }
  }
  return sources;
}

function listMissing(
  sources: readonly string[],
  others: readonly string[],
): string[] {
  const missing: string[] = [];
  for (const source of sources) {
    if (!others.includes(source)) {
      missing.push(source);
    }
  }
  return missing;
}

function listKept(
  sources: readonly string[],
  others: readonly string[],
): string[] {
  const kept: string[] = [];
  for (const source of sources) {
    if (others.includes(source)) {
      kept.push(source);
    }
  }
  return kept;
}

/** Whether the tiles both versions list come in another order in the draft. */
function isOrderChanged(
  savedSources: readonly string[],
  draftSources: readonly string[],
): boolean {
  const keptInSaved = listKept(savedSources, draftSources);
  const keptInDraft = listKept(draftSources, savedSources);
  for (const [index, source] of keptInSaved.entries()) {
    if (keptInDraft[index] !== source) {
      return true;
    }
  }
  return false;
}

/**
 * What a collection draft changes from its saved version, or, for a new
 * collection (`saved` `null`), the whole collection: the title and the
 * description, when they differ; each tile added, in the draft's order, and
 * each tile removed, in the saved order, by address; then whether the tiles
 * both list come in another order.
 */
export function diffCollections(
  saved: CollectionDraftFields | null,
  draft: CollectionDraftFields,
): CollectionChange[] {
  const changes: CollectionChange[] = [];
  for (const field of TEXT_FIELDS) {
    const before = readTextField(saved, field);
    const after = readTextField(draft, field);
    if (before !== after) {
      changes.push({ kind: "field", field, before, after });
    }
  }
  const savedSources = listSources(saved);
  const draftSources = listSources(draft);
  for (const source of listMissing(draftSources, savedSources)) {
    changes.push({ kind: "tile", change: "added", source });
  }
  for (const source of listMissing(savedSources, draftSources)) {
    changes.push({ kind: "tile", change: "removed", source });
  }
  if (isOrderChanged(savedSources, draftSources)) {
    changes.push({ kind: "order" });
  }
  return changes;
}
