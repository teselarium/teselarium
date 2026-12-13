import type { ReactElement } from "react";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import { planImport } from "../../lib/user_catalog/index.ts";
import type { ImportReview } from "../../lib/user_catalog/index.ts";
import { useStoreSnapshot } from "../use_store_snapshot.ts";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import { FilePickers, IMPORT_FILE_TYPES } from "./FilePickers.tsx";
import type { PickedSelection } from "./picked_selection.ts";
import { ReviewList } from "./ReviewList.tsx";
import { useCatalogReview } from "./use_catalog_review.ts";
import { buildReviewSources } from "./user_catalog_reads.ts";
import {
  readUserCatalogSnapshot,
  STORE_REFUSED_MESSAGE,
  subscribeUserCatalog,
  USER_CATALOG_NOTICE_MESSAGES,
  waitForUserCatalogStart,
} from "./user_catalog_store.ts";
import type {
  UserCatalogSnapshot,
  UserCatalogStore,
} from "./user_catalog_store.ts";
import { StageDialogStatus } from "../stage/StageDialogParts.tsx";

interface ImportDialogProps {
  shownId: number;
  mod: ActionMod;
  userCatalog: UserCatalogStore;
  onAnswer: (id: number, accepted: boolean) => void;
}

async function planPickedImport(
  store: UserCatalogStore,
  selection: PickedSelection,
): Promise<ImportReview> {
  await waitForUserCatalogStart(store);
  return planImport(
    selection.files,
    selection.folder,
    buildReviewSources(store),
  );
}

/** Why nothing can be imported: the browser refused the store, another tab blocks it, or the review's error. */
function describeImportError(
  snapshot: UserCatalogSnapshot,
  reviewError: string | null,
): string | null {
  if (!snapshot.isAvailable) {
    return STORE_REFUSED_MESSAGE;
  }
  if (snapshot.notice !== null) {
    return USER_CATALOG_NOTICE_MESSAGES[snapshot.notice];
  }
  return reviewError;
}

/**
 * `userCatalog.import`: "Import", with "Choose files…", "Choose folder…" and
 * a drop zone, then the review of the picked files: their mosaics,
 * collections with their tiles, loose tiles and mods. "Import"
 * applies the checked rows and answers `true`. Cancel and Escape answer
 * `false`. When the browser refused the store, it says so and picks nothing.
 */
export function ImportDialog({
  shownId,
  mod,
  userCatalog,
  onAnswer,
}: ImportDialogProps): ReactElement {
  const snapshot = useStoreSnapshot(
    userCatalog,
    subscribeUserCatalog,
    readUserCatalogSnapshot,
  );
  const review = useCatalogReview(userCatalog);

  function handlePick(selection: PickedSelection): void {
    review.startReview(
      planPickedImport.bind(undefined, userCatalog, selection),
    );
  }

  async function applyImport(): Promise<void> {
    if (await review.apply()) {
      onAnswer(shownId, true);
    }
  }

  function handleImport(): void {
    void applyImport();
  }

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  const isBusy = review.phase === "reading" || review.phase === "applying";
  const error = describeImportError(snapshot, review.error);
  return (
    <CatalogDialogFrame
      shownId={shownId}
      title="Import"
      mod={mod}
      error={error}
      acceptLabel="Import"
      isAcceptDisabled={!review.canApply}
      onAccept={handleImport}
      onCancel={handleCancel}
    >
      <p className="m-0 text-sm">
        Mosaics, tile collections and tiles are kept in this browser, with the
        files they need from the same folder. Only files ending in .yaml, .yml
        or .md are read.
      </p>
      <FilePickers
        mode="import"
        fileTypes={IMPORT_FILE_TYPES}
        isDisabled={isBusy || !snapshot.isAvailable}
        onPick={handlePick}
        onPickError={review.showError}
      />
      {review.phase === "reading" ? (
        <StageDialogStatus>Reading the files…</StageDialogStatus>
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
