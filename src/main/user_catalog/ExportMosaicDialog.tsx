import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import type { ActionMod, SaveFileAction } from "../../lib/core/stage/index.ts";
import { MAX_SAVE_BYTES } from "../../lib/core/engine/index.ts";
import type { ActionAnswer } from "../../lib/core/engine/index.ts";
import type { BrowserDatabaseChanges } from "../../lib/core/storage/index.ts";
import {
  buildCollectionArchive,
  buildModArchive,
  buildTileArchive,
  findStoredEntry,
  planExportSync,
  readExportFileName,
} from "../../lib/user_catalog/index.ts";
import type {
  ArchivedEntry,
  CollectionArchive,
  UserCatalogEntry,
} from "../../lib/user_catalog/index.ts";
import { ActionDialog } from "../stage/ActionDialog.tsx";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import { applyExportSync } from "./export_syncs.ts";
import {
  cancelTicket,
  createReadTicket,
  keepIfCurrent,
} from "./read_tickets.ts";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import { GONE_ENTRY_MESSAGE } from "./UpdateDialog.tsx";
import {
  readArchivedEntry,
  readCollectionTileAddresses,
} from "./user_catalog_reads.ts";
import { waitForUserCatalogStart } from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";
import { StageDialogStatus } from "../stage/StageDialogParts.tsx";

/** The type of an exported file, by its kind. A collection is exported as a `.zip`. */
const EXPORT_FILE_TYPES: Record<UserCatalogEntry["kind"], string> = {
  mod: "application/zip",
  mosaic: "application/yaml",
  collection: "application/zip",
  tile: "text/markdown",
};

/** The message of a collection whose `.zip` is above the limit of `files.save`. */
export const LARGE_COLLECTION_MESSAGE =
  "The collection's .zip is larger than 20 MB, so it cannot be saved.";

/** The message of a tile whose `.zip` with its media is above the limit of `files.save`. */
export const LARGE_TILE_MESSAGE =
  "The tile's .zip is larger than 20 MB, so it cannot be saved.";

/** The message of a mod whose `.zip` with its files is above the limit of `files.save`. */
export const LARGE_MOD_MESSAGE =
  "The mod's .zip is larger than 20 MB, so it cannot be saved.";

/** The type of an exported `.zip`: a collection, or a tile with its stored media. */
const ARCHIVE_TYPE = "application/zip";

interface ExportMosaicDialogProps {
  shownId: number;
  mod: ActionMod;
  /** The stored entry's address. */
  address: string;
  userCatalog: UserCatalogStore;
  onAnswer: (id: number, answer: ActionAnswer) => void;
}

/** What the export shows: the files being read, the save question with the sync it makes, or why there is none. */
type ExportState =
  | { kind: "reading" }
  | {
      kind: "ready";
      action: SaveFileAction;
      changes: BrowserDatabaseChanges<UserCatalogEntry>;
    }
  | { kind: "failed"; message: string };

function buildFailedState(message: string): ExportState {
  const failed: ExportState = { kind: "failed", message };
  return failed;
}

/** A stored mosaic's or tile's file: its exact text, under its provenance file name. */
function buildFileExport(archived: ArchivedEntry): ExportState {
  const ready: ExportState = {
    kind: "ready",
    action: {
      kind: "save",
      name: readExportFileName(archived.entry),
      type: EXPORT_FILE_TYPES[archived.entry.kind],
      bytes: new TextEncoder().encode(archived.text),
    },
    changes: planExportSync(archived.entry, archived.currentVersion),
  };
  return ready;
}

/** The `.zip` of a stored tile with its media, or of a stored mod with its files, unless it is too large. */
function buildArchiveExport(
  archive: CollectionArchive,
  largeMessage: string,
): ExportState {
  if (archive.bytes.byteLength > MAX_SAVE_BYTES) {
    return buildFailedState(largeMessage);
  }
  const ready: ExportState = {
    kind: "ready",
    action: {
      kind: "save",
      name: archive.name,
      type: ARCHIVE_TYPE,
      bytes: new Uint8Array(archive.bytes),
    },
    changes: archive.changes,
  };
  return ready;
}

/** The stored tile entries, with their texts, at the addresses a collection lists. */
async function readListedTiles(
  store: UserCatalogStore,
  tileAddresses: readonly string[],
): Promise<ArchivedEntry[]> {
  const tiles: ArchivedEntry[] = [];
  for (const address of tileAddresses) {
    const entry = findStoredEntry(store.snapshot.entries, address);
    const read =
      entry?.kind === "tile" ? await readArchivedEntry(store, entry) : null;
    if (read !== null) {
      tiles.push(read);
    }
  }
  return tiles;
}

/** A stored collection's `.zip`: its file and the stored tiles it lists at its root. */
async function buildCollectionExport(
  store: UserCatalogStore,
  collection: ArchivedEntry,
): Promise<ExportState> {
  const tileAddresses = await readCollectionTileAddresses(
    store,
    collection.entry.address,
  );
  const archive = buildCollectionArchive(
    collection,
    tileAddresses,
    await readListedTiles(store, tileAddresses),
  );
  if (archive.bytes.byteLength > MAX_SAVE_BYTES) {
    return buildFailedState(LARGE_COLLECTION_MESSAGE);
  }
  const ready: ExportState = {
    kind: "ready",
    action: {
      kind: "save",
      name: archive.name,
      type: EXPORT_FILE_TYPES.collection,
      bytes: new Uint8Array(archive.bytes),
    },
    changes: archive.changes,
  };
  return ready;
}

async function readExportState(
  store: UserCatalogStore,
  address: string,
): Promise<ExportState> {
  await waitForUserCatalogStart(store);
  const entry = findStoredEntry(store.snapshot.entries, address);
  const archived =
    entry === null ? null : await readArchivedEntry(store, entry);
  if (archived === null) {
    return buildFailedState(GONE_ENTRY_MESSAGE);
  }
  if (archived.entry.kind === "tile" && archived.media.length > 0) {
    return buildArchiveExport(buildTileArchive(archived), LARGE_TILE_MESSAGE);
  }
  if (archived.entry.kind === "mod") {
    return buildArchiveExport(buildModArchive(archived), LARGE_MOD_MESSAGE);
  }
  if (archived.entry.kind !== "collection") {
    return buildFileExport(archived);
  }
  try {
    return await buildCollectionExport(store, archived);
  } catch (error) {
    return buildFailedState(
      error instanceof Error ? error.message : String(error),
    );
  }
}

/**
 * `userCatalog.export`: the save dialog of `files.save` for a stored entry's
 * file, once its text is read: a mosaic's or a tile's exact text, a tile's
 * `.zip` with the stored media it refers to, a collection's `.zip`, with
 * the stored tiles it lists at its root and their media, or a mod's `.zip`
 * with the files it brought. Save
 * downloads it, makes what it holds unchanged since export, and answers
 * `true`. Cancel and Escape answer `false`.
 */
export function ExportMosaicDialog({
  shownId,
  mod,
  address,
  userCatalog,
  onAnswer,
}: ExportMosaicDialogProps): ReactElement {
  const [state, setState] = useState<ExportState>({ kind: "reading" });

  useEffect(
    function readStoredFile(): () => void {
      const ticket = createReadTicket();
      void readExportState(userCatalog, address).then(
        (keepIfCurrent<ExportState>).bind(undefined, ticket, setState),
      );
      return cancelTicket.bind(undefined, ticket);
    },
    [userCatalog, address],
  );

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  if (state.kind === "ready") {
    return (
      <ActionDialog
        shown={{ id: shownId, mod, action: state.action }}
        onAnswer={applyExportSync.bind(
          undefined,
          userCatalog,
          state.changes,
          onAnswer,
        )}
      />
    );
  }
  const entry = findStoredEntry(userCatalog.snapshot.entries, address);
  return (
    <CatalogDialogFrame
      shownId={shownId}
      title={`Export a ${ENTRY_KIND_NAMES[entry?.kind ?? "mosaic"].noun}`}
      mod={mod}
      error={state.kind === "failed" ? state.message : null}
      acceptLabel={null}
      isAcceptDisabled
      onAccept={handleCancel}
      onCancel={handleCancel}
    >
      {state.kind === "reading" ? (
        <StageDialogStatus>Reading the file…</StageDialogStatus>
      ) : null}
    </CatalogDialogFrame>
  );
}
