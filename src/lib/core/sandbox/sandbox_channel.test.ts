import { describe, expect, it, vi } from "vitest";
import {
  createFakeFrame,
  readModPort,
  receiveMessage,
} from "../../../test/fake_frames.ts";
import { openSandboxChannel, postWithFrameMedia } from "./index.ts";
import type {
  FrameMedia,
  FrameMediaPort,
  SandboxConnectParams,
} from "./index.ts";

const CONNECT_PARAMS: SandboxConnectParams = {
  code: "export default function mount() {}",
  context: { mod: { name: "probe" }, tiles: [] },
};

describe("openSandboxChannel", function describeOpenSandboxChannel(): void {
  it("posts one sandbox.connect notification with the code and context", function postsConnect(): void {
    const fakeFrame = createFakeFrame();

    const enginePort = openSandboxChannel(fakeFrame.target, CONNECT_PARAMS);

    expect(fakeFrame.posted).toHaveLength(1);
    expect(fakeFrame.posted[0].message).toEqual({
      jsonrpc: "2.0",
      method: "sandbox.connect",
      params: CONNECT_PARAMS,
    });
    enginePort.close();
  });

  it('posts to the target origin "*" with exactly one port', function transfersOnePort(): void {
    const fakeFrame = createFakeFrame();

    const enginePort = openSandboxChannel(fakeFrame.target, CONNECT_PARAMS);

    expect(fakeFrame.posted[0].targetOrigin).toBe("*");
    expect(fakeFrame.posted[0].transfer).toHaveLength(1);
    enginePort.close();
  });

  it("returns the port that talks to the transferred one", async function connectsPorts(): Promise<void> {
    const fakeFrame = createFakeFrame();
    const enginePort = openSandboxChannel(fakeFrame.target, CONNECT_PARAMS);
    const modPort = readModPort(fakeFrame);

    const receiving = receiveMessage(enginePort);
    modPort.postMessage({ hello: "engine" });

    expect(await receiving).toEqual({ hello: "engine" });
    enginePort.close();
    modPort.close();
  });
});

function buildCover(): FrameMedia {
  const cover: FrameMedia = {
    source: "teselarium-browser:///r1/tiles/cover.jpg",
    type: "image/jpeg",
    bytes: new Uint8Array([255, 216, 255]).buffer,
  };
  return cover;
}

interface MediaMessage {
  media: FrameMedia[];
}

interface ConnectMessage {
  params: SandboxConnectParams;
}

describe("Stored media sent to the frame", function describeFrameMedia(): void {
  it("transfers copies of the bytes with sandbox.connect", function transfersConnectMedia(): void {
    const fakeFrame = createFakeFrame();
    const cover = buildCover();

    const enginePort = openSandboxChannel(fakeFrame.target, {
      ...CONNECT_PARAMS,
      media: [cover],
    });

    const posted = fakeFrame.posted[0];
    const sent = (posted.message as ConnectMessage).params.media ?? [];
    expect(posted.transfer).toHaveLength(2);
    expect(posted.transfer[0]).toBeInstanceOf(MessagePort);
    expect(posted.transfer[1]).toBe(sent[0].bytes);
    expect(sent[0]).toMatchObject({
      source: cover.source,
      type: "image/jpeg",
    });
    expect(sent[0].bytes).not.toBe(cover.bytes);
    expect(cover.bytes.byteLength).toBe(3);
    enginePort.close();
  });

  it("transfers copies of a stored mod's assets with sandbox.connect", function transfersConnectAssets(): void {
    const fakeFrame = createFakeFrame();
    const cover = buildCover();
    const icon: FrameMedia = {
      source: "teselarium-browser:///r1/my_mod/icon.svg",
      type: "image/svg+xml",
      bytes: new TextEncoder().encode("<svg></svg>").buffer,
    };

    const enginePort = openSandboxChannel(fakeFrame.target, {
      ...CONNECT_PARAMS,
      media: [cover],
      assets: [icon],
    });

    const posted = fakeFrame.posted[0];
    const params = (posted.message as ConnectMessage).params;
    const sentAssets = params.assets ?? [];
    expect(posted.transfer).toHaveLength(3);
    expect(posted.transfer[1]).toBe(params.media?.[0].bytes);
    expect(posted.transfer[2]).toBe(sentAssets[0].bytes);
    expect(sentAssets[0]).toMatchObject({
      source: icon.source,
      type: "image/svg+xml",
    });
    expect(sentAssets[0].bytes).not.toBe(icon.bytes);
    expect(icon.bytes.byteLength).toBe(11);
    enginePort.close();
  });

  it("transfers the bytes with a notification, and keeps the originals whole", async function transfersNotificationMedia(): Promise<void> {
    const channel = new MessageChannel();
    const cover = buildCover();
    const receiving = receiveMessage(channel.port2);

    postWithFrameMedia(
      channel.port1,
      { jsonrpc: "2.0", method: "tiles.changed", params: { tiles: [] } },
      [cover],
    );

    const received = (await receiving) as MediaMessage;
    expect([...new Uint8Array(received.media[0].bytes)]).toEqual([
      255, 216, 255,
    ]);
    expect(cover.bytes.byteLength).toBe(3);
    channel.port1.close();
    channel.port2.close();
  });

  it("lists the sent bytes as the transfer of the notification", function listsTransfer(): void {
    const port = { postMessage: vi.fn<FrameMediaPort["postMessage"]>() };

    postWithFrameMedia(port, { method: "tiles.changed" }, [buildCover()]);

    const [message, transfer] = port.postMessage.mock.calls[0] as [
      MediaMessage,
      ArrayBuffer[],
    ];
    expect(transfer).toEqual([message.media[0].bytes]);
    expect(transfer[0]).toBe(message.media[0].bytes);
  });

  it("posts a notification as it is without media", async function postsPlainNotification(): Promise<void> {
    const channel = new MessageChannel();
    const receiving = receiveMessage(channel.port2);
    const notification = {
      jsonrpc: "2.0",
      method: "tiles.changed",
      params: {},
    };

    postWithFrameMedia(channel.port1, notification, []);

    expect(await receiving).toEqual(notification);
    channel.port1.close();
    channel.port2.close();
  });
});
