import { describe, expect, it } from "vitest";
import * as filesModule from "./index.ts";

describe("files module", function describeFilesModule(): void {
  it("exports the public API", function exportsPublicApi(): void {
    expect(Object.keys(filesModule).sort()).toEqual([
      "BROWSER_FILE_PROTOCOL",
      "FileFetchError",
      "MAX_STORED_MEDIA_BYTES",
      "MarkdownParseError",
      "YamlParseError",
      "buildBrowserFileAddress",
      "createQuotedNode",
      "describeYamlValue",
      "fetchFile",
      "indexLocalFiles",
      "insertKeyInOrder",
      "isBrowserFileAddress",
      "isYamlMapping",
      "listYamlStrings",
      "parseMarkdown",
      "parseYaml",
      "readDocumentBaseUrl",
      "readMediaType",
      "readModAssetType",
      "readYamlDocument",
      "readYamlErrorLine",
      "removePath",
      "resolveFileReference",
      "resolveLocation",
      "setQuotedText",
      "writeYamlDocument",
    ]);
  });
});
