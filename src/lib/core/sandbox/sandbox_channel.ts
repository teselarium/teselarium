import { prepareFrameMedia } from "./frame_media.ts";
import { SANDBOX_CONNECT_METHOD } from "./sandbox_messages.ts";
import type { SandboxConnectParams } from "./sandbox_messages.ts";

/** The params as sent, with copies of their media, and the buffers to transfer. */
interface PreparedConnectParams {
  params: SandboxConnectParams;
  transfer: ArrayBuffer[];
}

/** Copies of the params' media and assets, each list kept only when the params have it. */
function prepareConnectParams(
  params: SandboxConnectParams,
): PreparedConnectParams {
  const prepared: PreparedConnectParams = {
    params: { ...params },
    transfer: [],
  };
  if (params.media !== undefined) {
    const media = prepareFrameMedia(params.media);
    prepared.params.media = media.media;
    prepared.transfer.push(...media.transfer);
  }
  if (params.assets !== undefined) {
    const assets = prepareFrameMedia(params.assets);
    prepared.params.assets = assets.media;
    prepared.transfer.push(...assets.transfer);
  }
  return prepared;
}

/**
 * Opens the private channel to a mod's frame: posts the `sandbox.connect`
 * notification with the mod's code and context, its tiles' stored media and
 * a stored mod's assets, whose copied bytes are transferred, and one end of a new `MessageChannel`,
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
