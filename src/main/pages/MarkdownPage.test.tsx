import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { THEME_FRAME_STYLES } from "../../lib/core/theme/index.ts";
import { FIXTURES_BASE_URL } from "../../test/app_files.ts";
import { fetchTestFile, testTexts } from "../../test/test_files.ts";
import { MarkdownPage } from "./MarkdownPage.tsx";
import type { PageFile } from "./page_links.ts";

const GUIDES_INDEX: PageFile = {
  section: "guides",
  url: "https://example.org/pages/guides/index.md",
};

const ABOUT_INDEX: PageFile = {
  section: "about",
  url: "https://example.org/pages/about/index.md",
};

afterEach(function clearTestTexts(): void {
  testTexts.clear();
});

function readShadowRoot(container: HTMLElement): ShadowRoot {
  const host = container.querySelector<HTMLElement>("[data-page-host]");
  if (host?.shadowRoot === null || host?.shadowRoot === undefined) {
    throw new Error("Expected the page host to have a shadow root");
  }
  return host.shadowRoot;
}

function expectPageShown(container: HTMLElement): void {
  const shown =
    readShadowRoot(container).querySelector(".page-body") ??
    screen.queryByRole("alert");
  expect(shown, "the page or its error").not.toBeNull();
}

/** Waits until the page shows its file, or the error that it could not be loaded. */
async function waitForLoad(container: HTMLElement): Promise<void> {
  await waitFor(expectPageShown.bind(undefined, container));
}

/** Pending answers of a held fetch, by URL. */
type HeldAnswers = Map<string, (response: Response) => void>;

function holdRequest(
  answers: HeldAnswers,
  url: string,
  resolve: (response: Response) => void,
): void {
  answers.set(url, resolve);
}

/** A fetch that answers each URL only when the test calls `answerHeld`. */
function heldFetch(
  answers: HeldAnswers,
  input: RequestInfo | URL,
): Promise<Response> {
  return new Promise(holdRequest.bind(undefined, answers, String(input)));
}

/** Answers the held request for `url` with `text`, and gives the response. */
function answerHeld(answers: HeldAnswers, url: string, text: string): Response {
  const response = new Response(text, { status: 200 });
  answers.get(url)?.(response);
  return response;
}

function expectBodyRead(response: Response): void {
  expect(response.bodyUsed, "the page read the late answer").toBe(true);
}

describe("MarkdownPage", function describeMarkdownPage(): void {
  it("renders the page in a shadow root with the mods' styles", async function rendersInShadowRoot(): Promise<void> {
    testTexts.set(GUIDES_INDEX.url, "# Guides\n\nHow to use the app.");
    const { container } = render(
      <MarkdownPage
        file={GUIDES_INDEX}
        fetchOptions={{ fetch: fetchTestFile }}
      />,
    );

    await waitForLoad(container);

    const shadowRoot = readShadowRoot(container);
    expect(shadowRoot.querySelector("h1")?.textContent).toBe("Guides");
    expect(shadowRoot.querySelector("style")?.textContent).toContain(
      THEME_FRAME_STYLES,
    );
    expect(shadowRoot.querySelector(".page-body > h1")).not.toBeNull();
    expect(container.querySelector("h1")).toBeNull();
  });

  it("Front matter", async function dropsFrontMatter(): Promise<void> {
    testTexts.set(GUIDES_INDEX.url, '---\ntitle: "Draft"\n---\n\n# Guides\n');
    const { container } = render(
      <MarkdownPage
        file={GUIDES_INDEX}
        fetchOptions={{ fetch: fetchTestFile }}
      />,
    );

    await waitForLoad(container);

    const body = readShadowRoot(container).querySelector(".page-body");
    expect(body?.textContent).toContain("Guides");
    expect(body?.textContent).not.toContain("title");
    expect(body?.textContent).not.toContain("Draft");
  });

  it("Missing page", async function showsLoadError(): Promise<void> {
    // Among the fixtures, which answer 404 for a missing file: the shipped pages are instance content.
    const missing: PageFile = {
      section: "guides",
      url: `${FIXTURES_BASE_URL}pages/guides/missing.md`,
    };
    const { container } = render(
      <MarkdownPage file={missing} fetchOptions={{ fetch: fetchTestFile }} />,
    );

    await waitForLoad(container);

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(missing.url);
    expect(alert).toHaveTextContent("404");
  });

  it("ignores a page that loads after the user moved on", async function ignoresStaleFetch(): Promise<void> {
    const answers: HeldAnswers = new Map();
    const fetchOptions = {
      fetch: heldFetch.bind(undefined, answers) as typeof globalThis.fetch,
    };
    const { container, rerender } = render(
      <MarkdownPage file={GUIDES_INDEX} fetchOptions={fetchOptions} />,
    );
    rerender(<MarkdownPage file={ABOUT_INDEX} fetchOptions={fetchOptions} />);

    answerHeld(answers, ABOUT_INDEX.url, "# About");
    await waitForLoad(container);
    const lateAnswer = answerHeld(answers, GUIDES_INDEX.url, "# Guides");
    // The page settles in the turn it reads the answer's body, and the wait
    // checks on later turns, so the late page would be shown by then.
    await vi.waitFor(expectBodyRead.bind(undefined, lateAnswer));

    expect(readShadowRoot(container).querySelector("h1")?.textContent).toBe(
      "About",
    );
  });
});
