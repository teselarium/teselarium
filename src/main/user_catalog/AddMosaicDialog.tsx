import { useId, useState } from "react";
import type { ChangeEvent, FormEvent, ReactElement } from "react";
import { Input } from "../Input.tsx";
import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@/vendor/shadcn/ui/field.tsx";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import { buildRemoteEntry } from "../../lib/user_catalog/index.ts";
import type {
  FileKind,
  UserCatalogKind,
} from "../../lib/user_catalog/index.ts";
import { CatalogDialogFrame } from "./CatalogDialogFrame.tsx";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import {
  checkRemoteEntry,
  isListedEntry,
  readRemoteFileKind,
  resolveRemoteEntryAddress,
} from "./user_catalog_reads.ts";
import {
  applyUserCatalogChanges,
  waitForUserCatalogStart,
} from "./user_catalog_store.ts";
import type { UserCatalogStore } from "./user_catalog_store.ts";
import { StageDialogStatus } from "../stage/StageDialogParts.tsx";

/** The message of an address that is not `http:` or `https:`. */
export const WRONG_SCHEME_MESSAGE =
  "The address must start with http:// or https://.";

/** The message of a mod file, which cannot be added yet. */
export const MOD_REFUSED_MESSAGE = "Mods cannot be added yet.";

/** The message of a file that is not a mosaic, a tile collection or a tile. */
function describeNoKind(address: string): string {
  const message = `"${address}" is not a mosaic, a tile collection or a tile: a YAML file needs a "mosaic" or a "collection" mapping, and a tile ends in .md.`;
  return message;
}

/** The message of an entry the catalog already lists. */
function describeAlreadyListed(kind: UserCatalogKind): string {
  const message = `The catalog already lists this ${ENTRY_KIND_NAMES[kind].noun}.`;
  return message;
}

const WEB_PROTOCOLS = new Set(["http:", "https:"]);

interface AddMosaicDialogProps {
  shownId: number;
  mod: ActionMod;
  /** The resolved address the field starts with, or `null`. */
  suggested: string | null;
  userCatalog: UserCatalogStore;
  onAnswer: (id: number, accepted: boolean) => void;
}

function describeError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The typed address as a file's address, or `null` when it is not `http:` or `https:`. */
function readWebAddress(typed: string): string | null {
  const trimmed = typed.trim();
  if (!URL.canParse(trimmed) || !WEB_PROTOCOLS.has(new URL(trimmed).protocol)) {
    return null;
  }
  return resolveRemoteEntryAddress(trimmed);
}

/** Why a file that is no entry kind cannot be added: a mod, or a file of no kind. */
function describeRefusedKind(
  kind: Exclude<FileKind, UserCatalogKind>,
  address: string,
): string {
  if (kind === "mod") {
    return MOD_REFUSED_MESSAGE;
  }
  return describeNoKind(address);
}

/**
 * Adds the file at `address` as a remote entry of its kind, read from its
 * content: a mosaic without its mod or collection, a collection without any
 * of its tiles, or a tile. Resolves with the reason it was not added, or
 * `null` once it is.
 */
async function addRemoteFile(
  store: UserCatalogStore,
  address: string,
): Promise<string | null> {
  const kind = await readRemoteFileKind(store, address);
  if (kind === "mod" || kind === "unknown") {
    return describeRefusedKind(kind, address);
  }
  if (await isListedEntry(store, address, kind)) {
    return describeAlreadyListed(kind);
  }
  await checkRemoteEntry(store, address, kind);
  await applyUserCatalogChanges(store, {
    putFiles: [],
    putEntries: [buildRemoteEntry(address, kind, new Date())],
    deleteAddresses: [],
  });
  return null;
}

/** Adds the typed address's file. Resolves with the reason it was not added, or `null` once it is. */
async function addTypedAddress(
  store: UserCatalogStore,
  typed: string,
): Promise<string | null> {
  const address = readWebAddress(typed);
  if (address === null) {
    return WRONG_SCHEME_MESSAGE;
  }
  // The stage lists the user's entries once the store has read them.
  await waitForUserCatalogStart(store);
  try {
    return await addRemoteFile(store, address);
  } catch (error) {
    return describeError(error);
  }
}

/**
 * `userCatalog.add`: "Add by URL", with a field for a file's address, filled
 * with the suggested one. "Add" reads the file alone, detects its kind, and
 * adds it as a remote mosaic, collection or tile, then answers `true`. A
 * wrong address, a file that cannot be read, is of no kind, is a mod or that
 * its kind's loader refuses, and an entry the catalog already lists are
 * shown, and nothing is added. Cancel and Escape answer `false`.
 */
export function AddMosaicDialog({
  shownId,
  mod,
  suggested,
  userCatalog,
  onAnswer,
}: AddMosaicDialogProps): ReactElement {
  const fieldId = useId();
  const [typed, setTyped] = useState(suggested ?? "");
  const [error, setError] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  async function addTyped(): Promise<void> {
    setIsAdding(true);
    setError(null);
    const reason = await addTypedAddress(userCatalog, typed);
    setIsAdding(false);
    if (reason === null) {
      onAnswer(shownId, true);
      return;
    }
    setError(reason);
  }

  function handleAdd(): void {
    void addTyped();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (typed.trim() !== "" && !isAdding) {
      handleAdd();
    }
  }

  function handleTypedChange(event: ChangeEvent<HTMLInputElement>): void {
    setTyped(event.target.value);
  }

  function handleCancel(): void {
    onAnswer(shownId, false);
  }

  return (
    <CatalogDialogFrame
      shownId={shownId}
      title="Add by URL"
      mod={mod}
      error={error}
      acceptLabel="Add"
      isAcceptDisabled={typed.trim() === "" || isAdding}
      onAccept={handleAdd}
      onCancel={handleCancel}
    >
      <form onSubmit={handleSubmit}>
        <Field>
          <FieldLabel htmlFor={fieldId}>Address</FieldLabel>
          <Input
            id={fieldId}
            type="url"
            className="min-h-8"
            placeholder="https://example.org/mosaics/map.yaml"
            value={typed}
            disabled={isAdding}
            onChange={handleTypedChange}
          />
          <FieldDescription>
            The address of a mosaic, a tile collection or a tile. The file stays
            on its site: your catalog keeps its address.
          </FieldDescription>
        </Field>
      </form>
      {isAdding ? (
        <StageDialogStatus>Reading the file…</StageDialogStatus>
      ) : null}
    </CatalogDialogFrame>
  );
}
