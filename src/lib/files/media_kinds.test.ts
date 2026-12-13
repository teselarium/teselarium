import { describe, expect, it } from "vitest";
import {
  MAX_STORED_MEDIA_BYTES,
  readMediaType,
  readModAssetType,
} from "./media_kinds.ts";

describe("readMediaType", function describeReadMediaType(): void {
  it("Cover image", function readsUpperCaseJpeg(): void {
    expect(readMediaType("tiles/cover.JPG")).toBe("image/jpeg");
  });

  it("Not media", function rejectsPdf(): void {
    expect(readMediaType("tiles/notes.pdf")).toBeNull();
  });

  it("reads each kind of media", function readsEachKind(): void {
    expect(readMediaType("a.jpeg")).toBe("image/jpeg");
    expect(readMediaType("a.png")).toBe("image/png");
    expect(readMediaType("a.gif")).toBe("image/gif");
    expect(readMediaType("a.webp")).toBe("image/webp");
    expect(readMediaType("a.avif")).toBe("image/avif");
    expect(readMediaType("a.svg")).toBe("image/svg+xml");
    expect(readMediaType("a.mp4")).toBe("video/mp4");
    expect(readMediaType("a.webm")).toBe("video/webm");
    expect(readMediaType("a.mp3")).toBe("audio/mpeg");
    expect(readMediaType("a.ogg")).toBe("audio/ogg");
    expect(readMediaType("a.oga")).toBe("audio/ogg");
    expect(readMediaType("a.wav")).toBe("audio/wav");
    expect(readMediaType("a.m4a")).toBe("audio/mp4");
    expect(readMediaType("a.flac")).toBe("audio/flac");
  });

  it("reads mixed letter case", function readsMixedCase(): void {
    expect(readMediaType("Theme.Mp3")).toBe("audio/mpeg");
  });

  it("reads no extension of a folder name", function ignoresFolderDot(): void {
    expect(readMediaType("covers.png/readme")).toBeNull();
    expect(readMediaType("cover")).toBeNull();
  });

  it("limits stored media to 25 MB", function namesLimit(): void {
    expect(MAX_STORED_MEDIA_BYTES).toBe(25 * 1024 * 1024);
  });
});

describe("readModAssetType", function describeReadModAssetType(): void {
  it("Font of a mod", function readsFont(): void {
    expect(readModAssetType("fonts/title.woff2")).toBe("font/woff2");
  });

  it("reads each kind of mod asset", function readsEachKind(): void {
    expect(readModAssetType("a.woff")).toBe("font/woff");
    expect(readModAssetType("a.TTF")).toBe("font/ttf");
    expect(readModAssetType("a.otf")).toBe("font/otf");
    expect(readModAssetType("styles/a.Css")).toBe("text/css");
    expect(readModAssetType("icon.svg")).toBe("image/svg+xml");
    expect(readModAssetType("theme.mp3")).toBe("audio/mpeg");
  });

  it("reads no code or data file", function rejectsCode(): void {
    expect(readModAssetType("main.js")).toBeNull();
    expect(readModAssetType("data.json")).toBeNull();
    expect(readModAssetType("README.md")).toBeNull();
  });

  it("Font next to a tile", function keepsFontsOutOfMedia(): void {
    expect(readMediaType("title.woff2")).toBeNull();
  });
});
