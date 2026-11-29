import { expect, test } from "./instance_content_guard.ts";
import { collectBrowserErrors } from "./browser_errors.ts";

test("renders the app shell without browser errors", async function rendersAppShell({
  page,
}): Promise<void> {
  const browserErrors = collectBrowserErrors(page);

  await page.goto("/");

  // The Home page's wording is the instance owner's, so only its heading is checked.
  await expect(
    page.getByRole("main").getByRole("heading", { level: 1 }),
  ).toBeVisible();
  expect(browserErrors).toEqual([]);
});
