import { afterEach, describe, expect, it } from "vitest";
import type { ModCheckReport } from "../mod_api.d.ts";
import { buildCheckReport } from "./check_report.ts";
import { clearDocument } from "./test_document.ts";

function buildReport(changes: Partial<ModCheckReport>): ModCheckReport {
  const report: ModCheckReport = {
    source: "./mods/checked/mod_conf.yaml",
    mosaic: null,
    status: "pass",
    mountChecked: true,
    testsChecked: true,
    tests: [],
    findings: [],
    ...changes,
  };
  return report;
}

afterEach(clearDocument);

describe("buildCheckReport", function describeBuildCheckReport(): void {
  it("names the status with a badge and says there are no findings", function showsPass(): void {
    const report = buildCheckReport(buildReport({}));

    expect(report.getAttribute("aria-label")).toBe("Check report");
    expect(report.querySelector("h2")?.textContent).toBe("Check passed pass");
    expect(
      report.querySelector<HTMLElement>("h2 > span")?.dataset.tesVariant,
    ).toBe("success");
    expect(report.querySelector('[aria-label="Tests"]')).toBe(null);
    expect(report.querySelector("p")?.textContent).toBe("No findings.");
  });

  it("lists the tests that ran and the findings", function listsTestsAndFindings(): void {
    const report = buildCheckReport(
      buildReport({
        status: "fail",
        tests: [{ name: "draws", status: "fail", message: "No card" }],
        findings: [
          {
            level: "error",
            step: "mount",
            message: "Threw",
            source: "main.js",
          },
        ],
      }),
    );

    expect(report.querySelector('[aria-label="Tests"] > li')?.textContent).toBe(
      "fail draws: No card",
    );
    expect(
      report.querySelector('[aria-label="Findings"] > li')?.textContent,
    ).toBe("error mount: Threw main.js");
  });
});
