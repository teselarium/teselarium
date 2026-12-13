import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import { findUserEntry, planRemoval } from "../../lib/user_catalog/index.ts";
import type {
  CollectionMembers,
  UserCatalogEntry,
} from "../../lib/user_catalog/index.ts";
import { useStoreSnapshot } from "../use_store_snapshot.ts";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import {
  cancelTicket,
  createReadTicket,
  keepIfCurrent,
} from "./read_tickets.ts";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import {
  loadEntryTitle,
  readTileCollections,
  readUserMediaReferences,
} from "./user_catalog_reads.ts";
import {
  applyUserCatalogChanges,
  readUserCatalogSnapshot,
  subscribeUserCatalog,
} from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";

/** The message of a removal whose entry left the user catalog after the request. */
export const GONE_USER_ENTRY_MESSAGE =
  "This file is no longer in your catalog.";

interface RemoveMosaicDialogProps {
  shownId: number;
  mod: ActionMod;
  /** The user entry's address. */
  address: string;
  userCatalog: UserCatalogStore;
  onAnswer: (id: number, accepted: boolean) => void;
}

/** The name an entry goes by before its title is read, or without one: its file name, or its address. */
function readFallbackTitle(address: string): string {
  const segments = new URL(address).pathname.split("/");
  const fileName = decodeURIComponent(segments[segments.length - 1]);
  return fileName === "" ? address : fileName;
}

/** What the confirmation names: the entry's title, and, for a tile, the collections that list it. */
interface RemovalNames {
  title: string;
  collections: CollectionMembers[];
}

async function readEntryTitle(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
): Promise<string> {
  try {
    const title = await loadEntryTitle(store, entry);
    return title ?? readFallbackTitle(entry.address);
  } catch {
    return readFallbackTitle(entry.address);
  }
}

async function readRemovalNames(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
): Promise<RemovalNames> {
  const names: RemovalNames = {
    title: await readEntryTitle(store, entry),
    collections:
      entry.kind === "tile"
        ? await readTileCollections(store, entry.address)
        : [],
  };
  return names;
}

/** What the confirmation says of a tile's collections: that they list it and will report it missing. */
function describeListingCollections(
  collections: readonly CollectionMembers[],
): string {
  if (collections.length === 0) {
    return "";
  }
  const titles: string[] = [];
  for (const collection of collections) {
    titles.push(`"${collection.title}"`);
  }
  const named =
    titles.length === 1
      ? `${titles[0]} lists it, and will`
      : `${titles.slice(0, -1).join(", ")} and ${titles[titles.length - 1]} list it, and will`;
  const description = ` ${named} report it missing.`;
  return description;
}

function describeRemoval(
  entry: UserCatalogEntry,
  title: string,
  collections: readonly CollectionMembers[],
): string {
  const place =
    entry.place === "browser"
      ? "Its file is deleted from this browser."
      : `The ${ENTRY_KIND_NAMES[entry.kind].noun} stays on its site.`;
  const removal = `Remove "${title}" from your catalog? ${place}${describeListingCollections(collections)}`;
  return removal;
}

/**
 * `userCatalog.remove`: "Remove a mosaic", "Remove a collection" or "Remove
 * a tile", a confirmation that names the entry's title and says whether its
 * file is deleted from this browser. For a tile, it names each collection of
 * the catalog that lists it, which will report it missing. "Remove" removes
 * the entry and, for a stored one, its file, never a collection's tiles,
 * then answers `true`. Cancel and Escape answer `false`.
 */
export function RemoveMosaicDialog({
  shownId,
  mod,
  address,
  userCatalog,
  onAnswer,
}: RemoveMosaicDialogProps): ReactElement {
  const snapshot = useStoreSnapshot(
    userCatalog,
    subscribeUserCatalog,
    readUserCatalogSnapshot,
  );
  const entry = findUserEntry(snapshot.entries, address);
  const [names, setNames] = useState<RemovalNames>({
    title: readFallbackTitle(address),
    collections: [],
  });
  const [error, setError] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const entryKind = entry?.kind ?? null;

  useEffect(
    function readNames(): () => void {
      const ticket = createReadTicket();
      const named = findUserEntry(
        readUserCatalogSnapshot(userCatalog).entries,
        address,
      );
      if (named !== null) {
        void readRemovalNames(userCatalog, named).then(
          (keepIfCurrent<RemovalNames>).bind(undefined, ticket, setNames),
        );
      }
      return cancelTicket.bind(undefined, ticket);
    },
    [userCatalog, address, entryKind],
  );

  async function removeEntry(): Promise<void> {
    if (entry === null) {
      return;
    }
    setIsRemoving(true);
    setError(null);
    try {
      await applyUserCatalogChanges(
        userCatalog,
        planRemoval(entry, await readUserMediaReferences(userCatalog)),
      );
      onAnswer(shownId, true);
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : String(removeError),
      );
      setIsRemoving(false);
    }
  }

  function handleRemove(): void {
    void removeEntry();
  }

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  return (
    <CatalogDialogFrame
      shownId={shownId}
      title={`Remove a ${ENTRY_KIND_NAMES[entry?.kind ?? "mosaic"].noun}`}
      mod={mod}
      error={
        entry === null && snapshot.isStarted ? GONE_USER_ENTRY_MESSAGE : error
      }
      acceptLabel="Remove"
      isAcceptDestructive
      isAcceptDisabled={entry === null || isRemoving}
      onAccept={handleRemove}
      onCancel={handleCancel}
    >
      {entry === null ? null : (
        <p className="m-0 wrap-anywhere" data-remove-message="">
          {describeRemoval(entry, names.title, names.collections)}
        </p>
      )}
    </CatalogDialogFrame>
  );
}
