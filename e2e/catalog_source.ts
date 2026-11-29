import { readFile } from "node:fs/promises";

/*
 * Reads the lists of an instance catalog's source file, such as the vanilla
 * catalog or the test catalog of the e2e builds. The file is read as text:
 * importing it would pull the app's modules into the e2e type check.
 */

const QUOTED_REFERENCE_PATTERN = /"([^"]+)"/g;

/** A list of an instance catalog. */
export type CatalogList = "mods" | "collections" | "mosaics";

/** The references of the list `list` of the instance catalog in `file`, in order. */
export async function readCatalogReferences(
  file: string,
  list: CatalogList,
): Promise<string[]> {
  const source = await readFile(file, "utf8");
  const listMatch = new RegExp(`${list}:\\s*\\[([^\\]]*)\\]`).exec(source);
  if (listMatch === null) {
    throw new Error(
      `Cannot find the "${list}: [...]" list of the instance catalog in ${file}.`,
    );
  }
  const references: string[] = [];
  for (const match of listMatch[1].matchAll(QUOTED_REFERENCE_PATTERN)) {
    references.push(match[1]);
  }
  return references;
}
