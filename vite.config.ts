import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import type { Alias, Plugin, Rollup } from "vite";
import { defineConfig } from "vitest/config";
import type { ViteUserConfig } from "vitest/config";
import { defaultModsPlugin } from "./build/default_mods_plugin.ts";

/** Resolves a path of the repository. */
function resolveRepoPath(path: string): string {
  return fileURLToPath(new URL(path, import.meta.url));
}

/** The `version` of a `package.json`, which the build gives to the code that names it. */
function readPackageVersion(packagePath: string, packageName: string): string {
  const packageJson = JSON.parse(readFileSync(packagePath, "utf8")) as {
    version?: unknown;
  };
  const version = packageJson.version;
  if (typeof version !== "string") {
    throw new Error(
      `Cannot read the version of ${packageName}: "version" in ${packagePath} is not a string.`,
    );
  }
  return version;
}

/** The app's version, from `package.json`, which the build gives to `src/main/app_version.ts`. */
function readAppVersion(): string {
  const version = readPackageVersion(
    resolveRepoPath("./package.json"),
    "the app",
  );
  return version;
}

/** The shipped mermaid's version, which the build gives to `src/lib/core/engine/libs_methods.ts`. */
function readMermaidVersion(): string {
  const version = readPackageVersion(
    resolveRepoPath("./node_modules/mermaid/package.json"),
    "mermaid",
  );
  return version;
}

/**
 * The unit tests of the instance content the app ships (its samples and its
 * vanilla catalog). Only the `instance-content` project runs them, apart from
 * the default projects (docs/code_conventions.md, Tests).
 */
const INSTANCE_CONTENT_TESTS = "src/**/*.instance_content.test.{ts,tsx}";

/** The bound of a unit test, in ms (docs/code_conventions.md, Tests). */
const UNIT_TEST_TIMEOUT = 5000;

/** The bound of a unit test's wait for a condition, in ms. */
const UNIT_WAIT_TIMEOUT = 1000;

/** Vite's own limit, in kB, for every chunk but the shipped libraries. */
const CHUNK_SIZE_WARNING_LIMIT = 500;

/**
 * The limit, in kB, for the chunks of the libraries mods load
 * (`libs.load`): mermaid's single-file build is about 5,500 kB. Vite has one
 * limit for every chunk, so it gets this one and `warnLargeChunks` keeps
 * `CHUNK_SIZE_WARNING_LIMIT` for the others.
 */
const LIBRARY_CHUNK_SIZE_WARNING_LIMIT = 6000;

/** The modules whose chunks are libraries mods load. */
const LIBRARY_MODULE_PATTERN = /\/mermaid\/dist\/mermaid\.min\.js\?raw$/;

function isLibraryChunk(chunk: Rollup.OutputChunk): boolean {
  for (const moduleId of chunk.moduleIds) {
    if (LIBRARY_MODULE_PATTERN.test(moduleId)) {
      return true;
    }
  }
  return false;
}

function warnLargeChunk(
  this: Rollup.PluginContext,
  _options: Rollup.NormalizedOutputOptions,
  bundle: Rollup.OutputBundle,
): void {
  for (const output of Object.values(bundle)) {
    if (output.type !== "chunk" || isLibraryChunk(output)) {
      continue;
    }
    const sizeInKb = Buffer.byteLength(output.code) / 1000;
    if (sizeInKb > CHUNK_SIZE_WARNING_LIMIT) {
      this.warn(
        `The chunk ${output.fileName} is ${sizeInKb.toFixed(2)} kB after minification, larger than ${CHUNK_SIZE_WARNING_LIMIT} kB. Only the chunks of the libraries mods load may be larger.`,
      );
    }
  }
}

/** Warns about chunks larger than `CHUNK_SIZE_WARNING_LIMIT`, except the libraries mods load. */
function warnLargeChunks(): Plugin {
  const plugin: Plugin = {
    name: "teselarium:warn-large-chunks",
    apply: "build",
    generateBundle: warnLargeChunk,
  };
  return plugin;
}

/**
 * The base of every e2e build: the instance catalog lists the test-owned
 * entries of `/test-mods/` in place of the vanilla catalog, so no test of
 * the default run can depend on what the vanilla catalog lists, and the page
 * view also shows the component gallery of the parity check.
 */
const E2E_BASE_ALIASES: Alias[] = [
  {
    find: /^\.\/main\/instance_catalog\.ts$/,
    replacement: resolveRepoPath(
      "./src/test/registries/test_instance_catalog.ts",
    ),
  },
  {
    find: /^\.\/main\/pages\/PageView\.tsx$/,
    replacement: resolveRepoPath("./src/test/registries/gallery_page_view.tsx"),
  },
];

/**
 * The e2e builds (e2e/app_servers.ts): `src/main.tsx` imports test files in
 * place of the vanilla ones, so the app's code has no test flag. Each mode
 * adds its own to the base aliases.
 */
const E2E_INSTANTIATIONS: Record<string, Alias[]> = {
  // The default build of the e2e tests.
  e2e: E2E_BASE_ALIASES,
  // Home is the mod explorer, and Guides has an image icon.
  "e2e-home-mod": [
    ...E2E_BASE_ALIASES,
    {
      find: /^\.\/main\/sections\/vanilla_sections\.ts$/,
      replacement: resolveRepoPath(
        "./src/test/registries/home_mod_sections.ts",
      ),
    },
  ],
  // The mod explorer is a switched-off default mod.
  "e2e-explorer-off": [
    ...E2E_BASE_ALIASES,
    {
      find: /^\.\/main\/default_mods\.ts$/,
      replacement: resolveRepoPath(
        "./src/test/registries/explorer_off_mods.ts",
      ),
    },
  ],
};

function buildAliases(mode: string): Alias[] {
  // Only vendored code is imported through `@/` (docs/code_conventions.md).
  const aliases: Alias[] = [
    { find: "@", replacement: resolveRepoPath("./src") },
    ...(E2E_INSTANTIATIONS[mode] ?? []),
  ];
  return aliases;
}

// https://vite.dev/config/
export default defineConfig(function buildConfig({ mode }): ViteUserConfig {
  const config: ViteUserConfig = {
    plugins: [tailwindcss(), react(), warnLargeChunks(), defaultModsPlugin()],
    resolve: { alias: buildAliases(mode) },
    define: {
      __APP_VERSION__: JSON.stringify(readAppVersion()),
      __MERMAID_VERSION__: JSON.stringify(readMermaidVersion()),
    },
    build: { chunkSizeWarningLimit: LIBRARY_CHUNK_SIZE_WARNING_LIMIT },
    // The app routes with the hash, so dev and preview answer missing files with 404 like static hosts.
    appType: "mpa",
    server: { host: "127.0.0.1" },
    preview: { host: "127.0.0.1" },
    test: {
      // The bound of each test, Vitest's default. A test that needs more says why.
      testTimeout: UNIT_TEST_TIMEOUT,
      // The bound of each `expect.poll`, Vitest's default. `vi.waitFor` has a
      // fixed 1 s bound of its own, which no option sets.
      expect: { poll: { timeout: UNIT_WAIT_TIMEOUT } },
      // The theme imports its base stylesheet as text, which Vitest empties unless CSS is processed.
      css: { include: [/base_stylesheet\.css/] },
      projects: [
        {
          extends: true,
          test: {
            name: "build",
            include: ["build/**/*.test.ts"],
            environment: "node",
          },
        },
        {
          extends: true,
          test: {
            name: "lib",
            include: ["src/lib/**/*.test.ts"],
            exclude: [INSTANCE_CONTENT_TESTS],
            environment: "node",
          },
        },
        {
          extends: true,
          test: {
            name: "app",
            include: ["src/**/*.test.{ts,tsx}"],
            exclude: ["src/lib/**", INSTANCE_CONTENT_TESTS],
            environment: "jsdom",
            setupFiles: ["src/test/setup.ts"],
          },
        },
        {
          extends: true,
          test: {
            // The default mods' shared interface (default_mods/README.md).
            name: "default-mods-ui",
            include: ["default_mods/ui/**/*.test.ts"],
            environment: "jsdom",
          },
        },
        {
          extends: true,
          test: {
            name: "instance-content",
            include: [INSTANCE_CONTENT_TESTS],
            environment: "node",
            // `fetchAppFile` serves the samples and pages only in this run (src/test/app_files.ts).
            env: { UNIT_RUN: "instance-content" },
          },
        },
      ],
    },
  };
  return config;
});
