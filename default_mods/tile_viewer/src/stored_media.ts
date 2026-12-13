// Pure: a tile's `media` list and a metadata value in, the stored file it
// names out. A stored file reaches the viewer as a `blob:` URL, which has no
// file name and no extension, so its name and kind come from its entry.

import type { ModTileMedia } from "../../mod_api.d.ts";

/** The entry of the tile's stored media whose `url` is `value`, or `null`. */
export function findStoredMedia(
  media: readonly ModTileMedia[],
  value: string,
): ModTileMedia | null {
  for (const entry of media) {
    if (entry.url === value) {
      return entry;
    }
  }
  return null;
}

/** The stored file's name: the last segment of its stored address, decoded. */
export function readStoredFileName(entry: ModTileMedia): string {
  const segments = new URL(entry.source).pathname.split("/");
  const fileName = segments[segments.length - 1];
  try {
    return decodeURIComponent(fileName);
  } catch {
    return fileName;
  }
}

/** Whether a stored file is an image, which shows a thumbnail. */
export function isStoredImage(entry: ModTileMedia): boolean {
  return entry.type.startsWith("image/");
}

/** Whether `value` names a stored image of `media`. */
export function isStoredImageValue(
  media: readonly ModTileMedia[],
  value: string,
): boolean {
  const entry = findStoredMedia(media, value);
  return entry !== null && isStoredImage(entry);
}
