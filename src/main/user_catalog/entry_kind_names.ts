import type { ImportRowKind } from "../../lib/user_catalog/index.ts";

/** How the dialogs name a kind: in a sentence, as a label, and its plural. */
export interface EntryKindName {
  /** "mosaic", in a sentence. */
  noun: string;
  /** "mosaics", for a count other than one. */
  plural: string;
  /** "Mosaic", as a label on its own. */
  label: string;
}

/** The name of each kind a dialog shows: the entry kinds, and mods, which the import recognizes. */
export const ENTRY_KIND_NAMES: Record<ImportRowKind, EntryKindName> = {
  mosaic: { noun: "mosaic", plural: "mosaics", label: "Mosaic" },
  collection: {
    noun: "collection",
    plural: "collections",
    label: "Collection",
  },
  tile: { noun: "tile", plural: "tiles", label: "Tile" },
  mod: { noun: "mod", plural: "mods", label: "Mod" },
};

/** `1 tile` or `12 tiles`. */
export function countKind(count: number, kind: ImportRowKind): string {
  const name = ENTRY_KIND_NAMES[kind];
  const counted = `${count} ${count === 1 ? name.noun : name.plural}`;
  return counted;
}
