import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test as playwrightTest, expect } from "@playwright/test";
import type { BrowserContext, Route, TestInfo } from "@playwright/test";
import {
  EXPLORER_OFF_PREVIEW_URL,
  HOME_MOD_PREVIEW_URL,
  PREVIEW_URL,
  VANILLA_PREVIEW_URL,
} from "./app_servers.ts";

/*
 * The guard of the default runs: no test reads the instance content an
 * instance owner may replace (docs/code_conventions.md, "Tests"). Every spec
 * file imports `test` from here, which the lint enforces. Before each test,
 * its browser context answers the app's origins:
 * - `/samples/`: HTTP 404, and the test fails after it, naming each address;
 * - `/pages/`: the test-owned page of `e2e/test_pages/` for that path, or
 *   HTTP 404, so no test sees the shipped wording.
 * A test that serves an address itself, with `page.route`, takes precedence,
 * since a page's routes come before its context's. The tests tagged
 * `@instance-content`, which check that content, skip the guard.
 */

/** The tag of the tests that check the instance content the app ships. */
export const INSTANCE_CONTENT_TAG = "@instance-content";

/** The origins of the e2e builds (e2e/app_servers.ts). */
const APP_ORIGINS = new Set([
  PREVIEW_URL,
  HOME_MOD_PREVIEW_URL,
  EXPLORER_OFF_PREVIEW_URL,
  VANILLA_PREVIEW_URL,
]);

/** The samples the app ships, below its origin. */
const SAMPLES_PATH = "/samples/";

/** The pages the app ships, below its origin. */
const PAGES_PATH = "/pages/";

/** `e2e/test_pages/`: the neutral pages the guard serves at `/pages/`. */
const TEST_PAGES_URL = new URL("./test_pages/", import.meta.url);

/** Whether `url` is below `path` on one of the app's origins. */
function isAppPath(path: string, url: URL): boolean {
  const isApp = APP_ORIGINS.has(url.origin) && url.pathname.startsWith(path);
  return isApp;
}

/** Records a request for a sample and answers it with HTTP 404, so the page does not hang. */
async function answerSample(
  sampleRequests: string[],
  route: Route,
): Promise<void> {
  sampleRequests.push(route.request().url());
  await route.fulfill({ status: 404, body: "Not Found" });
}

/** Answers a request for a page with the test-owned page for its path, or HTTP 404. */
async function answerTestPage(route: Route): Promise<void> {
  const pagePath = new URL(route.request().url()).pathname.slice(
    PAGES_PATH.length,
  );
  const fileUrl = new URL(decodeURIComponent(pagePath), TEST_PAGES_URL);
  try {
    const markdown = await readFile(fileURLToPath(fileUrl), "utf8");
    await route.fulfill({
      status: 200,
      contentType: "text/markdown",
      body: markdown,
    });
  } catch {
    await route.fulfill({ status: 404, body: "Not Found" });
  }
}

/** The error of a test that loaded samples, naming each address and the rule. */
function buildSampleError(sampleRequests: string[]): Error {
  const error = new Error(
    `The test loaded instance content: ${sampleRequests.join(", ")}. ` +
      "Tests of the default runs serve their own files and never read the " +
      'shipped samples (docs/code_conventions.md, "Tests"). Serve a ' +
      `test-owned fixture, or tag a test of the samples ${INSTANCE_CONTENT_TAG}.`,
  );
  return error;
}

/** The fixtures the guard adds to Playwright's. */
interface GuardFixtures {
  instanceContentGuard: void;
}

/** Guards one test: routes the app's samples and pages, then fails the test that loaded a sample. */
async function guardInstanceContent(
  { context }: { context: BrowserContext },
  runTest: (value: void) => Promise<void>,
  testInfo: TestInfo,
): Promise<void> {
  if (testInfo.tags.includes(INSTANCE_CONTENT_TAG)) {
    await runTest();
    return;
  }
  const sampleRequests: string[] = [];
  await context.route(
    isAppPath.bind(undefined, SAMPLES_PATH),
    answerSample.bind(undefined, sampleRequests),
  );
  await context.route(isAppPath.bind(undefined, PAGES_PATH), answerTestPage);
  await runTest();
  if (sampleRequests.length > 0) {
    throw buildSampleError(sampleRequests);
  }
}

/** Playwright's `test`, with the guard of instance content before each test. */
export const test = playwrightTest.extend<GuardFixtures>({
  instanceContentGuard: [guardInstanceContent, { auto: true }],
});

export { expect };
