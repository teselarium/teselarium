import type { Locator } from "@playwright/test";

/** A folder's files, by their path in it, as text. */
export type FolderFiles = Record<string, string>;

/**
 * Runs on the folder input: gives it the files of a folder named
 * `folderName`, as the browser does after a folder pick, each with its path
 * from the folder in `webkitRelativePath`, and fires `change`.
 */
function fillFolderInput(
  input: HTMLInputElement,
  folder: { folderName: string; files: FolderFiles },
): void {
  const files: File[] = [];
  for (const [path, text] of Object.entries(folder.files)) {
    const file = new File([text], path.split("/").at(-1) ?? path);
    Object.defineProperty(file, "webkitRelativePath", {
      value: `${folder.folderName}/${path}`,
    });
    files.push(file);
  }
  Object.defineProperty(input, "files", { value: files, configurable: true });
  input.dispatchEvent(new Event("change", { bubbles: true }));
}

/**
 * Picks a folder named `folderName` holding `files` in the folder input.
 * The page builds the files itself: in WebKit, Playwright's `setInputFiles`
 * with a folder sometimes never returns when several tests run at once,
 * though the page got the files (Playwright 1.64).
 */
export async function pickNamedFolder(
  input: Locator,
  folderName: string,
  files: FolderFiles,
): Promise<void> {
  await input.evaluate(fillFolderInput, { folderName, files });
}
