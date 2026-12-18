import { isYamlMapping, resolveLocation } from "../../files/index.ts";
import type { YamlMapping } from "../../files/index.ts";
import {
  applyCollectionEdits,
  CollectionEditError,
  makeCollectionCopyDraft,
  NEW_COLLECTION_DRAFT,
  readCollectionEdits,
  readTileCollectionIndex,
  validateCollectionDraft,
} from "../../tile/index.ts";
import type {
  CollectionDraftValidation,
  TileCollectionIndex,
} from "../../tile/index.ts";
import { checkOpenGrant } from "../permissions/index.ts";
import { describeEngineError, ModMethodError } from "./engine_errors.ts";
import {
  buildDraftStart,
  checkEditableSource,
  readDraftMode,
  readDraftReference,
} from "./entry_drafts.ts";
import type { DraftStart } from "./entry_drafts.ts";
import { LOAD_FAILED, PERMISSION_DENIED } from "./mod_messages.ts";
import { readRequiredText, throwInvalidParams } from "./mod_methods.ts";
import type { ModMethodContext, ModMethodTable } from "./mod_methods.ts";

const INSPECT_METHOD = "collections.inspect";
const DRAFT_METHOD = "collections.draft";
const VALIDATE_METHOD = "collections.validate";
const EDIT_METHOD = "collections.edit";

/** What `collections.edit` answers: the draft's new text. */
export interface CollectionEditResult {
  content: string;
}

/** Resolves a collection location against the app's address, or raises `INVALID_PARAMS` naming `method`. */
function resolveRequestedCollection(
  context: ModMethodContext,
  location: string,
  method: string,
): string {
  try {
    const source = resolveLocation(location, context.fetchOptions.baseUrl);
    return source.href;
  } catch (error) {
    throwInvalidParams(method, describeEngineError(error));
  }
}

/**
 * Checks that the requesting mod may reach the collection file at `source`:
 * a granted `open` permission for its origin. Runs before any request, so a
 * mod without the grant cannot make the engine fetch a URL.
 */
function checkCollectionAccess(
  context: ModMethodContext,
  source: string,
): void {
  const denial = checkOpenGrant(context.grants, source, "collections");
  if (denial !== null) {
    throw new ModMethodError(PERMISSION_DENIED, denial);
  }
}

/** The index of the collection at `source`, after checking `open` for it. Raises `LOAD_FAILED` when it cannot be read. */
async function readCheckedIndex(
  context: ModMethodContext,
  source: string,
): Promise<TileCollectionIndex> {
  checkCollectionAccess(context, source);
  try {
    const collectionIndex = await readTileCollectionIndex(
      source,
      context.fetchOptions,
    );
    return collectionIndex;
  } catch (error) {
    throw new ModMethodError(LOAD_FAILED, describeEngineError(error), {
      cause: error,
    });
  }
}

/** `collections.inspect { collection }`: the collection's index, with no tile requested. */
async function inspectRequestedCollection(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<TileCollectionIndex> {
  const location = readRequiredText(params, "collection", INSPECT_METHOD);
  const source = resolveRequestedCollection(context, location, INSPECT_METHOD);
  return readCheckedIndex(context, source);
}

/** The text of a copy of the collection read at `source`. Raises `LOAD_FAILED` when it cannot be made. */
function makeCheckedCopy(content: string, source: string): string {
  try {
    return makeCollectionCopyDraft(content, source);
  } catch (error) {
    throw new ModMethodError(LOAD_FAILED, describeEngineError(error), {
      cause: error,
    });
  }
}

/**
 * `collections.draft { mode, collection? }`: the first text of a draft,
 * the stored collection's text for `edit`, a copy's for `copy` (its tile
 * paths made absolute), or a new collection's for `new`, with the `entry`
 * and `copiedFrom` its save takes. Reads the collection file with the grant
 * `collections.inspect` needs, and requests no tile.
 */
async function startRequestedDraft(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<DraftStart> {
  const mode = readDraftMode(params, DRAFT_METHOD);
  const location = readDraftReference(params, "collection", mode, DRAFT_METHOD);
  if (location === null) {
    return buildDraftStart(NEW_COLLECTION_DRAFT, mode, null);
  }
  const resolved = resolveRequestedCollection(context, location, DRAFT_METHOD);
  checkEditableSource(resolved, mode, "collections", DRAFT_METHOD);
  const collectionIndex = await readCheckedIndex(context, resolved);
  const source = collectionIndex.source;
  const content =
    mode === "copy"
      ? makeCheckedCopy(collectionIndex.content, source)
      : collectionIndex.content;
  return buildDraftStart(content, mode, source);
}

/** The optional `collection` of a draft request: the address the draft is saved at, resolved, or `null` for a new collection. */
function readDraftAddress(
  context: ModMethodContext,
  params: YamlMapping,
  method: string,
): string | null {
  if (params.collection === undefined || params.collection === null) {
    return null;
  }
  const location = readRequiredText(params, "collection", method);
  return resolveRequestedCollection(context, location, method);
}

/**
 * `collections.validate { content, collection? }`: the errors, warnings and
 * fields of a collection draft. Needs no permission, requests no file, and
 * asks the user nothing.
 */
async function validateRequestedDraft(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<CollectionDraftValidation> {
  const content = readRequiredText(params, "content", VALIDATE_METHOD);
  const address = readDraftAddress(context, params, VALIDATE_METHOD);
  return validateCollectionDraft(content, address);
}

/** Raises `INVALID_PARAMS` naming `collections.edit` for a refused edit. Rethrows any other error. */
function throwEditError(error: unknown): never {
  if (error instanceof CollectionEditError) {
    throwInvalidParams(EDIT_METHOD, error.reason);
  }
  throw error;
}

/**
 * `collections.edit { content, collection?, edits }`: the draft with the
 * form's edits applied, keeping its comments and kept entries, new tiles
 * written relative to `collection` when they are stored beside it. Needs no
 * permission and requests no file.
 */
async function editRequestedDraft(
  context: ModMethodContext,
  params: YamlMapping,
): Promise<CollectionEditResult> {
  const content = readRequiredText(params, "content", EDIT_METHOD);
  const address = readDraftAddress(context, params, EDIT_METHOD);
  if (!isYamlMapping(params.edits)) {
    throwInvalidParams(EDIT_METHOD, '"edits" must be a mapping');
  }
  try {
    const edits = readCollectionEdits(params.edits);
    const result: CollectionEditResult = {
      content: applyCollectionEdits(content, address, edits),
    };
    return result;
  } catch (error) {
    throwEditError(error);
  }
}

/** The `collections.*` requests: reading tile collections without loading them, and starting, validating and editing their drafts. */
export const COLLECTIONS_METHODS: ModMethodTable = {
  "collections.inspect": inspectRequestedCollection,
  "collections.draft": startRequestedDraft,
  "collections.validate": validateRequestedDraft,
  "collections.edit": editRequestedDraft,
};
