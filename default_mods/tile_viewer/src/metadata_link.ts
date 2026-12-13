import type { ModTileMedia } from "../../mod_api.d.ts";
import { isImageAddress } from "./metadata_addresses.ts";
import { isStoredImage, readStoredFileName } from "./stored_media.ts";

/** Hides a thumbnail that failed to load, so no broken image shows; the link stays. */
function hideThumbnail(event: Event): void {
  const thumbnail = event.currentTarget as HTMLImageElement;
  thumbnail.hidden = true;
}

/** A small image of an address, loaded lazily, decorative since the text next to it names it. */
export function buildThumbnail(address: string): HTMLImageElement {
  const thumbnail = document.createElement("img");
  thumbnail.loading = "lazy";
  thumbnail.decoding = "async";
  thumbnail.alt = "";
  thumbnail.addEventListener("error", hideThumbnail);
  thumbnail.src = address;
  return thumbnail;
}

/**
 * A web address of the metadata as a link with `data-tes-link`, so the frame
 * loader asks the user before opening it, as for a link of a body. An image
 * address also shows its thumbnail, before the address.
 */
export function buildMetadataLink(address: string): HTMLElement {
  const link = document.createElement("a");
  link.href = address;
  link.dataset.tesLink = "";
  if (isImageAddress(address)) {
    link.append(buildThumbnail(address));
  }
  link.append(address);
  return link;
}

/**
 * A stored media file of the tile, named by its file name in place of its
 * `blob:` URL, with a thumbnail when it is an image. It is not a link: the
 * file lives in this browser, and the frame's URL opens nowhere else.
 */
export function buildStoredMediaValue(entry: ModTileMedia): HTMLElement {
  const value = document.createElement("span");
  if (isStoredImage(entry)) {
    value.append(buildThumbnail(entry.url));
  }
  value.append(readStoredFileName(entry));
  return value;
}
