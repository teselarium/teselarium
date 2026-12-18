import { useEffect, useState } from "react";
import type { ReactElement } from "react";
import type { ActionAnswer } from "../../lib/core/engine/index.ts";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import { validateCollectionDraft } from "../../lib/tile/index.ts";
import type {
  CollectionDraftFields,
  CollectionDraftProblem,
} from "../../lib/tile/index.ts";
import {
  diffCollections,
  findStoredEntry,
  planSave,
} from "../../lib/user_catalog/index.ts";
import type {
  CollectionChange,
  CollectionTextField,
  UserCatalogEntry,
} from "../../lib/user_catalog/index.ts";
import { Badge } from "../Badge.tsx";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import {
  BadgedChange,
  DraftProblemList,
  SaveChangeList,
} from "./SaveDialogParts.tsx";
import {
  cancelTicket,
  createReadTicket,
  keepIfCurrent,
} from "./read_tickets.ts";
import type { SaveKind } from "./SaveMosaicDialog.tsx";
import { GONE_ENTRY_MESSAGE } from "./UpdateDialog.tsx";
import { readUserTileLabels } from "./user_catalog_reads.ts";
import {
  applyUserCatalogChanges,
  readUserCatalogText,
  readUserCatalogVersions,
  waitForUserCatalogStart,
} from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";
import { StageDialogStatus } from "../stage/StageDialogParts.tsx";

interface SaveCollectionDialogProps {
  shownId: number;
  mod: ActionMod;
  /** The draft's text. */
  content: string;
  /** The stored entry it replaces, or `null` for a new collection. */
  address: string | null;
  /** For a new collection, the address it is a copy of, or `null`. */
  copiedFrom: string | null;
  kind: SaveKind;
  userCatalog: UserCatalogStore;
  /** Answered with the saved address, or `false` when nothing was saved. */
  onAnswer: (id: number, answer: ActionAnswer) => void;
}

/** What the confirmation found once the draft was checked. */
interface SaveCheck {
  errors: CollectionDraftProblem[];
  warnings: CollectionDraftProblem[];
  changes: CollectionChange[];
  /** The label of each added or removed tile, by address. */
  labels: Map<string, string>;
  /** The draft's fields, or `null` with errors. */
  draft: CollectionDraftFields | null;
  /** The stored entry the save replaces, or `null` for a new collection. */
  entry: UserCatalogEntry | null;
}

type SaveState =
  { kind: "checking" } | { kind: "gone" } | { kind: "ready"; check: SaveCheck };

const FIELD_LABELS: Record<CollectionTextField, string> = {
  title: "Title",
  description: "Description",
};

/** The fields of the saved version, or `null` when there is none or it cannot be read. */
async function readSavedFields(
  store: UserCatalogStore,
  address: string | null,
): Promise<CollectionDraftFields | null> {
  if (address === null) {
    return null;
  }
  const savedText = await readUserCatalogText(store, address);
  if (savedText === null) {
    return null;
  }
  return validateCollectionDraft(savedText, address).draft;
}

function listChangedTiles(changes: readonly CollectionChange[]): string[] {
  const sources: string[] = [];
  for (const change of changes) {
    if (change.kind === "tile") {
      sources.push(change.source);
    }
  }
  return sources;
}

async function readSaveState(
  store: UserCatalogStore,
  content: string,
  address: string | null,
): Promise<SaveState> {
  await waitForUserCatalogStart(store);
  const entry =
    address === null ? null : findStoredEntry(store.snapshot.entries, address);
  if (address !== null && entry === null) {
    const gone: SaveState = { kind: "gone" };
    return gone;
  }
  const validation = validateCollectionDraft(content, address);
  const draft = validation.errors.length > 0 ? null : validation.draft;
  const changes =
    draft === null
      ? []
      : diffCollections(await readSavedFields(store, address), draft);
  const ready: SaveState = {
    kind: "ready",
    check: {
      errors: validation.errors,
      warnings: validation.warnings,
      changes,
      labels: await readUserTileLabels(store, listChangedTiles(changes)),
      draft,
      entry,
    },
  };
  return ready;
}

/** Writes the save. Resolves with the saved address. */
async function saveDraft(
  store: UserCatalogStore,
  content: string,
  check: SaveCheck,
  copiedFrom: string | null,
  kind: SaveKind,
): Promise<string> {
  const versions =
    check.entry === null
      ? []
      : await readUserCatalogVersions(store, check.entry.address);
  const plan = planSave({
    entryKind: "collection",
    draft: content,
    title: check.draft?.title ?? "",
    entry: check.entry,
    copiedFrom: check.entry === null ? copiedFrom : null,
    versions,
    now: new Date(),
    kind,
  });
  await applyUserCatalogChanges(store, plan.changes);
  return plan.address;
}

/** "Before → after", or the new value alone for a new collection. */
function describeField(
  change: Extract<CollectionChange, { kind: "field" }>,
  isNew: boolean,
): string {
  const after = change.after ?? "none";
  if (isNew) {
    return `${FIELD_LABELS[change.field]}: ${after}`;
  }
  return `${FIELD_LABELS[change.field]}: ${change.before ?? "none"} → ${after}`;
}

function renderChange(
  change: CollectionChange,
  index: number,
  check: SaveCheck,
): ReactElement {
  if (change.kind === "field") {
    return (
      <li key={index} className="py-1" data-collection-change="field">
        {describeField(change, check.entry === null)}
      </li>
    );
  }
  if (change.kind === "order") {
    return (
      <li key={index} className="py-1" data-collection-change="order">
        The order of the tiles changed.
      </li>
    );
  }
  const isAdded = change.change === "added";
  return (
    <BadgedChange
      key={index}
      data-collection-change="tile"
      data-tile-change={change.change}
    >
      <Badge variant={isAdded ? "success" : "outline"}>
        {isAdded ? "Added" : "Removed"}
      </Badge>
      <span className="min-w-0">
        {check.labels.get(change.source) ?? change.source}
      </span>
    </BadgedChange>
  );
}

function describeIntro(check: SaveCheck): string {
  if (check.entry === null) {
    return "The collection is stored in this browser as a new collection:";
  }
  if (check.changes.length === 0) {
    return "Nothing changes from the saved version.";
  }
  return "These changes are saved:";
}

function renderChanges(check: SaveCheck): ReactElement {
  const items: ReactElement[] = [];
  for (const [index, change] of check.changes.entries()) {
    items.push(renderChange(change, index, check));
  }
  return (
    <>
      <p className="m-0 text-sm">{describeIntro(check)}</p>
      {items.length === 0 ? null : <SaveChangeList>{items}</SaveChangeList>}
      <DraftProblemList
        problems={check.warnings}
        label="Warnings"
        className="text-warning"
      />
    </>
  );
}

function renderBody(state: SaveState): ReactElement | null {
  if (state.kind === "checking") {
    return <StageDialogStatus>Checking the collection…</StageDialogStatus>;
  }
  if (state.kind === "gone") {
    return null;
  }
  if (state.check.errors.length > 0) {
    return (
      <>
        <p className="m-0 text-sm">
          The collection has errors, so it cannot be saved:
        </p>
        <DraftProblemList
          problems={state.check.errors}
          label="Errors"
          className="text-destructive"
        />
      </>
    );
  }
  return renderChanges(state.check);
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/**
 * `userCatalog.save` of a collection, and a restore from its history: "Save
 * collection". It validates the draft without requesting any tile, then
 * lists what changes from the saved version, or the whole collection for a
 * new one: the title, the description, each tile added (a success badge) or
 * removed (an outline badge) by its label, and whether the order changed. A
 * draft with errors lists them and offers only "Close". "Save" writes the
 * file, its entry and a version, and answers the saved address; the tiles it
 * lists do not change. Cancel and Escape answer `false`.
 */
export function SaveCollectionDialog({
  shownId,
  mod,
  content,
  address,
  copiedFrom,
  kind,
  userCatalog,
  onAnswer,
}: SaveCollectionDialogProps): ReactElement {
  const [state, setState] = useState<SaveState>({ kind: "checking" });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(
    function checkDraft(): () => void {
      const ticket = createReadTicket();
      void readSaveState(userCatalog, content, address).then(
        (keepIfCurrent<SaveState>).bind(undefined, ticket, setState),
      );
      return cancelTicket.bind(undefined, ticket);
    },
    [userCatalog, content, address],
  );

  async function save(check: SaveCheck): Promise<void> {
    setIsSaving(true);
    setError(null);
    try {
      const saved = await saveDraft(
        userCatalog,
        content,
        check,
        copiedFrom,
        kind,
      );
      onAnswer(shownId, saved);
    } catch (saveError) {
      setError(describeError(saveError));
      setIsSaving(false);
    }
  }

  function handleSave(): void {
    if (state.kind === "ready") {
      void save(state.check);
    }
  }

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  const canSave = state.kind === "ready" && state.check.errors.length === 0;
  return (
    <CatalogDialogFrame
      shownId={shownId}
      title="Save collection"
      mod={mod}
      error={state.kind === "gone" ? GONE_ENTRY_MESSAGE : error}
      acceptLabel={canSave ? "Save" : null}
      cancelLabel={canSave || state.kind === "checking" ? "Cancel" : "Close"}
      isAcceptDisabled={isSaving}
      onAccept={handleSave}
      onCancel={handleCancel}
    >
      {renderBody(state)}
    </CatalogDialogFrame>
  );
}
