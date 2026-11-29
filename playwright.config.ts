import { defineConfig, devices } from "@playwright/test";
import type { Project } from "@playwright/test";
import {
  EXPLORER_OFF_PREVIEW_URL,
  HOME_MOD_PREVIEW_URL,
  PREVIEW_URL,
  VANILLA_PREVIEW_URL,
} from "./e2e/app_servers.ts";

/** A web server Playwright starts before the tests. */
interface WebServer {
  command: string;
  url: string;
  reuseExistingServer: boolean;
}

/** Builds the app in an e2e mode (vite.config.ts) and previews it on its own port. */
function buildInstantiationServer(
  mode: string,
  port: number,
  url: string,
): WebServer {
  const outDir = `dist-${mode}`;
  const server: WebServer = {
    command: `npx vite build --mode ${mode} --outDir ${outDir} && npx vite preview --outDir ${outDir} --port ${port} --strictPort`,
    url,
    reuseExistingServer: false,
  };
  return server;
}

/** The e2e runs `E2E_RUN` chooses; unset means `default`. */
const E2E_RUNS = ["default", "instance-content", "full"] as const;

type E2eRun = (typeof E2E_RUNS)[number];

/** The desktop engines, with the device each one emulates. */
const ENGINES = [
  { name: "chromium", device: "Desktop Chrome" },
  { name: "firefox", device: "Desktop Firefox" },
  { name: "webkit", device: "Desktop Safari" },
] as const;

/**
 * The tests that run in every engine of the default run: those tagged
 * `@frames`, whose result depends on how the engine treats frames, and those
 * tagged `@storage`, whose result depends on the
 * engine's IndexedDB and on how it picks and drops folders.
 */
const EVERY_ENGINE_TAG = /@frames|@storage/;

/** The tests of the instance content the app ships: its samples, pages and vanilla catalog. */
const INSTANCE_CONTENT_TAG = /@instance-content/;

/** The tests whose result depends on the device: touch, or a pointer that cannot hover. */
const MOBILE_TAG = /@mobile/;

/** The tests a desktop project of the e2e build leaves out. */
const NOT_IN_E2E_DESKTOP = /@instance-content|@mobile/;

/** The filters of one project: the tests it runs, minus the ones it skips. */
interface ProjectFilters {
  grep?: RegExp;
  grepInvert?: RegExp;
}

/** Reads the run from `E2E_RUN`, and throws for a value that names no run. */
function readE2eRun(value: string | undefined): E2eRun {
  const name = value ?? "default";
  for (const run of E2E_RUNS) {
    if (run === name) {
      return run;
    }
  }
  throw new Error(
    `Unknown E2E_RUN "${name}": expected one of ${E2E_RUNS.join(", ")}.`,
  );
}

/**
 * The filters of a desktop engine's project on the e2e build. `runsEveryTest`
 * is true for the engine that runs every test of the default run, false for
 * the engines that run only the `@frames` and `@storage` tests in it. These
 * projects never run the `@instance-content` tests, which need the vanilla
 * build, nor the `@mobile` tests, which need a phone.
 */
function buildProjectFilters(
  run: E2eRun,
  runsEveryTest: boolean,
): ProjectFilters {
  let filters: ProjectFilters = { grepInvert: NOT_IN_E2E_DESKTOP };
  if (run === "default" && !runsEveryTest) {
    filters = { grep: EVERY_ENGINE_TAG, grepInvert: NOT_IN_E2E_DESKTOP };
  }
  return filters;
}

/** The desktop projects on the e2e build, one per engine, in the default and full runs. */
function buildEngineProjects(run: E2eRun): Project[] {
  const projects: Project[] = [];
  if (run === "instance-content") {
    return projects;
  }
  for (const engine of ENGINES) {
    projects.push({
      name: engine.name,
      use: { ...devices[engine.device] },
      ...buildProjectFilters(run, engine.name === "chromium"),
    });
  }
  return projects;
}

/**
 * The `@instance-content` tests on the vanilla build, one project per
 * engine, in the instance-content and full runs.
 */
function buildInstanceContentProjects(run: E2eRun): Project[] {
  const projects: Project[] = [];
  if (run === "default") {
    return projects;
  }
  for (const engine of ENGINES) {
    projects.push({
      name: `instance-content-${engine.name}`,
      use: { ...devices[engine.device], baseURL: VANILLA_PREVIEW_URL },
      grep: INSTANCE_CONTENT_TAG,
      grepInvert: MOBILE_TAG,
    });
  }
  return projects;
}

/** The phone project: the `@mobile` tests on the e2e build, in the default and full runs. */
function buildMobileProjects(run: E2eRun): Project[] {
  const projects: Project[] = [];
  if (run !== "instance-content") {
    projects.push({
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      grep: MOBILE_TAG,
      grepInvert: INSTANCE_CONTENT_TAG,
    });
  }
  return projects;
}

/**
 * The builds a run previews: the e2e builds, whose catalog is the test
 * catalog, in every run, and the vanilla build only in the runs that hold
 * the `@instance-content` tests.
 */
function buildWebServers(run: E2eRun): WebServer[] {
  const servers: WebServer[] = [
    buildInstantiationServer("e2e", 4173, PREVIEW_URL),
    // Instantiations the vanilla app cannot show (src/test/registries/).
    buildInstantiationServer("e2e-home-mod", 4174, HOME_MOD_PREVIEW_URL),
    buildInstantiationServer(
      "e2e-explorer-off",
      4175,
      EXPLORER_OFF_PREVIEW_URL,
    ),
  ];
  if (run !== "default") {
    servers.push({
      command: "npm run build && npm run preview -- --port 4176 --strictPort",
      url: VANILLA_PREVIEW_URL,
      reuseExistingServer: false,
    });
  }
  return servers;
}

const e2eRun = readE2eRun(process.env.E2E_RUN);

/** The bound of an e2e test, in ms, Playwright's default (docs/code_conventions.md, Tests). */
const E2E_TEST_TIMEOUT = 30000;

/** The bound of an auto-retrying assertion, in ms, Playwright's default. */
const E2E_ASSERTION_TIMEOUT = 5000;

export default defineConfig({
  testDir: "e2e",
  // The browsers that run at once: 40% of the CPUs, below Playwright's 50%,
  // since each worker runs a browser with its mod frames and the machine also
  // builds the app.
  workers: "40%",
  // The bound of each test. A test that needs more says why.
  timeout: E2E_TEST_TIMEOUT,
  // The bound of each `expect` that retries and of `expect.poll`, and of
  // `toPass`, which has none of its own.
  expect: {
    timeout: E2E_ASSERTION_TIMEOUT,
    toPass: { timeout: E2E_ASSERTION_TIMEOUT },
  },
  // Each test opens its own page, so the tests of one file can run in
  // different workers, which spreads the long files over the run.
  fullyParallel: true,
  use: { baseURL: PREVIEW_URL },
  // Builds: every e2e build lists the test catalog in place of the vanilla
  // one, so no test can depend on the instance content an owner may replace
  // (design.md of isolate-tests-from-instance-content, D3). Only the
  // `@instance-content` tests, which check that content, run on the vanilla
  // build, in their own projects.
  // Engines: every test needs a real browser, but only the tests tagged
  // `@frames` depend on the engine, because mods rely on frame behavior that
  // differs between engines (design.md of add-mod-ui-capabilities, Browser
  // differences). `E2E_RUN` chooses the run (package.json scripts):
  // - default: every test but `@instance-content` in Chromium, and the
  //   `@frames` and `@storage` tests but `@instance-content` in Firefox and
  //   WebKit. `@storage` tags the tests that depend on the engine's IndexedDB
  //   and on how it picks and drops folders (design.md of add-user-catalog,
  //   decision 9).
  // - instance-content: the `@instance-content` tests in all three, on the
  //   vanilla build
  // - full: every test in all three, before a release (docs/releasing.md)
  // Phone: the tests tagged `@mobile` depend on the device (touch, a pointer
  // that cannot hover), so they run only in the `mobile` project, a Pixel 7
  // in Chromium, in the default and full runs, never in the desktop ones.
  // Tests that depend only on the viewport's size run in the desktop
  // projects with `page.setViewportSize` (design.md of
  // fix-app-shell-on-phones, D9).
  projects: [
    ...buildEngineProjects(e2eRun),
    ...buildInstanceContentProjects(e2eRun),
    ...buildMobileProjects(e2eRun),
  ],
  webServer: buildWebServers(e2eRun),
});
