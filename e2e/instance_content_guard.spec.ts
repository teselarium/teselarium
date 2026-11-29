import type { Route } from "@playwright/test";
import { pageBody } from "./app_layout.ts";
import { expect, test } from "./instance_content_guard.ts";
import { servePage } from "./page_routes.ts";

/** A sample file the app ships, which only the `@instance-content` tests may read. */
const SAMPLE_PATH = "/samples/mosaics/nobel_books_list.yaml";

/** What a test serves at `SAMPLE_PATH` in place of the sample. */
const SERVED_TEXT = "mosaic:\n  title: Served by the test\n";

/** Runs in the app's page: the status and text that `path` answers. */
async function fetchFile(path: string): Promise<[number, string]> {
  const response = await fetch(path);
  const answer: [number, string] = [response.status, await response.text()];
  return answer;
}

async function answerServedText(route: Route): Promise<void> {
  await route.fulfill({ status: 200, body: SERVED_TEXT });
}

/** The heading of the test-owned Home page of `e2e/test_pages/`. */
const TEST_HOME_HEADING = "Home";

test.describe("Instance content guard", function describeGuard(): void {
  test("A loaded sample fails the test", async function failsOnSample({
    page,
  }): Promise<void> {
    // It asserts nothing, so it fails only when the guard fails it.
    test.fail();
    await page.goto("/");

    await page.evaluate(fetchFile, SAMPLE_PATH);
  });

  test("A sample address the test serves itself", async function servesOwnFile({
    page,
  }): Promise<void> {
    await page.route(`**${SAMPLE_PATH}`, answerServedText);
    await page.goto("/");

    const answer = await page.evaluate(fetchFile, SAMPLE_PATH);

    expect(answer).toEqual([200, SERVED_TEXT]);
  });

  test("The test-owned Home page", async function showsTestHome({
    page,
  }): Promise<void> {
    await page.goto("/");

    await expect(pageBody(page).getByRole("heading", { level: 1 })).toHaveText(
      TEST_HOME_HEADING,
    );
  });

  test("A page the test serves itself", async function showsServedPage({
    page,
  }): Promise<void> {
    await servePage(page, "home/index", "# Served page\n");

    await page.goto("/");

    await expect(pageBody(page).getByRole("heading", { level: 1 })).toHaveText(
      "Served page",
    );
  });

  test(
    "The shipped files in an instance-content test",
    { tag: "@instance-content" },
    async function readsShippedFiles({ page }): Promise<void> {
      await page.goto("/");

      const [status] = await page.evaluate(fetchFile, SAMPLE_PATH);

      expect(status).toBe(200);
      await expect(
        pageBody(page).getByRole("heading", { level: 1 }),
      ).not.toHaveText(TEST_HOME_HEADING);
    },
  );
});
