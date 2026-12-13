import { useState } from "react";
import type { ReactElement } from "react";
import { Button } from "../Button.tsx";
import { Item, ItemActions, ItemContent, ItemFooter } from "../Item.tsx";
import { USER_CATALOG_KINDS } from "../../lib/user_catalog/index.ts";
import type { UserCatalogEntry } from "../../lib/user_catalog/index.ts";
import { useStoreSnapshot } from "../use_store_snapshot.ts";
import { countKind } from "../user_catalog/entry_kind_names.ts";
import {
  readUserCatalogSnapshot,
  removeAllUserEntries,
  STORE_REFUSED_MESSAGE,
  subscribeUserCatalog,
  USER_CATALOG_NOTICE_MESSAGES,
} from "../user_catalog/user_catalog_store.ts";
import type {
  UserCatalogSnapshot,
  UserCatalogStore,
} from "../user_catalog/user_catalog_store.ts";

interface UserCatalogRowProps {
  userCatalog: UserCatalogStore;
}

function countStored(entries: readonly UserCatalogEntry[]): number {
  let count = 0;
  for (const entry of entries) {
    if (entry.place === "browser") {
      count += 1;
    }
  }
  return count;
}

/** The entries of each kind the user added, `1 mosaic, 1 collection and 12 tiles`, without the kinds of none. */
function describeKindCounts(entries: readonly UserCatalogEntry[]): string {
  const counts: string[] = [];
  for (const kind of USER_CATALOG_KINDS) {
    let count = 0;
    for (const entry of entries) {
      count += entry.kind === kind ? 1 : 0;
    }
    if (count > 0) {
      counts.push(countKind(count, kind));
    }
  }
  if (counts.length === 1) {
    return counts[0];
  }
  const described = `${counts.slice(0, -1).join(", ")} and ${counts[counts.length - 1]}`;
  return described;
}

/** How many of the entries are stored: `all stored`, `2 of them stored` or `none of them stored`. */
function describeStoredShare(total: number, stored: number): string {
  if (stored === total) {
    return total === 1
      ? "stored in this browser"
      : "all stored in this browser";
  }
  if (stored === 0) {
    return "none of them stored in this browser";
  }
  const share = `${stored} of them stored in this browser`;
  return share;
}

function describePersistence(persisted: boolean | null): string {
  if (persisted === true) {
    return " This browser keeps them.";
  }
  if (persisted === false) {
    return " This browser may clear the stored files when space runs low: export them to keep a copy.";
  }
  return "";
}

/** "You added 1 mosaic, 1 collection and 12 tiles, all stored in this browser.", and whether the browser keeps them. */
function describeUserEntries(snapshot: UserCatalogSnapshot): string {
  const total = snapshot.entries.length;
  if (total === 0) {
    return "You have added nothing.";
  }
  const stored = countStored(snapshot.entries);
  const counts = `You added ${describeKindCounts(snapshot.entries)}, ${describeStoredShare(total, stored)}.`;
  if (stored === 0) {
    return counts;
  }
  return counts + describePersistence(snapshot.persisted);
}

function describeRemoval(snapshot: UserCatalogSnapshot): string {
  const stored = countStored(snapshot.entries);
  const question = `Remove all ${describeKindCounts(snapshot.entries)} from your catalog?`;
  if (stored === 0) {
    return question;
  }
  return `${question} The ${stored} stored in this browser ${stored === 1 ? "is" : "are"} deleted.`;
}

/** The confirm button: `Remove 3 mosaics` for one kind, `Remove all 14` for several. */
function describeRemoveButton(entries: readonly UserCatalogEntry[]): string {
  const counts = describeKindCounts(entries);
  if (!counts.includes(" and ")) {
    const single = `Remove ${counts}`;
    return single;
  }
  const several = `Remove all ${entries.length}`;
  return several;
}

/**
 * The user's entries in the Catalog group: how many mosaics, collections and
 * tiles were added, how many are stored in this browser, whether the browser
 * keeps them, and, while any is added, "Remove all", which asks first and
 * removes every kind without reloading any frame.
 */
export function UserCatalogRow({
  userCatalog,
}: UserCatalogRowProps): ReactElement {
  const snapshot = useStoreSnapshot(
    userCatalog,
    subscribeUserCatalog,
    readUserCatalogSnapshot,
  );
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleRemoveAllClick(): void {
    setError(null);
    setIsConfirming(true);
  }

  function handleCancelClick(): void {
    setIsConfirming(false);
  }

  async function removeAll(): Promise<void> {
    try {
      await removeAllUserEntries(userCatalog);
    } catch (removeError) {
      setError(
        removeError instanceof Error
          ? removeError.message
          : String(removeError),
      );
    }
    setIsConfirming(false);
  }

  function handleConfirmClick(): void {
    void removeAll();
  }

  const hasEntries = snapshot.entries.length > 0;
  return (
    <Item size="sm" data-user-mosaics="">
      <ItemContent>
        <p className="wrap-anywhere">
          {describeUserEntries(snapshot)}
          {snapshot.isAvailable ? null : ` ${STORE_REFUSED_MESSAGE}`}
          {snapshot.notice === null
            ? null
            : ` ${USER_CATALOG_NOTICE_MESSAGES[snapshot.notice]}`}
        </p>
      </ItemContent>
      {hasEntries && !isConfirming ? (
        <ItemActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleRemoveAllClick}
          >
            Remove all
          </Button>
        </ItemActions>
      ) : null}
      {hasEntries && isConfirming ? (
        <ItemFooter
          role="group"
          aria-label="Remove all you added"
          className="flex-wrap justify-start rounded-md bg-muted p-2"
        >
          <p className="m-0 min-w-0 flex-1 wrap-anywhere">
            {describeRemoval(snapshot)}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCancelClick}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleConfirmClick}
          >
            {describeRemoveButton(snapshot.entries)}
          </Button>
        </ItemFooter>
      ) : null}
      {error === null ? null : (
        <ItemFooter>
          <p role="alert" className="text-destructive">
            {error}
          </p>
        </ItemFooter>
      )}
    </Item>
  );
}
