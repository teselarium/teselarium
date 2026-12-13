import { describe, expect, it } from "vitest";
import {
  replaceBodyMediaAddresses,
  replaceMetadataMediaAddresses,
  replaceTileMediaAddresses,
  replaceTilesMediaAddresses,
  resolveModAssetUrl,
} from "./sandbox_media.js";

const COVER_ADDRESS = "teselarium-browser:///r1/tiles/cover.jpg";
const COVER_URL = "blob:null/5c1d7f0e-cover";
const SMALL_ADDRESS = "teselarium-browser:///r1/tiles/small%20cover.jpg";
const SMALL_URL = "blob:null/5c1d7f0e-small";
const MEDIA_URLS: ReadonlyMap<string, string> = new Map([
  [COVER_ADDRESS, COVER_URL],
  [SMALL_ADDRESS, SMALL_URL],
]);

describe("replaceBodyMediaAddresses", function describeBodyMedia(): void {
  it("Image in a body", function replacesImageSource(): void {
    const html =
      '<p><img src="teselarium-browser:///r1/tiles/cover.jpg" alt="Cover" loading="lazy" decoding="async"></p>';

    const replaced = replaceBodyMediaAddresses(html, MEDIA_URLS);

    expect(replaced).toBe(
      `<p><img src="${COVER_URL}" alt="Cover" loading="lazy" decoding="async"></p>`,
    );
  });

  it("replaces posters and each srcset candidate, and keeps links and text", function replacesOtherAttributes(): void {
    const html = [
      `<video src="https://media.example.net/talk.mp4" poster="${COVER_ADDRESS}" controls></video>`,
      `<picture><source srcset="${SMALL_ADDRESS} 1x, ${COVER_ADDRESS} 2x, https://media.example.net/c.png"></picture>`,
      `<a href="${COVER_ADDRESS}">${COVER_ADDRESS}</a>`,
    ].join("");

    const replaced = replaceBodyMediaAddresses(html, MEDIA_URLS);

    expect(replaced).toBe(
      [
        `<video src="https://media.example.net/talk.mp4" poster="${COVER_URL}" controls></video>`,
        `<picture><source srcset="${SMALL_URL} 1x, ${COVER_URL} 2x, https://media.example.net/c.png"></picture>`,
        `<a href="${COVER_ADDRESS}">${COVER_ADDRESS}</a>`,
      ].join(""),
    );
  });

  it("reads an escaped address as the renderer writes it", function readsEscapedAddress(): void {
    const urls = new Map([["teselarium-browser:///r1/a&b.png", COVER_URL]]);

    const replaced = replaceBodyMediaAddresses(
      '<img src="teselarium-browser:///r1/a&#x26;b.png">',
      urls,
    );

    expect(replaced).toBe(`<img src="${COVER_URL}">`);
  });

  it("Missing stored file", function keepsMissingAddress(): void {
    const html = '<img src="teselarium-browser:///r1/tiles/gone.jpg">';

    expect(replaceBodyMediaAddresses(html, MEDIA_URLS)).toBe(html);
  });
});

describe("replaceTileMediaAddresses", function describeTileMedia(): void {
  it("replaces metadata strings, deep, and the media URLs", function replacesTile(): void {
    const tile = {
      source: "teselarium-browser:///r1/tiles/a.md",
      metadata: {
        cover: COVER_ADDRESS,
        gallery: [SMALL_ADDRESS, { still: COVER_ADDRESS }],
        title: "A",
        year: 2024,
      },
      body: `![Cover](./cover.jpg)`,
      types: [],
      media: [
        { url: COVER_ADDRESS, source: COVER_ADDRESS, type: "image/jpeg" },
      ],
    };

    const replaced = replaceTileMediaAddresses(tile, MEDIA_URLS);

    expect(replaced).toEqual({
      ...tile,
      metadata: {
        cover: COVER_URL,
        gallery: [SMALL_URL, { still: COVER_URL }],
        title: "A",
        year: 2024,
      },
      media: [{ url: COVER_URL, source: COVER_ADDRESS, type: "image/jpeg" }],
    });
    expect(tile.metadata.cover).toBe(COVER_ADDRESS);
  });

  it("Missing stored file", function keepsMissingMetadata(): void {
    const tile = {
      metadata: { cover: "teselarium-browser:///r1/tiles/gone.jpg" },
      media: [],
    };

    expect(replaceTileMediaAddresses(tile, MEDIA_URLS)).toEqual(tile);
  });

  it("leaves a tile without media as given", function keepsTileWithoutMedia(): void {
    const tile = { source: "https://example.org/a.md", metadata: {} };

    expect(replaceTileMediaAddresses(tile, MEDIA_URLS)).not.toHaveProperty(
      "media",
    );
  });

  it("replaces every tile of a list, and keeps what is not a list", function replacesTiles(): void {
    const tiles = [{ metadata: { cover: COVER_ADDRESS } }];

    expect(replaceTilesMediaAddresses(tiles, MEDIA_URLS)).toEqual([
      { metadata: { cover: COVER_URL } },
    ]);
    expect(replaceTilesMediaAddresses(null, MEDIA_URLS)).toBeNull();
    expect(replaceMetadataMediaAddresses(7, MEDIA_URLS)).toBe(7);
  });
});

describe("resolveModAssetUrl", function describeAssetUrl(): void {
  const storedSource = "teselarium-browser:///r1/my_mod/mod_conf.yaml";
  const iconUrl = "blob:null/5c1d7f0e-icon";
  const assetUrls: ReadonlyMap<string, string> = new Map([
    ["teselarium-browser:///r1/my_mod/icon.svg", iconUrl],
    ["teselarium-browser:///r1/my_mod/fonts/title.woff2", "blob:null/font"],
  ]);

  it("Stored mod with an icon", function answersBlobUrl(): void {
    expect(resolveModAssetUrl("./icon.svg", storedSource, assetUrls)).toBe(
      iconUrl,
    );
    expect(resolveModAssetUrl("icon.svg", storedSource, assetUrls)).toBe(
      iconUrl,
    );
  });

  it("Font of a mod", function answersFontUrl(): void {
    expect(
      resolveModAssetUrl("./fonts/title.woff2", storedSource, assetUrls),
    ).toBe("blob:null/font");
  });

  it("Mod from a site", function resolvesAgainstSource(): void {
    expect(
      resolveModAssetUrl(
        "./icon.svg",
        "https://mods.example.net/clock/mod_conf.yaml",
        assetUrls,
      ),
    ).toBe("https://mods.example.net/clock/icon.svg");
  });

  it("Missing asset", function throwsForMissingAsset(): void {
    expect(function readMissing(): string {
      return resolveModAssetUrl("./missing.png", storedSource, assetUrls);
    }).toThrow(
      `The asset "./missing.png" is not stored with the mod "${storedSource}"`,
    );
  });

  it("refuses a path that is not a string", function throwsForNonString(): void {
    expect(function readNumber(): string {
      return resolveModAssetUrl(42, storedSource, assetUrls);
    }).toThrow(`relative to the mod "${storedSource}", not number`);
  });
});
