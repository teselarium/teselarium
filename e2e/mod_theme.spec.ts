import { expect, test } from "./instance_content_guard.ts";
import type { Frame, Page } from "@playwright/test";
import {
  coverPermissionRow,
  findModFrame,
  findSandboxFrame,
  isFrameMarked,
  markFrame,
  serveAppOriginMod,
  visibleSandbox,
  waitForProbe,
} from "./mod_routes.ts";
import {
  countLines,
  DESKTOP_VIEWPORT,
  isFullyShown,
  readElementBox,
  sizeModFrame,
  SMALL_PHONE_VIEWPORT,
} from "./layout_probes.ts";
import type { ElementBox } from "./layout_probes.ts";
import {
  serveExplorerOfTilesMod,
  serveTilesMod,
  TILES_COLLECTION_RUN_HASH,
  TILES_ITEM_TITLES,
  TILES_TITLE,
} from "./test_mods.ts";
import {
  addModHtml,
  addModStyle,
  buildThemeProbeFiles,
  canFrameScrollSideways,
  chooseTheme,
  countWordLines,
  DARK_COLORS,
  hasThemeEvents,
  LIGHT_COLORS,
  readAttributeAtMount,
  readBodyColors,
  readBodyMargin,
  readBodyOverflowWrap,
  readComputedValue,
  readRowSeparators,
  readColorSchemeAttribute,
  readElementColors,
  readElementLook,
  readOutlineColor,
  readPaintLog,
  readRootTokenValue,
  readThemeEvents,
  readTokenAs,
  recordDefaultModThemes,
  recordPaints,
  waitForFrameColorScheme,
} from "./theme_probes.ts";

const PROBE_LINK = "/#/run?mod=./test-mods/probe/";
const EXPLORER_RUN_LINK = "/#/run?mod=mod_explorer";

/** Opens the theme probe while the operating system prefers `colorScheme`, with the choice System. */
async function openThemeProbe(
  page: Page,
  colorScheme: "light" | "dark",
  extraLines: string[] = [],
): Promise<Frame> {
  await page.emulateMedia({ colorScheme });
  await serveAppOriginMod(page, buildThemeProbeFiles("probe", extraLines));
  await page.goto(PROBE_LINK);
  const frame = await findModFrame(page, "probe");
  await waitForProbe(frame);
  return frame;
}

test.describe(
  "Color scheme attribute",
  { tag: "@frames" },
  function describeAttribute(): void {
    test("Attribute at mount", async function setsAttributeBeforeMount({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark");

      expect(await frame.evaluate(readAttributeAtMount)).toBe("dark");
    });

    test("Attribute before the handlers", async function setsAttributeBeforeHandlers({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark");

      await chooseTheme(page, "Light");
      await frame.waitForFunction(hasThemeEvents, 1);

      expect(await frame.evaluate(readThemeEvents)).toEqual([
        { colorScheme: "light", attribute: "light" },
      ]);
    });
  },
);

test.describe(
  "Base stylesheet by default",
  { tag: "@frames" },
  function describeBaseStylesheet(): void {
    test("Page follows the color scheme", async function followsColorScheme({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark");

      expect(await frame.evaluate(readBodyColors)).toEqual({
        background: DARK_COLORS.background.computed,
        color: DARK_COLORS.foreground.computed,
      });
    });

    test("Colors switch without a reload", async function switchesColors({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark");
      await markFrame(frame);

      await chooseTheme(page, "Light");
      await waitForFrameColorScheme(frame, "light");

      expect((await frame.evaluate(readBodyColors)).background).toBe(
        LIGHT_COLORS.background.computed,
      );
      expect(await isFrameMarked(frame)).toBe(true);
    });

    test("Pressed button", async function outlinesPressedButton({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      await frame.evaluate(
        addModHtml,
        '<button type="button" aria-pressed="true">Pressed</button>',
      );

      expect(
        await frame.evaluate(readOutlineColor, 'button[aria-pressed="true"]'),
      ).toBe(LIGHT_COLORS.primary.computed);
    });

    test("Tokens are readable as CSS variables", async function readsVariables({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");
      await frame.evaluate(
        addModHtml,
        '<p id="primary" style="color: var(--tes-primary)">Primary</p>',
      );
      const lightColor = (await frame.evaluate(readElementColors, "#primary"))
        .color;

      await chooseTheme(page, "Dark");
      await waitForFrameColorScheme(frame, "dark");

      expect(lightColor).toBe(LIGHT_COLORS.primary.computed);
      expect((await frame.evaluate(readElementColors, "#primary")).color).toBe(
        DARK_COLORS.primary.computed,
      );
    });

    test("Token values readable from JavaScript", async function readsTokenValues({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark");

      expect(await frame.evaluate(readRootTokenValue, "--tes-primary")).toBe(
        DARK_COLORS.primary.value,
      );
    });

    test("Old token names are not defined", async function dropsOldNames({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      expect(
        await frame.evaluate(readRootTokenValue, "--tes-color-accent"),
      ).toBe("");
    });
  },
);

test.describe(
  "Color scheme sections",
  { tag: "@frames" },
  function describeSections(): void {
    test("Dark section in a light frame", async function drawsDarkSection({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      await frame.evaluate(
        addModHtml,
        '<section data-tes-color-scheme="dark"><p style="color: var(--tes-foreground)">Dark</p></section>',
      );

      expect(
        (await frame.evaluate(readElementColors, "section")).background,
      ).toBe(DARK_COLORS.background.computed);
      expect((await frame.evaluate(readElementColors, "section p")).color).toBe(
        DARK_COLORS.foreground.computed,
      );
    });

    test("Section keeps its color scheme", async function keepsSection({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");
      await frame.evaluate(
        addModHtml,
        '<section data-tes-color-scheme="light"><p>Light</p></section>',
      );

      await chooseTheme(page, "Dark");
      await waitForFrameColorScheme(frame, "dark");

      expect(
        (await frame.evaluate(readElementColors, "section")).background,
      ).toBe(LIGHT_COLORS.background.computed);
      expect((await frame.evaluate(readBodyColors)).background).toBe(
        DARK_COLORS.background.computed,
      );
    });
  },
);

test.describe(
  "Mod styles override the base stylesheet",
  { tag: "@frames" },
  function describeOverrides(): void {
    test("Mod rule wins", async function appliesModRule({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      await frame.evaluate(addModStyle, "button { color: rgb(0, 0, 255); }");
      await frame.evaluate(addModHtml, '<button type="button">Blue</button>');

      expect((await frame.evaluate(readElementColors, "button")).color).toBe(
        "rgb(0, 0, 255)",
      );
    });

    test("Mod overrides a token", async function overridesToken({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      await frame.evaluate(
        addModStyle,
        ":root { --tes-primary: rgb(255, 0, 0); }",
      );
      await frame.evaluate(
        addModHtml,
        '<button type="button" aria-pressed="true">Red</button>',
      );

      expect(
        await frame.evaluate(readOutlineColor, 'button[aria-pressed="true"]'),
      ).toBe("rgb(255, 0, 0)");
    });
  },
);

test.describe(
  "Opt out of the theme styles",
  { tag: "@frames" },
  function describeOptOut(): void {
    test("Blank frame", async function keepsBrowserDefaults({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "dark", ['  theme: "none"']);

      expect(await frame.evaluate(readRootTokenValue, "--tes-primary")).toBe(
        "",
      );
      expect(await frame.evaluate(readBodyMargin)).toBe("8px");
    });

    test("Opted-out mod still gets the theme", async function sendsTheme({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light", ['  theme: "none"']);

      await chooseTheme(page, "Dark");
      await frame.waitForFunction(hasThemeEvents, 1);

      expect(await frame.evaluate(readThemeEvents)).toEqual([
        { colorScheme: "dark", attribute: "dark" },
      ]);
      expect(await frame.evaluate(readColorSchemeAttribute)).toBe("dark");
    });
  },
);

/** The frame width of a phone in the audit that found long words overflowing. */
const NARROW_FRAME_WIDTH = 338;

const BARE_URL = "https://en.wikipedia.org/wiki/Bob_Dylan";

test.describe("Long words wrap", function describeLongWords(): void {
  test("Bare URL in a narrow frame", async function wrapsBareUrl({
    page,
  }): Promise<void> {
    const frame = await openThemeProbe(page, "light");
    await sizeModFrame(page, "probe", NARROW_FRAME_WIDTH);

    await frame.evaluate(
      addModHtml,
      `<p id="link"><a href="${BARE_URL}">${BARE_URL}</a></p>`,
    );

    expect(await frame.locator("#link a").evaluate(countLines)).toBeGreaterThan(
      1,
    );
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });

  test("Words that fit are not broken", async function keepsWords({
    page,
  }): Promise<void> {
    const frame = await openThemeProbe(page, "light");
    await sizeModFrame(page, "probe", NARROW_FRAME_WIDTH);

    await frame.evaluate(
      addModHtml,
      '<p id="words">The Nobel Prize in Literature</p>',
    );

    for (const lines of await frame.evaluate(countWordLines, "#words")) {
      expect(lines).toBe(1);
    }
  });

  test("A mod's own style wins", async function appliesModWrapping({
    page,
  }): Promise<void> {
    const frame = await openThemeProbe(page, "light");

    await frame.evaluate(addModStyle, "body { overflow-wrap: normal; }");

    expect(await frame.evaluate(readBodyOverflowWrap)).toBe("normal");
  });

  test("Opted-out mods are not changed", async function keepsDefaultWrapping({
    page,
  }): Promise<void> {
    const frame = await openThemeProbe(page, "light", ['  theme: "none"']);

    expect(await frame.evaluate(readBodyOverflowWrap)).toBe("normal");
  });
});

/** A table of a header row and two rows of two cells. */
const TWO_ROW_TABLE =
  "<table><thead><tr><th>Name</th><th>Address</th></tr></thead>" +
  "<tbody><tr><td>First</td><td>https://example.org/first.md</td></tr>" +
  "<tr><td>Second</td><td>https://example.org/second.md</td></tr></tbody></table>";

test.describe(
  "Table rows have one separator each",
  { tag: "@frames" },
  function describeRowSeparators(): void {
    test("Stacked row", async function separatesStackedRow({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");
      await sizeModFrame(page, "probe", NARROW_FRAME_WIDTH);

      await frame.evaluate(
        addModStyle,
        "table, tbody, tr, td { display: block; } thead { display: none; }",
      );
      await frame.evaluate(addModHtml, TWO_ROW_TABLE);

      const [first, last] = (await frame.evaluate(readRowSeparators)).slice(1);
      expect(first).toEqual({
        isHeader: false,
        hasLineUnder: true,
        linesBetweenCells: 0,
      });
      expect(last.linesBetweenCells).toBe(0);
    });

    test("Table with columns", async function separatesRows({
      page,
    }): Promise<void> {
      const frame = await openThemeProbe(page, "light");

      await frame.evaluate(addModHtml, TWO_ROW_TABLE);

      const lines: boolean[] = [];
      for (const row of await frame.evaluate(readRowSeparators)) {
        lines.push(row.hasLineUnder);
      }
      expect(lines).toEqual([true, true, false]);
    });
  },
);

test.describe(
  "Theme changed event",
  { tag: "@frames" },
  function describeThemeChanged(): void {
    test("Visible and hidden mods are told", async function tellsEveryMod({
      page,
    }): Promise<void> {
      await recordDefaultModThemes(page);
      await page.emulateMedia({ colorScheme: "light" });
      await serveExplorerOfTilesMod(page);
      await page.goto(EXPLORER_RUN_LINK);
      const explorer = await findModFrame(page, "Mods");
      await explorer.getByRole("button", { name: /Tiles/ }).click();
      const viewer = await findModFrame(page, "Mod Viewer");
      await expect(coverPermissionRow(viewer)).toBeVisible();
      await expect(visibleSandbox(page)).toHaveAttribute(
        "data-sandbox-id",
        "sandbox-2",
      );
      const hiddenExplorer = await findSandboxFrame(page, "sandbox-1");

      await chooseTheme(page, "Dark");
      await hiddenExplorer.waitForFunction(hasThemeEvents, 1);
      await viewer.waitForFunction(hasThemeEvents, 1);

      const told = [{ colorScheme: "dark", attribute: "dark" }];
      expect(await hiddenExplorer.evaluate(readThemeEvents)).toEqual(told);
      expect(await viewer.evaluate(readThemeEvents)).toEqual(told);
    });
  },
);

test.describe(
  "Frame before it connects",
  { tag: "@frames" },
  function describeFirstPaint(): void {
    test("a dark app never shows the frame without its color scheme", async function hidesUnthemedFrame({
      page,
    }): Promise<void> {
      await page.emulateMedia({ colorScheme: "dark" });
      await page.addInitScript(recordPaints);
      await serveTilesMod(page);
      await page.goto(`/${TILES_COLLECTION_RUN_HASH}`);
      const frame = await findModFrame(page, TILES_TITLE);
      await expect(frame.getByText(TILES_ITEM_TITLES[0])).toBeVisible();
      await expect
        .poll(async function countVisiblePaints(): Promise<number> {
          return (await page.evaluate(readPaintLog)).visibleFrameTimes.length;
        })
        .toBeGreaterThan(0);

      const pagePaints = await page.evaluate(readPaintLog);
      const framePaints = await frame.evaluate(readPaintLog);

      const firstVisibleTime = Math.min(...pagePaints.visibleFrameTimes);
      const lastUnthemedTime = Math.max(
        -Infinity,
        ...framePaints.unthemedTimes,
      );
      expect(lastUnthemedTime).toBeLessThan(firstVisibleTime);
    });
  },
);

test.describe(
  "Default mods take the theme's look",
  { tag: "@frames" },
  function describeDefaultMods(): void {
    test("Dark default mods", async function drawsDarkDefaultMods({
      page,
    }): Promise<void> {
      await page.emulateMedia({ colorScheme: "dark" });
      await serveExplorerOfTilesMod(page);
      await page.goto(EXPLORER_RUN_LINK);
      const explorer = await findModFrame(page, "Mods");
      const explorerColors = await explorer.evaluate(readBodyColors);
      await explorer.getByRole("button", { name: /Tiles/ }).click();
      const viewer = await findModFrame(page, "Mod Viewer");
      await expect(coverPermissionRow(viewer)).toBeVisible();

      expect(explorerColors.background).toBe(DARK_COLORS.background.computed);
      expect((await viewer.evaluate(readBodyColors)).background).toBe(
        DARK_COLORS.background.computed,
      );
    });
  },
);

const COLOR_SCHEMES = ["light", "dark"] as const;

/** Opens the theme probe in `colorScheme` and shows `html` in its frame, as a mod that adds no styles would. */
async function showInProbe(
  page: Page,
  colorScheme: "light" | "dark",
  html: string,
): Promise<Frame> {
  const frame = await openThemeProbe(page, colorScheme);
  await frame.evaluate(addModHtml, html);
  return frame;
}

/** The value `property: var(token)` computes to in the frame. */
async function readToken(
  frame: Frame,
  token: string,
  property: string = "color",
): Promise<string> {
  return frame.evaluate(readTokenAs, [token, property]);
}

/** The computed value of `property` on the first element matching `selector` in the frame. */
async function readComputed(
  frame: Frame,
  selector: string,
  property: string,
): Promise<string> {
  return frame.evaluate(readComputedValue, [selector, property]);
}

/** Expects a plain button's look: the muted fill, the border and the text color. */
async function expectPlainButton(
  frame: Frame,
  selector: string,
): Promise<void> {
  const look = await frame.evaluate(readElementLook, selector);
  expect(look.background).toBe(await readToken(frame, "--tes-muted"));
  expect(look.borderColor).toBe(await readToken(frame, "--tes-border"));
  expect(look.color).toBe(await readToken(frame, "--tes-foreground"));
}

function describeSemanticHtml(colorScheme: "light" | "dark"): void {
  test("Buttons look like the app's buttons", async function drawsButtons({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button">Cancel</button><button type="submit">Save</button>',
    );

    await expectPlainButton(frame, 'button[type="button"]');
    const submit = await frame.evaluate(
      readElementLook,
      'button[type="submit"]',
    );
    expect(submit.background).toBe(await readToken(frame, "--tes-primary"));
    expect(submit.color).toBe(
      await readToken(frame, "--tes-primary-foreground"),
    );
  });

  test("Plain button stands out from the page", async function separatesButton({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button">Cancel</button>',
    );

    const button = await frame.evaluate(readElementLook, "button");
    expect(button.background).not.toBe(
      (await frame.evaluate(readBodyColors)).background,
    );
  });

  test("Article is a card", async function drawsCard({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      "<article><h2>Book List</h2><p>Books.</p></article>",
    );

    const look = await frame.evaluate(readElementLook, "article");
    expect(look.background).toBe(await readToken(frame, "--tes-card"));
    expect(look.borderColor).toBe(await readToken(frame, "--tes-border"));
    expect(look.borderRadius).toBe(
      await readToken(frame, "--tes-radius", "border-top-left-radius"),
    );
  });

  test("Alerts", async function drawsAlerts({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<div role="alert">Failed</div><div role="status">Saved</div>',
    );

    const destructive = await readToken(frame, "--tes-destructive");
    const alert = await frame.evaluate(readElementLook, '[role="alert"]');
    expect(alert.borderColor).toBe(destructive);
    expect(alert.color).toBe(destructive);
    const status = await frame.evaluate(readElementLook, '[role="status"]');
    expect(status.borderColor).toBe(await readToken(frame, "--tes-border"));
    expect(status.color).toBe(await readToken(frame, "--tes-foreground"));
  });

  test("Switch", async function drawsSwitch({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<label><input type="checkbox" role="switch" checked> Covers</label>',
    );

    const look = await frame.evaluate(readElementLook, '[role="switch"]');
    expect(look.appearance).toBe("none");
    expect(look.background).toBe(await readToken(frame, "--tes-primary"));
  });

  test("Invalid field", async function drawsInvalidField({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<input aria-invalid="true" aria-label="Address">',
    );

    expect((await frame.evaluate(readElementLook, "input")).borderColor).toBe(
      await readToken(frame, "--tes-destructive"),
    );
  });

  test("A mod undoes a pattern", async function undoesPattern({
    page,
  }): Promise<void> {
    const frame = await openThemeProbe(page, colorScheme);

    await frame.evaluate(
      addModStyle,
      "article { background: none; border: none; }",
    );
    await frame.evaluate(addModHtml, "<article><p>Plain</p></article>");

    const look = await frame.evaluate(readElementLook, "article");
    expect(look.background).toBe("rgba(0, 0, 0, 0)");
    expect(look.borderWidth).toBe("0px");
  });
}

function describeVariantAttributes(colorScheme: "light" | "dark"): void {
  test("Destructive button", async function drawsDestructive({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-tes-variant="destructive">Delete</button>',
    );

    expect((await frame.evaluate(readElementLook, "button")).background).toBe(
      await readToken(frame, "--tes-destructive"),
    );
  });

  test("Primary button that does not submit", async function drawsPrimary({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-tes-variant="primary">Run</button>',
    );

    const look = await frame.evaluate(readElementLook, "button");
    expect(look.background).toBe(await readToken(frame, "--tes-primary"));
    expect(look.color).toBe(await readToken(frame, "--tes-primary-foreground"));
  });

  test("Secondary button is a quiet fill", async function drawsSecondary({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-tes-variant="secondary">Later</button>',
    );

    const look = await frame.evaluate(readElementLook, "button");
    expect(look.background).toBe(await readToken(frame, "--tes-secondary"));
    expect(look.color).toBe(
      await readToken(frame, "--tes-secondary-foreground"),
    );
  });

  test("Link button", async function drawsLinkButton({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-tes-variant="link">Details</button>',
    );

    const look = await frame.evaluate(readElementLook, "button");
    expect(look.color).toBe(await readToken(frame, "--tes-link"));
    expect(look.background).toBe("rgba(0, 0, 0, 0)");
    expect(look.borderWidth).toBe("0px");
    expect(await readComputed(frame, "button", "text-decoration-line")).toBe(
      "underline",
    );
  });

  test("Outline submit button", async function drawsOutlineSubmit({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="submit" data-tes-variant="outline">Run</button>',
    );

    await expectPlainButton(frame, "button");
  });

  test("Success badge", async function drawsBadge({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<span data-tes-variant="success">granted</span>',
    );

    const success = await readToken(frame, "--tes-success");
    const look = await frame.evaluate(readElementLook, "span");
    expect(look.color).toBe(success);
    expect(look.borderColor).toBe(success);
    expect(parseFloat(look.borderRadius)).toBeGreaterThan(0);
  });

  test("Tag badge", async function drawsTagBadge({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<span data-tes-variant="tag">Dystopian</span>',
    );

    const look = await frame.evaluate(readElementLook, "span");
    expect(look.background).toBe(await readToken(frame, "--tes-highlight"));
    expect(look.color).toBe(
      await readToken(frame, "--tes-highlight-foreground"),
    );
  });

  test("Secondary badge is a quiet fill", async function drawsSecondaryBadge({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<span data-tes-variant="secondary">1.1.0</span>',
    );

    const look = await frame.evaluate(readElementLook, "span");
    expect(look.background).toBe(await readToken(frame, "--tes-secondary"));
    expect(look.color).toBe(
      await readToken(frame, "--tes-secondary-foreground"),
    );
  });

  test("Unknown variant", async function keepsPlainLook({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-tes-variant="sparkly">Odd</button><span data-tes-variant="sparkly">odd</span>',
    );

    await expectPlainButton(frame, "button");
    const span = await frame.evaluate(readElementLook, "span");
    expect(span.borderWidth).toBe("0px");
    expect(span.background).toBe("rgba(0, 0, 0, 0)");
  });

  test("Unprefixed attribute is ignored", async function ignoresUnprefixed({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<button type="button" data-variant="destructive">Delete</button>',
    );

    await expectPlainButton(frame, "button");
  });
}

function describeRaisedElements(): void {
  test("Shadows on raised elements", async function raisesElements({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      '<button type="button">Cancel</button><article><p>Card</p></article><p role="status">Saved.</p>',
    );

    const smallShadow = await readToken(frame, "--tes-shadow-sm", "box-shadow");
    for (const selector of ["button", "article", '[role="status"]']) {
      expect(await readComputed(frame, selector, "box-shadow")).toBe(
        smallShadow,
      );
    }
  });

  test("Pressed button", async function flattensPressedButton({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      '<button type="button" aria-pressed="true">Pressed</button>',
    );

    expect(await readComputed(frame, "button", "box-shadow")).toBe("none");
  });

  test("No shadow", async function keepsFlatElements({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      '<button type="button" data-tes-variant="ghost">Ghost</button><button type="button" data-tes-variant="link">Link</button><input type="text" aria-label="Name">',
    );

    for (const selector of [
      'button[data-tes-variant="ghost"]',
      'button[data-tes-variant="link"]',
      "input",
    ]) {
      expect(await readComputed(frame, selector, "box-shadow")).toBe("none");
    }
  });
}

const TWO_TABS =
  '<div role="tablist" aria-label="View"><button type="button" role="tab" aria-selected="true">Tiles</button><button type="button" role="tab" aria-selected="false">Config</button></div>';

function describeGroupsAndTabs(colorScheme: "light" | "dark"): void {
  test("Fieldset and legend", async function drawsFieldGroup({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      colorScheme,
      '<fieldset><legend>Size</legend><input aria-label="Width"></fieldset>',
    );

    const fieldset = await frame.evaluate(readElementLook, "fieldset");
    expect(await readComputed(frame, "fieldset", "border-top-style")).toBe(
      "solid",
    );
    expect(fieldset.borderColor).toBe(await readToken(frame, "--tes-border"));
    expect(fieldset.borderRadius).toBe(
      await readToken(frame, "--tes-radius", "border-top-left-radius"),
    );
    expect(await readComputed(frame, "legend", "font-weight")).toBe("600");
  });

  test("Selected tab", async function drawsSelectedTab({
    page,
  }): Promise<void> {
    const frame = await showInProbe(page, colorScheme, TWO_TABS);

    const selector = '[role="tab"][aria-selected="true"]';
    expect(
      (await frame.evaluate(readElementLook, '[role="tablist"]')).background,
    ).toBe(await readToken(frame, "--tes-muted"));
    expect((await frame.evaluate(readElementLook, selector)).background).toBe(
      await readToken(frame, "--tes-card"),
    );
    expect(await readComputed(frame, selector, "box-shadow")).toBe(
      await readToken(frame, "--tes-shadow-sm", "box-shadow"),
    );
    expect(await readComputed(frame, selector, "outline-style")).toBe("none");
  });
}

function describeNewPatterns(): void {
  test("Tabs on a phone", async function fitsTabsOnPhone({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await showInProbe(page, "light", TWO_TABS);

    const tabs = frame.getByRole("tab");
    const first = await tabs.nth(0).evaluate(readElementBox);
    const second = await tabs.nth(1).evaluate(readElementBox);
    expect(second.top).toBe(first.top);
    expect(await tabs.nth(0).evaluate(isFullyShown)).toBe(true);
    expect(await tabs.nth(1).evaluate(isFullyShown)).toBe(true);
  });

  test("Icon button", async function sizesIconButton({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      `<button type="button" data-tes-size="icon" aria-label="View Kallocain">${ICON_SVG}</button>`,
    );

    const button = await frame.locator("button").evaluate(readElementBox);
    const icon = await frame.locator("button svg").evaluate(readElementBox);
    expect(button.width).toBe(button.height);
    expect(button.width).toBeGreaterThanOrEqual(32);
    expect(icon.left - button.left).toBeCloseTo(
      button.left + button.width - (icon.left + icon.width),
      0,
    );
    expect(icon.top - button.top).toBeCloseTo(
      button.top + button.height - (icon.top + icon.height),
      0,
    );
  });

  test("Ghost icon button", async function drawsGhostIconButton({
    page,
  }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      `<button type="button" data-tes-size="icon" aria-label="View" data-tes-variant="ghost">${ICON_SVG}</button><button type="button" data-tes-size="icon" aria-label="Edit">${ICON_SVG}</button>`,
    );

    const look = await frame.evaluate(readElementLook, "button");
    expect(look.background).toBe("rgba(0, 0, 0, 0)");
    expect(look.borderWidth).toBe("0px");
    expect(await readComputed(frame, "button", "box-shadow")).toBe("none");
    const ghost = await frame.locator("button").nth(0).evaluate(readElementBox);
    const outline = await frame
      .locator("button")
      .nth(1)
      .evaluate(readElementBox);
    expect(ghost.width).toBe(outline.width);
    expect(ghost.height).toBe(outline.height);
  });

  test("Icon in a button", async function sizesIcon({ page }): Promise<void> {
    const frame = await showInProbe(
      page,
      "light",
      '<button type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12"/></svg>Download</button>',
    );

    expect(await readComputed(frame, "button svg", "width")).toBe("16px");
    expect(await readComputed(frame, "button svg", "height")).toBe("16px");
    expect(await readComputed(frame, "button svg", "color")).toBe(
      await readComputed(frame, "button", "color"),
    );
  });
}

/** An icon a test puts in a button: lucide's eye, as a mod would draw it. */
const ICON_SVG =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

const DATA_LIST =
  '<dl data-tes-variant="data-list"><dt>Version</dt><dd>1.1.0</dd><dt>Source</dt><dd>https://example.org/mods/book_list/</dd></dl>';

/** The boxes of a term of the data list and of the value that follows it. */
interface DataListRow {
  term: ElementBox;
  value: ElementBox;
}

async function readDataListRows(frame: Frame): Promise<DataListRow[]> {
  const terms = frame.locator("dl > dt");
  const values = frame.locator("dl > dd");
  const termCount = await terms.count();
  const rows: DataListRow[] = [];
  for (let index = 0; index < termCount; index++) {
    rows.push({
      term: await terms.nth(index).evaluate(readElementBox),
      value: await values.nth(index).evaluate(readElementBox),
    });
  }
  return rows;
}

function describeDataList(): void {
  test("Wide frame", async function drawsColumns({ page }): Promise<void> {
    await page.setViewportSize(DESKTOP_VIEWPORT);
    const frame = await showInProbe(page, "light", DATA_LIST);

    for (const row of await readDataListRows(frame)) {
      expect(row.value.top).toBe(row.term.top);
      expect(row.value.left).toBeGreaterThanOrEqual(row.term.right);
    }
    expect((await frame.evaluate(readElementLook, "dt")).color).toBe(
      await readToken(frame, "--tes-muted-foreground"),
    );
  });

  test("Data list on a phone", async function stacksRows({
    page,
  }): Promise<void> {
    await page.setViewportSize(SMALL_PHONE_VIEWPORT);
    const frame = await showInProbe(page, "light", DATA_LIST);

    for (const row of await readDataListRows(frame)) {
      expect(row.value.top).toBeGreaterThanOrEqual(row.term.bottom);
    }
    expect(await frame.evaluate(canFrameScrollSideways)).toBe(false);
  });
}

test.describe(
  "Raised elements have the small shadow",
  { tag: "@frames" },
  describeRaisedElements,
);
test.describe("Tabs and icons", { tag: "@frames" }, describeNewPatterns);
test.describe("Data list", { tag: "@frames" }, describeDataList);

for (const colorScheme of COLOR_SCHEMES) {
  test.describe(
    `Field groups and tabs (${colorScheme})`,
    { tag: "@frames" },
    describeGroupsAndTabs.bind(undefined, colorScheme),
  );
  test.describe(
    `Semantic HTML looks like the app (${colorScheme})`,
    { tag: "@frames" },
    describeSemanticHtml.bind(undefined, colorScheme),
  );
  test.describe(
    `Variant attributes (${colorScheme})`,
    { tag: "@frames" },
    describeVariantAttributes.bind(undefined, colorScheme),
  );
}
