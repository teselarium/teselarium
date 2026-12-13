/** The largest media file the app stores, in bytes: 25 MB. */
export const MAX_STORED_MEDIA_BYTES = 25 * 1024 * 1024;

/**
 * The media type of each file extension the app stores as media: images,
 * videos and audio files. Extensions are compared in lower case.
 */
const MEDIA_TYPES_BY_EXTENSION: ReadonlyMap<string, string> = new Map([
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".png", "image/png"],
  [".gif", "image/gif"],
  [".webp", "image/webp"],
  [".avif", "image/avif"],
  [".svg", "image/svg+xml"],
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".mp3", "audio/mpeg"],
  [".ogg", "audio/ogg"],
  [".oga", "audio/ogg"],
  [".wav", "audio/wav"],
  [".m4a", "audio/mp4"],
  [".flac", "audio/flac"],
]);

function readExtension(path: string): string {
  const lastDot = path.lastIndexOf(".");
  if (lastDot === -1 || path.lastIndexOf("/") > lastDot) {
    return "";
  }
  const extension = path.slice(lastDot).toLowerCase();
  return extension;
}

/**
 * The media type of a file the app stores as media, from the extension of
 * its path in any letter case, or `null` when it is not a media file.
 */
export function readMediaType(path: string): string | null {
  const mediaType = MEDIA_TYPES_BY_EXTENSION.get(readExtension(path)) ?? null;
  return mediaType;
}
