import { readModAssetType } from "../../files/index.ts";
import type { BrowserFileReader } from "../../files/index.ts";
import { findStoredEntry } from "../../user_catalog/index.ts";
import type { UserCatalogEntry } from "../../user_catalog/index.ts";
import type { FrameMedia } from "../sandbox/index.ts";

/** The type of a stored mod's file that is a mod asset, by its address's path, or `null`. */
function readAssetType(address: string): string | null {
  return readModAssetType(decodeURIComponent(new URL(address).pathname));
}

/**
 * A stored asset's bytes: a media file's or a font's own, or a stylesheet's
 * text in UTF-8, since the store keeps stylesheets as text. `null` when
 * the store does not hold it.
 */
async function readAssetBytes(
  address: string,
  browserFiles: BrowserFileReader,
): Promise<ArrayBuffer | null> {
  const media = await browserFiles.readBlob(address);
  if (media !== null) {
    return media.bytes;
  }
  try {
    const text = await browserFiles.readText(address);
    if (text === null) {
      return null;
    }
    const encoded = new TextEncoder().encode(text);
    return encoded.buffer.slice(0, encoded.byteLength);
  } catch {
    // Neither a text nor a media file of this browser.
    return null;
  }
}

/**
 * The assets of the mod at `modSource` to deliver to its frame (see
 * "Assets of a stored mod" in `mod-sandbox`): for a mod stored in this
 * browser, each file it brought that is a mod asset (`readModAssetType`),
 * read from `browserFiles`, in the order it brought them. A file the store
 * no longer holds is left out. Any other mod has none: its frame loads its
 * assets from its site.
 */
export async function deliverModAssets(
  modSource: string,
  entries: readonly UserCatalogEntry[],
  browserFiles: BrowserFileReader | undefined,
): Promise<FrameMedia[]> {
  const assets: FrameMedia[] = [];
  const entry = findStoredEntry(entries, modSource);
  if (entry === null || entry.kind !== "mod" || browserFiles === undefined) {
    return assets;
  }
  for (const address of entry.files ?? []) {
    const type = readAssetType(address);
    const bytes =
      type === null ? null : await readAssetBytes(address, browserFiles);
    if (type !== null && bytes !== null) {
      assets.push({ source: address, type, bytes });
    }
  }
  return assets;
}
