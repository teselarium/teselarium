import type { ReactElement } from "react";
import { Button } from "../Button.tsx";
import { Item, ItemActions, ItemContent } from "../Item.tsx";
import { useStoreSnapshot } from "../use_store_snapshot.ts";
import {
  clearRecentlyUsed,
  readRecentlyUsedSnapshot,
  subscribeRecentlyUsed,
} from "./recently_used.ts";
import type { RecentlyUsed, RecentlyUsedSnapshot } from "./recently_used.ts";

interface RecentlyUsedRowProps {
  recentlyUsed: RecentlyUsed;
}

function describeCount(count: number, one: string, many: string): string {
  const text = `${count} ${count === 1 ? one : many}`;
  return text;
}

/** "2 mods, 1 collection, 0 mosaics and 1 combination are recently used", or `null` when nothing is. */
function describeRecentlyUsed(snapshot: RecentlyUsedSnapshot): string | null {
  const total =
    snapshot.mods.length +
    snapshot.collections.length +
    snapshot.mosaics.length +
    snapshot.combinations.length;
  if (total === 0) {
    return null;
  }
  const mods = describeCount(snapshot.mods.length, "mod", "mods");
  const collections = describeCount(
    snapshot.collections.length,
    "collection",
    "collections",
  );
  const mosaics = describeCount(snapshot.mosaics.length, "mosaic", "mosaics");
  const combinations = describeCount(
    snapshot.combinations.length,
    "combination",
    "combinations",
  );
  const verb = total === 1 ? "is" : "are";
  const text = `${mods}, ${collections}, ${mosaics} and ${combinations} ${verb} recently used, kept only on this device.`;
  return text;
}

/**
 * How many mods, collections, mosaics and combinations are recently used, and, while any
 * is kept, a "Clear" button that clears them at once, without reloading any
 * frame.
 */
export function RecentlyUsedRow({
  recentlyUsed,
}: RecentlyUsedRowProps): ReactElement {
  const snapshot = useStoreSnapshot(
    recentlyUsed,
    subscribeRecentlyUsed,
    readRecentlyUsedSnapshot,
  );
  const description = describeRecentlyUsed(snapshot);

  function handleClearClick(): void {
    clearRecentlyUsed(recentlyUsed);
  }

  return (
    <Item size="sm">
      <ItemContent>
        <p>{description ?? "Nothing is recently used."}</p>
      </ItemContent>
      {description === null ? null : (
        <ItemActions>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClearClick}
          >
            Clear
          </Button>
        </ItemActions>
      )}
    </Item>
  );
}
