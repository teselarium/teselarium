import { afterEach, describe, expect, it, vi } from "vitest";
import { APP_BASE_URL, fetchAppFile } from "./app_files.ts";

/** A sample file the app ships under `public/samples/`. */
const SHIPPED_MOSAIC_URL = `${APP_BASE_URL}samples/mosaics/nobel_books_list.yaml`;

/** The shipped Home page under `public/pages/`. */
const PAGE_URL = `${APP_BASE_URL}pages/home/index.md`;

/** An app file that is not instance content: the app's icon. */
const ICON_URL = `${APP_BASE_URL}favicon.svg`;

describe("fetchAppFile and instance content", function describeInstanceContent(): void {
  afterEach(function restoreEnv(): void {
    vi.unstubAllEnvs();
  });

  it("refuses a sample in the default runs", async function refusesSample(): Promise<void> {
    vi.stubEnv("UNIT_RUN", "");

    await expect(fetchAppFile(SHIPPED_MOSAIC_URL)).rejects.toThrow(
      SHIPPED_MOSAIC_URL,
    );
    await expect(fetchAppFile(SHIPPED_MOSAIC_URL)).rejects.toThrow(
      'docs/code_conventions.md, "Tests"',
    );
  });

  it("refuses a page in the default runs", async function refusesPage(): Promise<void> {
    vi.stubEnv("UNIT_RUN", "");

    await expect(fetchAppFile(PAGE_URL)).rejects.toThrow(PAGE_URL);
  });

  it("serves the other files of public/", async function servesIcon(): Promise<void> {
    vi.stubEnv("UNIT_RUN", "");

    const response = await fetchAppFile(ICON_URL);

    expect(response.status).toBe(200);
  });

  it("serves samples and pages in the instance-content run", async function servesInstanceContent(): Promise<void> {
    vi.stubEnv("UNIT_RUN", "instance-content");

    const sampleResponse = await fetchAppFile(SHIPPED_MOSAIC_URL);
    const pageResponse = await fetchAppFile(PAGE_URL);

    expect(sampleResponse.status).toBe(200);
    expect(pageResponse.status).toBe(200);
  });
});
