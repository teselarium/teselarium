import type { ReactElement } from "react";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import {
  findStoredEntry,
  planModUpdate,
  planUpdate,
} from "../../lib/user_catalog/index.ts";
import type {
  ImportReview,
  UserCatalogEntry,
} from "../../lib/user_catalog/index.ts";
import { useStoreSnapshot } from "../use_store_snapshot.ts";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import { FilePickers } from "./FilePickers.tsx";
import type { PickedSelection } from "./picked_selection.ts";
import { ReviewList } from "./ReviewList.tsx";
import { useCatalogReview } from "./use_catalog_review.ts";
import { buildReviewSources } from "./user_catalog_reads.ts";
import {
  readUserCatalogSnapshot,
  subscribeUserCatalog,
  waitForUserCatalogStart,
} from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";
import { StageDialogStatus } from "../stage/StageDialogParts.tsx";

/** The message of an update whose entry left the user catalog after the request. */
export const GONE_ENTRY_MESSAGE =
  "This file is no longer stored in this browser.";

/** The file types an update offers for each entry kind. */
const UPDATE_FILE_TYPES: Record<UserCatalogEntry["kind"], string> = {
  mod: ".yaml,.yml",
  mosaic: ".yaml,.yml",
  collection: ".yaml,.yml",
  tile: ".md",
};

interface UpdateDialogProps {
  shownId: number;
  mod: ActionMod;
  /** The stored entry's address. */
  address: string;
  userCatalog: UserCatalogStore;
  onAnswer: (id: number, accepted: boolean) => void;
}

async function planPickedUpdate(
  store: UserCatalogStore,
  entry: UserCatalogEntry,
  selection: PickedSelection,
): Promise<ImportReview> {
  await waitForUserCatalogStart(store);
  const sources = buildReviewSources(store);
  if (entry.kind === "mod" && selection.folder !== null) {
    return planModUpdate(selection.files, entry, sources);
  }
  const [picked] = selection.files;
  return planUpdate(picked, entry, sources);
}

function describeEntry(entry: UserCatalogEntry): string {
  const { folder, path } = entry.provenance;
  if (folder === null) {
    return path ?? entry.address;
  }
  return `${folder}/${path ?? ""}`;
}

/**
 * `userCatalog.update`: "Update a mod", "Update a mosaic", "Update a
 * collection" or "Update a tile", with "Choose file…" and a drop zone, and,
 * for a mod, "Choose folder…". The picked file, whatever its name, is
 * reviewed as the entry's update, loaded as the entry's kind, and a mod's
 * picked folder as its files' update. A collection's update replaces only
 * its file, not its tiles. "Update" replaces the stored file at the same
 * address, with a mod's files, and answers `true`. Cancel and Escape answer
 * `false`.
 */
export function UpdateDialog({
  shownId,
  mod,
  address,
  userCatalog,
  onAnswer,
}: UpdateDialogProps): ReactElement {
  const snapshot = useStoreSnapshot(
    userCatalog,
    subscribeUserCatalog,
    readUserCatalogSnapshot,
  );
  const review = useCatalogReview(userCatalog);
  const entry = findStoredEntry(snapshot.entries, address);

  function handlePick(selection: PickedSelection): void {
    if (entry === null || selection.files.length === 0) {
      return;
    }
    review.startReview(
      planPickedUpdate.bind(undefined, userCatalog, entry, selection),
    );
  }

  async function applyUpdate(): Promise<void> {
    if (await review.apply()) {
      onAnswer(shownId, true);
    }
  }

  function handleUpdate(): void {
    void applyUpdate();
  }

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  const isBusy = review.phase === "reading" || review.phase === "applying";
  const kindName = ENTRY_KIND_NAMES[entry?.kind ?? "mosaic"];
  return (
    <CatalogDialogFrame
      shownId={shownId}
      title={`Update a ${kindName.noun}`}
      mod={mod}
      error={
        entry === null && snapshot.isStarted ? GONE_ENTRY_MESSAGE : review.error
      }
      acceptLabel="Update"
      isAcceptDisabled={!review.canApply}
      onAccept={handleUpdate}
      onCancel={handleCancel}
    >
      {entry === null ? null : (
        <p className="m-0 text-sm wrap-anywhere">
          {entry.kind === "mod"
            ? "Choose the mod file, or its folder, that replaces "
            : "Choose the file that replaces "}
          <code>{describeEntry(entry)}</code>. Its address stays the same.
        </p>
      )}
      <FilePickers
        mode="update"
        fileTypes={UPDATE_FILE_TYPES[entry?.kind ?? "mosaic"]}
        updatedKind={kindName}
        allowsFolder={entry?.kind === "mod"}
        isDisabled={isBusy || entry === null}
        onPick={handlePick}
        onPickError={review.showError}
      />
      {review.phase === "reading" ? (
        <StageDialogStatus>Reading the file…</StageDialogStatus>
      ) : null}
      {review.review === null ? null : (
        <ReviewList
          review={review.review}
          checked={review.checked}
          choices={review.choices}
          isDisabled={isBusy}
          onToggle={review.toggle}
          onChoose={review.choose}
        />
      )}
    </CatalogDialogFrame>
  );
}
