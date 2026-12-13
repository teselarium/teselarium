import {
  buildBrowserFileAddress,
  MAX_STORED_MEDIA_BYTES,
  readMediaType,
} from "../files/index.ts";
import type { BrowserFileReader, PickedFile } from "../files/index.ts";
import type { Tile } from "../tile/index.ts";
import {
  buildRelativeAddress,
  listMediaReferences,
} from "./media_references.ts";
import type { MediaReference } from "./media_references.ts";

/** A picked media file that importing its tile stores. */
export interface PlannedMedia {
  /** The `teselarium-browser:` address it is stored at. */
  address: string;
  /** Its address relative to the tile, which "Keep both" resolves against the kept tile. */
  relative: string;
  type: string;
  bytes: ArrayBuffer;
}

/** What the review plans for the media a picked tile refers to. */
export interface TileMediaPlan {
  /** The picked media files importing the tile stores, in the order the tile refers to them. */
  media: PlannedMedia[];
  /** One warning per media file that will not show: neither picked nor stored, or too large. */
  warnings: string[];
  /** Every stored media address the tile refers to, picked, stored or missing. */
  references: string[];
  /** The paths of the picked media files the tile refers to, stored or too large, which are not ignored. */
  pickedPaths: string[];
}

/** Why a referenced media file will not show, by its reference as written. */
function describeMissingMedia(written: string): string {
  const warning = `"${written}" is not in this browser, so it will not show`;
  return warning;
}

function describeLargeMedia(written: string): string {
  const warning = `"${written}" is larger than 25 MB, so it will not be stored`;
  return warning;
}

/** The picked media files, among all picked files, with their paths trimmed of leading slashes. */
export function listPickedMedia(picked: readonly PickedFile[]): PickedFile[] {
  const media: PickedFile[] = [];
  for (const pickedFile of picked) {
    const path = pickedFile.path.replace(/^\/+/, "");
    if (readMediaType(path) !== null) {
      media.push({ path, content: pickedFile.content });
    }
  }
  return media;
}

/** The picked media file that would be stored at `address` under `root`, or `null`. */
function findPickedMedia(
  pickedMedia: readonly PickedFile[],
  root: string,
  address: string,
): PickedFile | null {
  for (const pickedFile of pickedMedia) {
    if (buildBrowserFileAddress(root, pickedFile.path) === address) {
      return pickedFile;
    }
  }
  return null;
}

/** No media: the plan of a row that is not a tile, or of a tile that did not load. */
export function buildEmptyPlan(): TileMediaPlan {
  const plan: TileMediaPlan = {
    media: [],
    warnings: [],
    references: [],
    pickedPaths: [],
  };
  return plan;
}

async function planPickedReference(
  plan: TileMediaPlan,
  reference: MediaReference,
  pickedFile: PickedFile,
  tileAddress: string,
): Promise<void> {
  plan.pickedPaths.push(pickedFile.path);
  if (pickedFile.content.size > MAX_STORED_MEDIA_BYTES) {
    plan.warnings.push(describeLargeMedia(reference.written));
    return;
  }
  plan.media.push({
    address: reference.address,
    relative: buildRelativeAddress(reference.address, tileAddress),
    type: reference.type,
    bytes: await pickedFile.content.arrayBuffer(),
  });
}

/**
 * The media plan of a picked tile that is stored at `tileAddress`, under
 * `root`: its references (`listMediaReferences`) are read as if the tile
 * were already stored, so they resolve as they will. Each one that names a
 * picked media file is stored with the tile, unless it is larger than
 * 25 MB; each one that is neither picked nor stored is warned about.
 */
export async function planTileMedia(
  tile: Tile,
  tileAddress: string,
  root: string,
  pickedMedia: readonly PickedFile[],
  storedFiles: Pick<BrowserFileReader, "readBlob">,
): Promise<TileMediaPlan> {
  const plan = buildEmptyPlan();
  const storedTile: Tile = { ...tile, source: tileAddress };
  for (const reference of listMediaReferences(storedTile)) {
    plan.references.push(reference.address);
    const pickedFile = findPickedMedia(pickedMedia, root, reference.address);
    if (pickedFile !== null) {
      await planPickedReference(plan, reference, pickedFile, tileAddress);
    } else if ((await storedFiles.readBlob(reference.address)) === null) {
      plan.warnings.push(describeMissingMedia(reference.written));
    }
  }
  return plan;
}
