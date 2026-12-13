import { useRef, useState } from "react";
import type { ChangeEvent, DragEvent, ReactElement } from "react";
import { Button } from "../Button.tsx";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import type { EntryKindName } from "./entry_kind_names.ts";
import {
  readDroppedSelection,
  readPickedFiles,
  readPickedFolder,
} from "./picked_selection.ts";
import type { PickedSelection } from "./picked_selection.ts";

/** The file types the import offers: mosaics, collections and mods in YAML, and tiles in Markdown. */
export const IMPORT_FILE_TYPES = ".yaml,.yml,.md";

interface FilePickersProps {
  /** "Choose files…" and "Choose folder…", or a single "Choose file…" for an update. */
  mode: "import" | "update";
  /** The file types the file picker offers, such as `.yaml,.yml`. */
  fileTypes: string;
  /** What an update's picked file is, which its file input and drop zone name. A mosaic by default. */
  updatedKind?: EntryKindName;
  /** Whether an update also offers "Choose folder…" and takes a dropped folder, as a mod's does. */
  allowsFolder?: boolean;
  isDisabled: boolean;
  onPick: (selection: PickedSelection) => void;
  /** A drop the pickers cannot read, with its message. */
  onPickError: (message: string) => void;
}

function readInputFiles(event: ChangeEvent<HTMLInputElement>): File[] {
  const files = [...(event.target.files ?? [])];
  event.target.value = "";
  return files;
}

/**
 * The buttons that open the browser's file pickers, through hidden inputs,
 * and a drop zone for files and folders. A folder is read through
 * `webkitdirectory` or, dropped, through `webkitGetAsEntry`. An update takes
 * one file, or, with `allowsFolder`, a folder.
 */
export function FilePickers({
  mode,
  fileTypes,
  updatedKind = ENTRY_KIND_NAMES.mosaic,
  allowsFolder = false,
  isDisabled,
  onPick,
  onPickError,
}: FilePickersProps): ReactElement {
  const filesRef = useRef<HTMLInputElement>(null);
  const folderRef = useRef<HTMLInputElement>(null);
  const [isOver, setIsOver] = useState(false);

  function handleFilesChange(event: ChangeEvent<HTMLInputElement>): void {
    const files = readInputFiles(event);
    if (files.length > 0) {
      onPick(readPickedFiles(files));
    }
  }

  function handleFolderChange(event: ChangeEvent<HTMLInputElement>): void {
    const files = readInputFiles(event);
    if (files.length > 0) {
      onPick(readPickedFolder(files));
    }
  }

  function handleChooseFiles(): void {
    filesRef.current?.click();
  }

  function handleChooseFolder(): void {
    folderRef.current?.click();
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsOver(!isDisabled);
  }

  function handleDragLeave(): void {
    setIsOver(false);
  }

  async function readDrop(dataTransfer: DataTransfer): Promise<void> {
    try {
      const selection = await readDroppedSelection(dataTransfer);
      const isFolderUpdate = allowsFolder && selection.folder !== null;
      if (mode === "update" && !isFolderUpdate) {
        const firstFile = selection.files.slice(0, 1);
        onPick({ folder: null, files: firstFile });
        return;
      }
      onPick(selection);
    } catch (error) {
      onPickError(error instanceof Error ? error.message : String(error));
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>): void {
    event.preventDefault();
    setIsOver(false);
    if (isDisabled) {
      return;
    }
    void readDrop(event.dataTransfer);
  }

  const offersFolder = mode === "import" || allowsFolder;
  let dropText = `Or drop the ${updatedKind.noun} file here.`;
  if (mode === "import") {
    dropText = "Or drop files or a folder here.";
  } else if (allowsFolder) {
    dropText = `Or drop the ${updatedKind.noun} file or its folder here.`;
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isDisabled}
          onClick={handleChooseFiles}
        >
          {mode === "import" ? "Choose files…" : "Choose file…"}
        </Button>
        {offersFolder ? (
          <Button
            type="button"
            variant="outline"
            disabled={isDisabled}
            onClick={handleChooseFolder}
          >
            Choose folder…
          </Button>
        ) : null}
      </div>
      <input
        ref={filesRef}
        type="file"
        aria-label={
          mode === "import" ? "Files to import" : `${updatedKind.label} file`
        }
        accept={fileTypes}
        multiple={mode === "import"}
        hidden
        onChange={handleFilesChange}
      />
      {offersFolder ? (
        <input
          ref={folderRef}
          type="file"
          aria-label={
            mode === "import"
              ? "Folder to import"
              : `${updatedKind.label} folder`
          }
          // React does not know `webkitdirectory`, so it is passed as a plain attribute.
          {...{ webkitdirectory: "" }}
          hidden
          onChange={handleFolderChange}
        />
      ) : null}
      <div
        data-drop-zone=""
        data-over={isOver ? "" : undefined}
        className="rounded-md border border-dashed p-4 text-center text-sm text-muted-foreground data-over:border-primary data-over:bg-muted"
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {dropText}
      </div>
    </div>
  );
}
