import { expect, vi } from "vitest";

/** A message posted to a fake frame, with what `Window.postMessage` received. */
export interface PostedFrameMessage {
  message: unknown;
  targetOrigin: string;
  transfer: Transferable[];
}

/** Stands for a mod frame's window: it keeps every message posted to it. */
export interface FakeFrame {
  target: Pick<Window, "postMessage">;
  posted: PostedFrameMessage[];
}

function recordFramePost(
  posted: PostedFrameMessage[],
  message: unknown,
  targetOrigin: string,
  transfer: Transferable[] = [],
): void {
  posted.push({ message, targetOrigin, transfer });
}

export function createFakeFrame(): FakeFrame {
  const posted: PostedFrameMessage[] = [];
  const target = {
    postMessage: recordFramePost.bind(undefined, posted),
  } as Pick<Window, "postMessage">;
  const fakeFrame: FakeFrame = { target, posted };
  return fakeFrame;
}

/**
 * The port the engine transferred to the frame with its first message, first
 * in its transfer list, before any media bytes: the mod's side of the channel.
 */
export function readModPort(fakeFrame: FakeFrame): MessagePort {
  const port = fakeFrame.posted[0]?.transfer[0];
  if (!(port instanceof MessagePort)) {
    throw new Error("Expected the frame to have received a port first");
  }
  return port;
}

function resolveWithData(
  resolve: (data: unknown) => void,
  event: MessageEvent,
): void {
  resolve(event.data);
}

function listenForMessage(
  port: MessagePort,
  resolve: (data: unknown) => void,
): void {
  port.addEventListener("message", resolveWithData.bind(undefined, resolve), {
    once: true,
  });
  port.start();
}

/** Waits for the next message on a port. */
export function receiveMessage(port: MessagePort): Promise<unknown> {
  return new Promise(listenForMessage.bind(undefined, port));
}

/** The id of the request `readReceivedBefore` sends, which no test uses. */
const LATER_REQUEST_ID = 9999;

/** How many answers to later requests each list of `collectMessages` left out. */
const laterAnswerCounts = new WeakMap<readonly unknown[], { count: number }>();

function isLaterAnswer(message: unknown): boolean {
  return (message as { id?: unknown } | null)?.id === LATER_REQUEST_ID;
}

function collectData(
  received: unknown[],
  laterAnswers: { count: number },
  event: MessageEvent,
): void {
  if (isLaterAnswer(event.data)) {
    laterAnswers.count += 1;
    return;
  }
  received.push(event.data);
}

/**
 * Keeps every message that arrives on a port in the returned list, but the
 * answers to the requests of `readReceivedBefore`, which it only counts.
 */
export function collectMessages(port: MessagePort): unknown[] {
  const received: unknown[] = [];
  const laterAnswers = { count: 0 };
  laterAnswerCounts.set(received, laterAnswers);
  port.addEventListener(
    "message",
    collectData.bind(undefined, received, laterAnswers),
  );
  port.start();
  return received;
}

function expectLaterAnswers(
  laterAnswers: { count: number },
  count: number,
): void {
  expect(laterAnswers.count, "the answers to the later requests").toBe(count);
}

/**
 * Sends a later request on the mod's port and waits for its answer: a session
 * handles messages in order and the channel delivers them in order, so all a
 * session did and sent for the earlier ones is done and arrived by then.
 * `received` is the list of `collectMessages` for that port. Gives a copy of
 * it, which leaves the answer out.
 */
export async function readReceivedBefore(
  modPort: MessagePort,
  received: readonly unknown[],
): Promise<unknown[]> {
  const laterAnswers = laterAnswerCounts.get(received);
  if (laterAnswers === undefined) {
    throw new Error(
      "readReceivedBefore: the list was not made by collectMessages, so it cannot see the answer",
    );
  }
  const count = laterAnswers.count + 1;
  modPort.postMessage({
    jsonrpc: "2.0",
    id: LATER_REQUEST_ID,
    method: "storage.get",
    params: { key: "later" },
  });
  await vi.waitFor(expectLaterAnswers.bind(undefined, laterAnswers, count));
  const earlier = [...received];
  return earlier;
}

/** Whether a port's channel closed. Mutable: `listenForClose` sets it. */
export interface PortClosing {
  closed: boolean;
}

function markClosed(closing: PortClosing): void {
  closing.closed = true;
}

/** Records when the channel of `port` closes, from either side. */
export function listenForClose(port: MessagePort): PortClosing {
  const closing: PortClosing = { closed: false };
  port.addEventListener("close", markClosed.bind(undefined, closing));
  return closing;
}

function expectClosed(closing: PortClosing): void {
  expect(closing.closed, "the channel closed").toBe(true);
}

/** Waits until the channel closed: no message crosses it afterward. */
export async function waitForClose(closing: PortClosing): Promise<void> {
  await vi.waitFor(expectClosed.bind(undefined, closing));
}

/** The real `setTimeout`, kept so waiting for messages works under Vitest's fake timers. */
const realSetTimeout = globalThis.setTimeout;

function resolveAfterTimeout(resolve: () => void): void {
  realSetTimeout(resolve, 20);
}

/** Lets messages in flight on Node's `MessageChannel` arrive, also under fake timers. */
export function waitForMessages(): Promise<void> {
  return new Promise(resolveAfterTimeout);
}
