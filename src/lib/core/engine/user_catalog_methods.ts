import { resolveLocation } from "../../files/index.ts";
import type { YamlMapping } from "../../files/index.ts";
import { resolveCollectionReference } from "../../tile/index.ts";
import {
  findStoredEntry,
  findUserEntry,
  USER_CATALOG_KINDS,
} from "../../user_catalog/index.ts";
import type {
  UserCatalogEntry,
  UserCatalogKind,
} from "../../user_catalog/index.ts";
import type { CatalogAction } from "./app_actions.ts";
import { describeEngineError } from "./engine_errors.ts";
import {
  askUser,
  askUserForAddress,
  readRequiredText,
  throwInvalidParams,
} from "./mod_methods.ts";
import type { ModMethodContext, ModMethodTable } from "./mod_methods.ts";
import { resolveRequestedMod } from "./mods_methods.ts";
import { resolveRequestedMosaic } from "./mosaics_methods.ts";

/** The kinds of entry the app saves from a draft, and shows the history of. */
const DRAFT_KINDS: readonly ("mosaic" | "collection")[] = [
  "mosaic",
  "collection",
];

/** The params of a request that names an entry. */
const ENTRY_PARAMS: readonly string[] = ["kind", "entry"];

/** An entry a request names: its kind, and its address resolved as a reference of that kind. */
interface RequestedEntry {
  kind: UserCatalogKind;
  address: string;
}

/** Kinds as a message lists them: `"mosaic"`, or `"mosaic", "collection" or "tile"`. */
function describeKinds(kinds: readonly UserCatalogKind[]): string {
  const quoted: string[] = [];
  for (const kind of kinds) {
    quoted.push(`"${kind}"`);
  }
  if (quoted.length === 1) {
    return quoted[0];
  }
  const description = `${quoted.slice(0, -1).join(", ")} or ${quoted[quoted.length - 1]}`;
  return description;
}

function isEntryKind(value: unknown): value is UserCatalogKind {
  return USER_CATALOG_KINDS.includes(value as UserCatalogKind);
}

/** Raises `INVALID_PARAMS` for a param the method does not take, so a misspelled or second entry is not ignored. */
function checkParamNames(
  params: YamlMapping,
  allowed: readonly string[],
  method: string,
): void {
  for (const name of Object.keys(params)) {
    if (!allowed.includes(name)) {
      throwInvalidParams(method, `unknown param "${name}"`);
    }
  }
}

/** Reads the required `kind`: an entry kind that the method takes. Raises `INVALID_PARAMS`. */
function readEntryKind<Kind extends UserCatalogKind>(
  params: YamlMapping,
  takes: readonly Kind[],
  method: string,
): Kind {
  const kind = params.kind;
  if (!isEntryKind(kind)) {
    throwInvalidParams(
      method,
      `"kind" must be one of ${describeKinds(USER_CATALOG_KINDS)}`,
    );
  }
  if (!takes.includes(kind as Kind)) {
    throwInvalidParams(
      method,
      `it takes the kind ${describeKinds(takes)}, not "${kind}"`,
    );
  }
  return kind as Kind;
}

/**
 * Resolves an entry reference against the app's address as a reference of
 * its kind: a mod as a mod reference, a mosaic as a mosaic reference, a
 * collection's folder as its `collection.yaml`, and a tile as a tile
 * location. Raises `INVALID_PARAMS`.
 */
function resolveEntryReference(
  context: ModMethodContext,
  kind: UserCatalogKind | null,
  reference: string,
  method: string,
): string {
  if (kind === "mod") {
    return resolveRequestedMod(context, reference, method);
  }
  if (kind === "mosaic") {
    return resolveRequestedMosaic(context, reference, method);
  }
  const baseUrl = context.fetchOptions.baseUrl;
  try {
    if (kind === "collection") {
      return resolveCollectionReference(reference, baseUrl);
    }
    return resolveLocation(reference, baseUrl).href;
  } catch (error) {
    throwInvalidParams(method, describeEngineError(error));
  }
}

/** Reads the required `{ kind, entry }` of a request, the entry resolved by its kind. */
function readRequestedEntry(
  context: ModMethodContext,
  params: YamlMapping,
  takes: readonly UserCatalogKind[],
  method: string,
): RequestedEntry {
  checkParamNames(params, ENTRY_PARAMS, method);
  const kind = readEntryKind(params, takes, method);
  const reference = readRequiredText(params, "entry", method);
  const requested: RequestedEntry = {
    kind,
    address: resolveEntryReference(context, kind, reference, method),
  };
  return requested;
}

function isOfKind(
  entry: UserCatalogEntry | null,
  kind: UserCatalogKind,
): boolean {
  return entry !== null && entry.kind === kind;
}

/** Raises `INVALID_PARAMS` unless the entry is a stored entry of its kind. Checks skip it. */
function checkStoredEntry(
  context: ModMethodContext,
  requested: RequestedEntry,
  method: string,
): void {
  const entries = context.readUserCatalog();
  if (entries === null) {
    return;
  }
  const entry = findStoredEntry(entries, requested.address);
  if (!isOfKind(entry, requested.kind)) {
    throwInvalidParams(
      method,
      `the ${requested.kind} "${requested.address}" is not stored in this browser`,
    );
  }
}

/** Raises `INVALID_PARAMS` unless the entry is a user entry of its kind, stored or remote. Checks skip it. */
function checkUserEntry(
  context: ModMethodContext,
  requested: RequestedEntry,
  method: string,
): void {
  const entries = context.readUserCatalog();
  if (entries === null) {
    return;
  }
  const entry = findUserEntry(entries, requested.address);
  if (!isOfKind(entry, requested.kind)) {
    throwInvalidParams(
      method,
      `the ${requested.kind} "${requested.address}" is not in the user catalog`,
    );
  }
}

function askCatalogAction(
  context: ModMethodContext,
  method: string,
  action: CatalogAction,
): Promise<boolean> {
  return askUser(context, method, action);
}

/** `userCatalog.import`: the import dialog. Its params are ignored. */
async function importEntries(context: ModMethodContext): Promise<boolean> {
  return askCatalogAction(context, "userCatalog.import", {
    kind: "catalogImport",
  });
}

/** `userCatalog.update { kind, entry }`: the update dialog of a stored entry. */
async function updateEntry(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const method = "userCatalog.update";
  const requested = readRequestedEntry(
    context,
    params,
    USER_CATALOG_KINDS,
    method,
  );
  checkStoredEntry(context, requested, method);
  return askCatalogAction(context, method, {
    kind: "catalogUpdate",
    address: requested.address,
  });
}

/** The optional `kind` of `userCatalog.add`, or `null` without one. */
function readOptionalKind(
  params: YamlMapping,
  method: string,
): UserCatalogKind | null {
  if (params.kind === undefined || params.kind === null) {
    return null;
  }
  return readEntryKind(params, USER_CATALOG_KINDS, method);
}

/**
 * The optional `entry` of `userCatalog.add`, resolved as a reference of the
 * optional `kind`, or as a location without one, or `null` without an entry.
 */
function readSuggestedEntry(
  context: ModMethodContext,
  params: YamlMapping,
): string | null {
  const method = "userCatalog.add";
  checkParamNames(params, ENTRY_PARAMS, method);
  const kind = readOptionalKind(params, method);
  const reference = params.entry;
  if (reference === undefined || reference === null || reference === "") {
    return null;
  }
  if (typeof reference !== "string") {
    throwInvalidParams(method, '"entry" must be a string');
  }
  return resolveEntryReference(context, kind, reference, method);
}

/** `userCatalog.add { kind?, entry? }`: the "Add by URL" dialog, its field filled with `entry`. */
async function addEntry(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const suggested = readSuggestedEntry(context, params);
  return askCatalogAction(context, "userCatalog.add", {
    kind: "catalogAdd",
    suggested,
  });
}

/** `userCatalog.export { kind, entry }`: the save dialog of a stored entry's file, or of a collection's `.zip`. */
async function exportEntry(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const method = "userCatalog.export";
  const requested = readRequestedEntry(
    context,
    params,
    USER_CATALOG_KINDS,
    method,
  );
  checkStoredEntry(context, requested, method);
  return askCatalogAction(context, method, {
    kind: "catalogExport",
    address: requested.address,
  });
}

/** `userCatalog.remove { kind, entry }`: the confirmation that removes a user entry. */
async function removeEntry(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const method = "userCatalog.remove";
  const requested = readRequestedEntry(
    context,
    params,
    USER_CATALOG_KINDS,
    method,
  );
  checkUserEntry(context, requested, method);
  return askCatalogAction(context, method, {
    kind: "catalogRemove",
    address: requested.address,
  });
}

/** An optional param that is a non-empty string when given, or `null` when absent or `null`. Raises `INVALID_PARAMS`. */
function readOptionalText(
  params: YamlMapping,
  fieldName: string,
  method: string,
): string | null {
  if (params[fieldName] === undefined || params[fieldName] === null) {
    return null;
  }
  return readRequiredText(params, fieldName, method);
}

/** The optional `entry` of `userCatalog.save`: a stored entry's address, resolved by `kind`, or `null` for a new one. */
function readSavedEntry(
  context: ModMethodContext,
  params: YamlMapping,
  kind: UserCatalogKind,
  method: string,
): string | null {
  const reference = readOptionalText(params, "entry", method);
  if (reference === null) {
    return null;
  }
  const requested: RequestedEntry = {
    kind,
    address: resolveEntryReference(context, kind, reference, method),
  };
  checkStoredEntry(context, requested, method);
  return requested.address;
}

/** The params of `userCatalog.save`. */
const SAVE_PARAMS: readonly string[] = [
  "kind",
  "content",
  "entry",
  "copiedFrom",
];

/**
 * `userCatalog.save { kind, content, entry?, copiedFrom? }`: the save
 * confirmation of a draft, for a stored entry or a new one. It takes the
 * kinds `mosaic` and `collection`. Answers the saved entry's address, or
 * `null` when nothing was saved.
 */
async function saveEntry(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<string | null> {
  const method = "userCatalog.save";
  checkParamNames(params, SAVE_PARAMS, method);
  const kind = readEntryKind(params, DRAFT_KINDS, method);
  const content = readRequiredText(params, "content", method);
  const address = readSavedEntry(context, params, kind, method);
  const copiedFrom = readOptionalText(params, "copiedFrom", method);
  return askUserForAddress(context, method, {
    kind: "catalogSave",
    entryKind: kind,
    content,
    address,
    copiedFrom,
  });
}

/** `userCatalog.history { kind, entry }`: the history dialog of a stored mosaic or collection. Answers `true` once a version was restored. */
async function showHistory(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const method = "userCatalog.history";
  const requested = readRequestedEntry(context, params, DRAFT_KINDS, method);
  checkStoredEntry(context, requested, method);
  return askCatalogAction(context, method, {
    kind: "catalogHistory",
    address: requested.address,
  });
}

/** Raises `INVALID_PARAMS` unless a stored entry comes from `folder`. Checks skip it. */
function checkImportedFolder(
  context: ModMethodContext,
  folder: string,
  method: string,
): void {
  const entries = context.readUserCatalog();
  if (entries === null) {
    return;
  }
  for (const entry of entries) {
    if (entry.place === "browser" && entry.provenance.folder === folder) {
      return;
    }
  }
  throwInvalidParams(
    method,
    `no stored mosaic comes from the folder "${folder}"`,
  );
}

/** `userCatalog.exportFolder { folder }`: the save dialog of the folder's `.zip`. Answers `true` once it was saved. */
async function exportFolder(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<boolean> {
  const method = "userCatalog.exportFolder";
  const folder = readRequiredText(params, "folder", method);
  checkImportedFolder(context, folder, method);
  return askCatalogAction(context, method, {
    kind: "catalogExportFolder",
    folder,
  });
}

/**
 * The `userCatalog.*` requests: dialogs of the app that change the user
 * catalog, only for the visible mod, without any permission. Each answers
 * `true` once the user confirmed and the change is done, `false` otherwise,
 * except `userCatalog.save`, which answers the saved address or `null`.
 */
export const USER_CATALOG_METHODS: ModMethodTable = {
  "userCatalog.import": importEntries,
  "userCatalog.update": updateEntry,
  "userCatalog.add": addEntry,
  "userCatalog.export": exportEntry,
  "userCatalog.remove": removeEntry,
  "userCatalog.save": saveEntry,
  "userCatalog.history": showHistory,
  "userCatalog.exportFolder": exportFolder,
};
