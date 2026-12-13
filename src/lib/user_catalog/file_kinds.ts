import { isYamlMapping, parseYaml } from "../files/index.ts";
import type { YamlMapping } from "../files/index.ts";

/**
 * What a picked file is, read from its content: a `.yaml` or `.yml` file
 * with a top-level `mosaic`, `collection` or `mod` mapping, a `.md` tile, or
 * a YAML file of no kind (`unknown`), which does not parse or has none of
 * the three mappings.
 */
export type FileKind = "mosaic" | "collection" | "mod" | "tile" | "unknown";

/** The file names the import reads, by extension. Others are ignored. */
const YAML_FILE_EXTENSIONS = [".yaml", ".yml"];
const TILE_FILE_EXTENSION = ".md";

/** The top-level mappings that make a YAML file's kind, in the order they are checked. */
const YAML_KIND_KEYS: readonly ("mosaic" | "collection" | "mod")[] = [
  "mosaic",
  "collection",
  "mod",
];

function hasExtension(path: string, extension: string): boolean {
  return path.toLowerCase().endsWith(extension);
}

/** Whether a file name ends in `.yaml` or `.yml`. */
export function isYamlFileName(path: string): boolean {
  for (const extension of YAML_FILE_EXTENSIONS) {
    if (hasExtension(path, extension)) {
      return true;
    }
  }
  return false;
}

/** Whether a file name ends in `.md`. */
export function isTileFileName(path: string): boolean {
  return hasExtension(path, TILE_FILE_EXTENSION);
}

/** Whether the import reads a file of this name: `.yaml`, `.yml` or `.md`. */
export function isImportableFileName(path: string): boolean {
  return isYamlFileName(path) || isTileFileName(path);
}

function readYamlMapping(path: string, text: string): YamlMapping | null {
  try {
    const parsedYaml = parseYaml({ source: path, content: text });
    return parsedYaml.content;
  } catch {
    return null;
  }
}

/**
 * The kind of a picked file from its name and text. A `.md` file is a tile,
 * whatever its text: the tile loader says whether it is a valid one. A YAML
 * file's kind is its first top-level `mosaic`, `collection` or `mod`
 * mapping, whatever its name.
 */
export function readFileKind(path: string, text: string): FileKind {
  if (isTileFileName(path)) {
    return "tile";
  }
  const mapping = readYamlMapping(path, text);
  if (mapping === null) {
    return "unknown";
  }
  for (const key of YAML_KIND_KEYS) {
    if (isYamlMapping(mapping[key])) {
      return key;
    }
  }
  return "unknown";
}
