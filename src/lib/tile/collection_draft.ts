import { isMap, isSeq } from "yaml";
import {
  isYamlMapping,
  parseYaml,
  readYamlDocument,
  readYamlErrorLine,
  YamlParseError,
} from "../files/index.ts";
import type { ParsedYaml, YamlMapping, YamlValue } from "../files/index.ts";
import { readCollectionFormat } from "./collection_format.ts";
import { planCollectionSlots } from "./collection_plan.ts";
import type { PlannedSlot } from "./collection_plan.ts";
import { CollectionFormatError } from "./tile_errors.ts";

/**
 * The address a collection draft without one is read at. Its relative tile
 * paths resolve against it, so they can be read, but they name no tile.
 */
export const COLLECTION_DRAFT_ADDRESS = "teselarium-draft:///collection.yaml";

/** An error or a warning of a collection draft, at its 1-based line, or `null` when it has none. */
export interface CollectionDraftProblem {
  message: string;
  line: number | null;
}

/** A tile entry's location as written: its `path` or its `url`. */
export type CollectionDraftEntry = { path: string } | { url: string };

/** A tile entry of a draft, as written, with the address it resolves to and its error. */
export interface CollectionDraftTile {
  /** `null` for an entry without exactly one string `path` or `url`. */
  entry: CollectionDraftEntry | null;
  /** The resolved address, or `null` for an entry that does not resolve. */
  source: string | null;
  /** The message of the entry's error, or `null`. */
  error: string | null;
}

/** The fields a collection draft holds as written, so a form can show them without reading YAML. */
export interface CollectionDraftFields {
  title: string | null;
  description: string | null;
  /** One per entry of the `tiles` list, in entry order; none when it is not a list. */
  tiles: CollectionDraftTile[];
}

/** What validating a collection draft reports: its problems, and its fields, `null` when the text cannot be read. */
export interface CollectionDraftValidation {
  errors: CollectionDraftProblem[];
  warnings: CollectionDraftProblem[];
  draft: CollectionDraftFields | null;
}

function buildProblem(
  message: string,
  line: number | null,
): CollectionDraftProblem {
  const problem: CollectionDraftProblem = { message, line };
  return problem;
}

function buildUnreadValidation(
  errors: CollectionDraftProblem[],
): CollectionDraftValidation {
  const validation: CollectionDraftValidation = {
    errors,
    warnings: [],
    draft: null,
  };
  return validation;
}

function readParseProblem(error: YamlParseError): CollectionDraftProblem {
  const errorLine = readYamlErrorLine(error);
  if (errorLine === null) {
    return buildProblem(error.message, null);
  }
  return buildProblem(`YAML: ${errorLine.reason}`, errorLine.line);
}

/** The 1-based line of a character offset of `content`. */
function readLineAt(content: string, offset: number): number {
  let line = 1;
  for (let index = 0; index < offset && index < content.length; index += 1) {
    if (content[index] === "\n") {
      line += 1;
    }
  }
  return line;
}

/** The 1-based line of each entry of the `collection.tiles` list, in entry order. */
function readEntryLines(content: string, source: string): (number | null)[] {
  const lines: (number | null)[] = [];
  const document = readYamlDocument({ source, content });
  const collection = document.get("collection", true);
  const tiles = isMap(collection) ? collection.get("tiles", true) : null;
  if (!isSeq(tiles)) {
    return lines;
  }
  for (const item of tiles.items) {
    const range = (item as { range?: [number, number, number] }).range;
    lines.push(range === undefined ? null : readLineAt(content, range[0]));
  }
  return lines;
}

function readText(mapping: YamlMapping, key: string): string | null {
  const value = mapping[key];
  return typeof value === "string" ? value : null;
}

/** An entry's location as written, when it has exactly one string `path` or `url`. */
function readDraftEntry(entry: YamlValue): CollectionDraftEntry | null {
  if (!isYamlMapping(entry)) {
    return null;
  }
  const hasPath = entry.path !== undefined;
  const hasUrl = entry.url !== undefined;
  if (hasPath && !hasUrl && typeof entry.path === "string") {
    const pathEntry: CollectionDraftEntry = { path: entry.path };
    return pathEntry;
  }
  if (hasUrl && !hasPath && typeof entry.url === "string") {
    const urlEntry: CollectionDraftEntry = { url: entry.url };
    return urlEntry;
  }
  return null;
}

/** Whether an entry is a relative `path`, which a new collection cannot resolve. */
function isPathEntry(entry: CollectionDraftEntry | null): boolean {
  return entry !== null && "path" in entry;
}

/** A relative `path` in a new collection: an error that asks for an absolute `url`. */
function buildNewCollectionSlot(position: number): PlannedSlot {
  const slot: PlannedSlot = {
    kind: "issue",
    issue: {
      level: "error",
      source: COLLECTION_DRAFT_ADDRESS,
      message: `Tile entry ${position}: a new collection cannot list a relative "path"; it must be an absolute "url"`,
    },
  };
  return slot;
}

/** The address a slot resolves to: a tile to load, or one repeated, which still resolves. */
function readSlotSource(slot: PlannedSlot): string | null {
  if (slot.kind === "load") {
    return slot.href;
  }
  return slot.issue.level === "warning" ? slot.issue.source : null;
}

function readSlotError(slot: PlannedSlot): string | null {
  if (slot.kind === "issue" && slot.issue.level === "error") {
    return slot.issue.message;
  }
  return null;
}

/** The tile entries planned as the collection loader plans them, and the error of each relative path of a new draft. */
function planDraftSlots(
  entries: readonly YamlValue[],
  address: string | null,
): PlannedSlot[] {
  const collectionUrl = new URL(address ?? COLLECTION_DRAFT_ADDRESS);
  const slots = planCollectionSlots(entries, collectionUrl);
  if (address !== null) {
    return slots;
  }
  const draftSlots: PlannedSlot[] = [];
  for (const [index, slot] of slots.entries()) {
    const isRelative = isPathEntry(readDraftEntry(entries[index]));
    draftSlots.push(isRelative ? buildNewCollectionSlot(index + 1) : slot);
  }
  return draftSlots;
}

function readFormatProblem(parsedYaml: ParsedYaml): CollectionDraftProblem[] {
  const problems: CollectionDraftProblem[] = [];
  try {
    readCollectionFormat(parsedYaml);
  } catch (error) {
    if (!(error instanceof CollectionFormatError)) {
      throw error;
    }
    problems.push(buildProblem(error.message, null));
  }
  return problems;
}

/** Sorts the slots' issues into errors and warnings, each at its entry's line. */
function addEntryProblems(
  validation: CollectionDraftValidation,
  slots: PlannedSlot[],
  lines: (number | null)[],
): void {
  for (const [index, slot] of slots.entries()) {
    if (slot.kind !== "issue") {
      continue;
    }
    const problem = buildProblem(slot.issue.message, lines[index] ?? null);
    if (slot.issue.level === "error") {
      validation.errors.push(problem);
    } else {
      validation.warnings.push(problem);
    }
  }
}

function buildDraftTiles(
  entries: readonly YamlValue[],
  slots: PlannedSlot[],
): CollectionDraftTile[] {
  const tiles: CollectionDraftTile[] = [];
  for (const [index, entry] of entries.entries()) {
    tiles.push({
      entry: readDraftEntry(entry),
      source: readSlotSource(slots[index]),
      error: readSlotError(slots[index]),
    });
  }
  return tiles;
}

/**
 * Validates a collection draft, the text of a collection file to be saved
 * at `address`, or `null` for a new collection, whose tiles must be absolute
 * `url`s. Requests no tile. Reports the collection loader's YAML and format
 * errors, a YAML error at its line, the entry issues of its index, each at
 * its entry's line, and its fields as written. The fields are `null` when
 * the text cannot be read: a YAML error, or no `collection` mapping.
 */
export function validateCollectionDraft(
  content: string,
  address: string | null,
): CollectionDraftValidation {
  const source = address ?? COLLECTION_DRAFT_ADDRESS;
  let parsedYaml: ParsedYaml;
  let lines: (number | null)[];
  try {
    parsedYaml = parseYaml({ source, content });
    lines = readEntryLines(content, source);
  } catch (error) {
    if (!(error instanceof YamlParseError)) {
      throw error;
    }
    return buildUnreadValidation([readParseProblem(error)]);
  }
  const collection = parsedYaml.content.collection;
  if (!isYamlMapping(collection)) {
    return buildUnreadValidation(readFormatProblem(parsedYaml));
  }
  const entries = Array.isArray(collection.tiles) ? collection.tiles : [];
  const slots = planDraftSlots(entries, address);
  const validation: CollectionDraftValidation = {
    errors: readFormatProblem(parsedYaml),
    warnings: [],
    draft: {
      title: readText(collection, "title"),
      description: readText(collection, "description"),
      tiles: buildDraftTiles(entries, slots),
    },
  };
  addEntryProblems(validation, slots, lines);
  return validation;
}
