// The types of `sandbox_media.js` for the tests that import it. The script
// itself runs only in mod frames, before the frame loader.

/** The frame's `blob:` URL of each delivered stored address. */
export type MediaUrls = ReadonlyMap<string, string>;

export function replaceMetadataMediaAddresses(
  value: unknown,
  mediaUrls: MediaUrls,
): unknown;

export function replaceTileMediaAddresses(
  tile: unknown,
  mediaUrls: MediaUrls,
): unknown;

export function replaceTilesMediaAddresses(
  tiles: unknown,
  mediaUrls: MediaUrls,
): unknown;

export function replaceBodyMediaAddresses(
  html: unknown,
  mediaUrls: MediaUrls,
): unknown;

/** The frame's `blob:` URL of each delivered asset's stored address. */
export type AssetUrls = ReadonlyMap<string, string>;

export function resolveModAssetUrl(
  path: unknown,
  modSource: string,
  assetUrls: AssetUrls,
): string;
