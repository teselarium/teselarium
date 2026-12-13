/**
 * A stored media file delivered to a mod's frame: its stored address, its
 * media type and its bytes. The frame loader makes one `blob:` URL of its
 * own for it, and puts that URL in place of the address.
 */
export interface FrameMedia {
  source: string;
  type: string;
  bytes: ArrayBuffer;
}

/** The media one message carries, and the buffers it transfers. */
export interface FrameMediaTransfer {
  media: FrameMedia[];
  transfer: ArrayBuffer[];
}

/**
 * Copies of the media for one message, with their buffers to transfer: a
 * transferred buffer is detached from the sender, so the originals stay
 * whole for the next frame or message that delivers them.
 */
export function prepareFrameMedia(
  media: readonly FrameMedia[],
): FrameMediaTransfer {
  const prepared: FrameMediaTransfer = { media: [], transfer: [] };
  for (const file of media) {
    const bytes = file.bytes.slice(0);
    prepared.media.push({ source: file.source, type: file.type, bytes });
    prepared.transfer.push(bytes);
  }
  return prepared;
}

/** What `postWithFrameMedia` posts on: a mod's port, or a stand-in for one. */
export interface FrameMediaPort {
  postMessage(message: unknown, transfer?: Transferable[]): void;
}

/**
 * Posts an engine notification on a mod's port with the media it delivers,
 * as the message's `media` member, beside its params, transferring their
 * bytes. The frame loader makes their URLs before the mod sees the params.
 * Without media, the notification is posted as it is.
 */
export function postWithFrameMedia(
  port: FrameMediaPort,
  notification: object,
  media: readonly FrameMedia[],
): void {
  if (media.length === 0) {
    port.postMessage(notification);
    return;
  }
  const prepared = prepareFrameMedia(media);
  port.postMessage(
    { ...notification, media: prepared.media },
    prepared.transfer,
  );
}
