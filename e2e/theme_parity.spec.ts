import { expect, test } from "./instance_content_guard.ts";
import type { Locator, Page } from "@playwright/test";
import { collectBrowserErrors } from "./browser_errors.ts";
import { openGalleryMod } from "./test_mods.ts";

/*
 * The parity check (the theme spec, "App components and the base stylesheet
 * match"): each base-stylesheet element that mirrors an app component has
 * the component's computed look, in both color schemes. The app's side is
 * the component gallery of the e2e builds (src/test/gallery/), the mods' side
 * the gallery test mod (e2e/test_mods/gallery/). A change to either side
 * updates the other in the same change (docs/code_conventions.md, Docs).
 */

/** The address of the app's component gallery (src/test/gallery/ComponentGallery.tsx). */
const GALLERY_HASH = "/#/settings/component-gallery";

/** A base-stylesheet element and the app component it mirrors. */
interface ParityPair {
  name: string;
  /** The component in the app's gallery. */
  appSelector: string;
  /** The plain element in the gallery mod's frame. */
  modSelector: string;
}

function selectGalleryItem(item: string): string {
  return `[data-gallery-item="${item}"]`;
}

function buildPair(name: string, item: string): ParityPair {
  const pair: ParityPair = {
    name,
    appSelector: selectGalleryItem(item),
    modSelector: selectGalleryItem(item),
  };
  return pair;
}

/** The mirrored pairs, as the theme spec lists them. */
const PARITY_PAIRS: readonly ParityPair[] = [
  buildPair("plain button and outline button", "button-outline"),
  buildPair("submit button and default button", "button-default"),
  buildPair("secondary buttons", "button-secondary"),
  buildPair("destructive buttons", "button-destructive"),
  buildPair("ghost buttons", "button-ghost"),
  buildPair("link buttons", "button-link"),
  buildPair("icon buttons", "button-icon"),
  buildPair("article and card", "card"),
  buildPair("text input and input", "input"),
  buildPair("primary badges", "badge-primary"),
  buildPair("secondary badges", "badge-secondary"),
  buildPair("outline badges", "badge-outline"),
  buildPair("destructive badges", "badge-destructive"),
  buildPair("success badges", "badge-success"),
  buildPair("warning badges", "badge-warning"),
  buildPair("tag badges", "badge-tag"),
  buildPair("role=alert and destructive alert", "alert-destructive"),
  buildPair("role=status and default alert", "alert-default"),
];

/** A difference the theme README names, with its reason, which the check leaves out. */
interface ParityException {
  what: string;
  reason: string;
}

/**
 * The named exceptions. The check reads each element at rest, without focus,
 * so the focus ring is never compared.
 */
const PARITY_EXCEPTIONS: readonly ParityException[] = [
  {
    what: "focus ring",
    reason:
      "the mods' ring is a solid 3px `--tes-ring` outline, because shadcn's translucent ring would need a color literal",
  },
];

/** The computed look the check compares, normalized. */
interface ParityLook {
  background: string;
  color: string;
  borderColor: string;
  borderWidth: string;
  borderRadius: string;
  boxShadow: string;
}

/**
 * Runs on an element: its computed look, as the browser gives it. Borders
 * and radii are read on one side, because Firefox gives no computed value
 * for the shorthands.
 */
function readRawLook(element: Element): ParityLook {
  const style = getComputedStyle(element);
  const look: ParityLook = {
    background: style.backgroundColor,
    color: style.color,
    borderColor: style.borderTopColor,
    borderWidth: style.borderTopWidth,
    borderRadius: style.borderTopLeftRadius,
    boxShadow: style.boxShadow,
  };
  return look;
}

const RGB_PATTERN =
  /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/g;

/** `rgb(r, g, b)` and `rgba(r, g, b, a)` in one form, so an opaque color reads the same in both. */
function normalizeColors(value: string): string {
  return value.replace(RGB_PATTERN, formatRgba);
}

function formatRgba(
  _match: string,
  red: string,
  green: string,
  blue: string,
  alpha: string | undefined,
): string {
  const formatted = `rgba(${red}, ${green}, ${blue}, ${alpha ?? "1"})`;
  return formatted;
}

/** Splits a list of shadows at its top-level commas. */
function splitShadows(value: string): string[] {
  const shadows: string[] = [];
  let depth = 0;
  let current = "";
  for (const character of value) {
    if (character === "(") {
      depth += 1;
    } else if (character === ")") {
      depth -= 1;
    }
    if (character === "," && depth === 0) {
      shadows.push(current.trim());
      current = "";
    } else {
      current += character;
    }
  }
  shadows.push(current.trim());
  return shadows;
}

/**
 * A box shadow without the transparent layers Tailwind composes every shadow
 * with (its ring and inset slots), so `none` and a list of only transparent
 * layers read the same.
 */
function normalizeBoxShadow(value: string): string {
  if (value === "none") {
    return "none";
  }
  const visible: string[] = [];
  for (const shadow of splitShadows(normalizeColors(value))) {
    if (!shadow.includes("rgba(0, 0, 0, 0)")) {
      visible.push(shadow);
    }
  }
  return visible.length === 0 ? "none" : visible.join(", ");
}

/** No border has no color: an element without one may compute any. */
const NO_BORDER_COLOR = "no border";

function normalizeBorderColor(look: ParityLook): string {
  if (parseFloat(look.borderWidth) === 0) {
    return NO_BORDER_COLOR;
  }
  return normalizeColors(look.borderColor);
}

/**
 * A radius of 9999px or more rounds any badge or button into a pill: the base
 * stylesheet writes `9999px`, Tailwind's `rounded-full` `calc(infinity * 1px)`,
 * which each browser computes to its own large number.
 */
const FULLY_ROUNDED = "fully rounded";

function normalizeBorderRadius(radius: string): string {
  if (parseFloat(radius) >= 9999) {
    return FULLY_ROUNDED;
  }
  return radius;
}

function normalizeLook(look: ParityLook): ParityLook {
  const normalized: ParityLook = {
    background: normalizeColors(look.background),
    color: normalizeColors(look.color),
    borderColor: normalizeBorderColor(look),
    borderWidth: look.borderWidth,
    borderRadius: normalizeBorderRadius(look.borderRadius),
    boxShadow: normalizeBoxShadow(look.boxShadow),
  };
  return normalized;
}

async function readLook(locator: Locator): Promise<ParityLook> {
  return normalizeLook(await locator.evaluate(readRawLook));
}

/** Each pair's app look, read in the gallery. */
async function readAppLooks(page: Page): Promise<ParityLook[]> {
  await page.goto(GALLERY_HASH);
  const looks: ParityLook[] = [];
  for (const pair of PARITY_PAIRS) {
    looks.push(await readLook(page.locator(pair.appSelector)));
  }
  return looks;
}

/** Each pair's mod look, read in the gallery mod's frame. */
async function readModLooks(page: Page): Promise<ParityLook[]> {
  const frame = await openGalleryMod(page);
  const looks: ParityLook[] = [];
  for (const pair of PARITY_PAIRS) {
    looks.push(await readLook(frame.locator(pair.modSelector)));
  }
  return looks;
}

function describeParity(colorScheme: "light" | "dark"): void {
  test("Mirrored pairs have the same look", async function comparesPairs({
    page,
  }): Promise<void> {
    for (const exception of PARITY_EXCEPTIONS) {
      test.info().annotations.push({
        type: "parity exception",
        description: `${exception.what}: ${exception.reason}`,
      });
    }
    await page.emulateMedia({ colorScheme });

    const appLooks = await readAppLooks(page);
    const modLooks = await readModLooks(page);

    for (const [index, pair] of PARITY_PAIRS.entries()) {
      expect(modLooks[index], `${pair.name} (${colorScheme})`).toEqual(
        appLooks[index],
      );
    }
  });
}

/** The size of the gallery item `item`, in CSS pixels. */
async function readItemSize(
  locator: Locator,
): Promise<{ width: number; height: number }> {
  const box = await locator.boundingBox();
  const size = { width: box?.width ?? 0, height: box?.height ?? 0 };
  return size;
}

test.describe("Sizes", { tag: "@frames" }, function describeSizes(): void {
  test("Icon buttons have the same size", async function comparesIconButtons({
    page,
  }): Promise<void> {
    await page.goto(GALLERY_HASH);
    const appSize = await readItemSize(
      page.locator(selectGalleryItem("button-icon")),
    );
    const frame = await openGalleryMod(page);
    const modSize = await readItemSize(
      frame.locator(selectGalleryItem("button-icon")),
    );

    expect(modSize).toEqual(appSize);
    expect(modSize.width).toBe(modSize.height);
  });
});

test.describe("Galleries", function describeGalleries(): void {
  test("Both galleries open without browser errors", async function opensGalleries({
    page,
  }): Promise<void> {
    const browserErrors = collectBrowserErrors(page);

    await page.goto(GALLERY_HASH);
    await expect(
      page.getByRole("heading", { level: 1, name: "Component gallery" }),
    ).toBeVisible();
    const frame = await openGalleryMod(page);
    await expect(frame.locator(selectGalleryItem("card"))).toBeVisible();

    expect(browserErrors).toEqual([]);
  });
});

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(
    `App components and the base stylesheet match (${colorScheme})`,
    { tag: "@frames" },
    describeParity.bind(undefined, colorScheme),
  );
}
