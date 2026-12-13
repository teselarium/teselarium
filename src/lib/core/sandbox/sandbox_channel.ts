import { prepareFrameMedia } from "./frame_media.ts";
import { SANDBOX_CONNECT_METHOD } from "./sandbox_messages.ts";
import type { SandboxConnectParams } from "./sandbox_messages.ts";

/** The params as sent, with copies of their media, and the buffers to transfer. */
interface PreparedConnectParams {
  params: SandboxConnectParams;
  transfer: ArrayBuffer[];
}

function prepareConnectParams(
  params: SandboxConnectParams,
): PreparedConnectParams {
  if (params.media === undefined) {
    const unchanged: PreparedConnectParams = { params, transfer: [] };
    return unchanged;
  }
  const prepared = prepareFrameMedia(params.media);
  const withMedia: PreparedConnectParams = {
    params: { ...params, media: prepared.media },
    transfer: prepared.transfer,
  };
  return withMedia;
}

/**
 * Opens the private channel to a mod's frame: posts the `sandbox.connect`
 * notification with the mod's code and context, its tiles' stored media,
 * whose copied bytes are transferred, and one end of a new `MessageChannel`,
 * and returns the engine's end. The target origin is `"*"` because an opaque
 * origin cannot be named; the message goes to the frame object the app
 * itself created.
 */
export function openSandboxChannel(
  frameTarget: Pick<Window, "postMessage">,
  params: SandboxConnectParams,
): MessagePort {
  const channel = new MessageChannel();
  const prepared = prepareConnectParams(params);
  const notification = {
    jsonrpc: "2.0",
    method: SANDBOX_CONNECT_METHOD,
    params: prepared.params,
  };
  frameTarget.postMessage(notification, "*", [
    channel.port2,
    ...prepared.transfer,
  ]);
  return channel.port1;
}
