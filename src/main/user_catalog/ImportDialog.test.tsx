import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  buildDialogFixture,
  buildPickedFile,
  pickWithInput,
  pressEscape,
  renderCatalogDialog,
  SHOWN_ID,
  writeTestMosaic,
} from "../../test/user_catalog_dialogs.tsx";
import type { DialogFixture } from "../../test/user_catalog_dialogs.tsx";
import type { UserCatalogEntry } from "../../lib/user_catalog/index.ts";
import { readUserCatalogSnapshot } from "./user_catalog_store.ts";

const IMPORT = { kind: "catalogImport" } as const;
const NOBEL_TEXT = writeTestMosaic("Nobel map", "https://tiles.example.net/a/");
const POETS_TEXT = writeTestMosaic("Poets", "https://tiles.example.net/b/");

const STORED_NOBEL: UserCatalogEntry = {
  kind: "mosaic",
  address: "teselarium-browser:///r1/nobel_map.yaml",
  place: "browser",
  root: "r1",
  provenance: {
    folder: "my-mosaics",
    path: "nobel_map.yaml",
    addedAt: "2026-11-20T10:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: "2026-11-20T10:00:00.000Z",
};

function findReviewRow(path: string): HTMLElement {
  const list = screen.getByRole("list", { name: "Picked files" });
  for (const item of within(list).getAllByRole("listitem")) {
    if (item.querySelector("code")?.textContent === path) {
      return item;
    }
  }
  throw new Error(`Expected a review row for "${path}"`);
}

async function waitForReview(): Promise<void> {
  await screen.findByRole("list", { name: "Picked files" });
}

function readImportButton(): HTMLButtonElement {
  return screen.getByRole("button", { name: "Import" });
}

describe("ImportDialog", function describeImportDialog(): void {
  it("shows the pickers and the drop zone", async function showsPickers(): Promise<void> {
    const fixture = await buildDialogFixture();

    const dialog = renderCatalogDialog(fixture, IMPORT);

    expect(dialog.open).toBe(true);
    expect(screen.getByRole("heading", { name: "Import" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Choose files…" })).toBeEnabled();
    expect(
      screen.getByRole("button", { name: "Choose folder…" }),
    ).toBeEnabled();
    expect(dialog.querySelector("[data-drop-zone]")).not.toBeNull();
    expect(readImportButton()).toBeDisabled();
  });

  it("Folder with other files", async function picksFolder(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile(
        "nobel_map.yaml",
        NOBEL_TEXT,
        "my-mosaics/nobel_map.yaml",
      ),
      buildPickedFile("notes.txt", "Notes", "my-mosaics/notes.txt"),
      buildPickedFile("cover.png", "PNG", "my-mosaics/cover.png"),
    ]);
    await waitForReview();

    const list = screen.getByRole("list", { name: "Picked files" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(1);
    expect(findReviewRow("nobel_map.yaml")).toHaveTextContent("New");
    expect(screen.getByText("2 other files were ignored.")).toBeInTheDocument();
  });

  it("Kinds in one folder", async function showsEveryKind(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);
    const collectionText = [
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      '    - path: "./tiles/a.md"',
      '    - path: "./tiles/b.md"',
      "",
    ].join("\n");

    pickWithInput("Folder to import", [
      buildPickedFile("nobel_map.yaml", NOBEL_TEXT, "mixed/nobel_map.yaml"),
      buildPickedFile(
        "collection.yaml",
        collectionText,
        "mixed/laureates/collection.yaml",
      ),
      buildPickedFile("a.md", "# A\n", "mixed/laureates/tiles/a.md"),
      buildPickedFile(
        "b.md",
        "---\ntitle: [\n---\n",
        "mixed/laureates/tiles/b.md",
      ),
      buildPickedFile("notes.md", "# Notes\n", "mixed/notes.md"),
      buildPickedFile(
        "mod_conf.yaml",
        'mod:\n  title: "My mod"\n',
        "mixed/my_mod/mod_conf.yaml",
      ),
      buildPickedFile("README.md", "# My mod\n", "mixed/my_mod/README.md"),
    ]);
    await waitForReview();

    const list = screen.getByRole("list", { name: "Picked files" });
    const rows = list.querySelectorAll(":scope > li");
    expect(rows).toHaveLength(4);
    expect(findReviewRow("nobel_map.yaml")).toHaveTextContent("MosaicNew");
    const collection = findReviewRow("laureates/collection.yaml");
    expect(collection).toHaveTextContent("CollectionNew");
    expect(collection).toHaveTextContent("Lists 2 tiles: 1 new, 1 not a tile.");
    const tiles = within(collection).getByRole("list", {
      name: "Tiles of laureates/collection.yaml",
    });
    expect(tiles).toHaveTextContent("laureates/tiles/b.mdTileNot a tile");
    expect(findReviewRow("notes.md")).toHaveTextContent("TileNew");
    const mod = findReviewRow("my_mod/mod_conf.yaml");
    expect(mod).toHaveTextContent("ModNot a mod");
    expect(mod).toHaveTextContent('"version" must be a non-empty string');
    expect(
      within(mod).getByRole("checkbox", {
        name: "Import my_mod/mod_conf.yaml",
      }),
    ).toBeDisabled();

    fireEvent.click(readImportButton());

    await waitFor(function expectEveryKindStored(): void {
      const kinds: string[] = [];
      for (const entry of readUserCatalogSnapshot(fixture.store).entries) {
        kinds.push(`${entry.kind} ${entry.provenance.path ?? ""}`);
      }
      expect(kinds).toEqual([
        "mosaic nobel_map.yaml",
        "collection laureates/collection.yaml",
        "tile laureates/tiles/a.md",
        "tile notes.md",
      ]);
    });
  });

  it("Folder with a mod and its mosaic", async function importsModAndMosaic(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);
    const modText = [
      "mod:",
      '  title: "My mod"',
      '  version: "1.0.0"',
      '  entrypoint: "./main.js"',
      '  test_path: "./test.js"',
      "",
    ].join("\n");
    const mosaicText = 'mosaic:\n  title: "Nobel map"\n  mod: "./my_mod"\n';

    pickWithInput("Folder to import", [
      buildPickedFile("mod_conf.yaml", modText, "mixed/my_mod/mod_conf.yaml"),
      buildPickedFile(
        "main.js",
        "export default function mount() {}\n",
        "mixed/my_mod/main.js",
      ),
      buildPickedFile("icon.svg", "<svg></svg>", "mixed/my_mod/icon.svg"),
      buildPickedFile("README.md", "# My mod\n", "mixed/my_mod/README.md"),
      buildPickedFile("nobel_map.yaml", mosaicText, "mixed/nobel_map.yaml"),
    ]);
    await waitForReview();

    const list = screen.getByRole("list", { name: "Picked files" });
    expect(list.querySelectorAll(":scope > li")).toHaveLength(2);
    const mod = findReviewRow("my_mod/mod_conf.yaml");
    expect(mod).toHaveTextContent("ModNew");
    expect(mod).toHaveTextContent("My mod");
    expect(mod).toHaveTextContent("Brings 2 files.");
    expect(mod).toHaveTextContent(
      '"./test.js" is not in this browser, so its tests will not run until it is',
    );
    const mosaic = findReviewRow("nobel_map.yaml");
    expect(mosaic).toHaveTextContent("MosaicNew");
    expect(mosaic).not.toHaveTextContent("is not in this browser");
    expect(screen.queryByText(/ignored/)).toBeNull();

    fireEvent.click(readImportButton());

    await waitFor(function expectModAndMosaicStored(): void {
      const kinds: string[] = [];
      for (const entry of readUserCatalogSnapshot(fixture.store).entries) {
        kinds.push(`${entry.kind} ${entry.provenance.path ?? ""}`);
      }
      expect(kinds).toEqual([
        "mod my_mod/mod_conf.yaml",
        "mosaic nobel_map.yaml",
      ]);
    });
    const [modEntry] = readUserCatalogSnapshot(fixture.store).entries;
    expect(modEntry.files).toHaveLength(2);
    expect(await fixture.database.readText(modEntry.files?.[0] ?? "")).toBe(
      "export default function mount() {}\n",
    );
  });

  it("Picked again after a change", async function showsStatuses(): Promise<void> {
    const fixture = await buildDialogFixture(
      [STORED_NOBEL],
      new Map([[STORED_NOBEL.address, NOBEL_TEXT]]),
    );
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile(
        "nobel_map.yaml",
        POETS_TEXT,
        "my-mosaics/nobel_map.yaml",
      ),
      buildPickedFile("poets.yaml", POETS_TEXT, "my-mosaics/poets.yaml"),
      buildPickedFile("broken.yaml", "mosaic: {}\n", "my-mosaics/broken.yaml"),
    ]);
    await waitForReview();

    const changed = findReviewRow("nobel_map.yaml");
    const added = findReviewRow("poets.yaml");
    const broken = findReviewRow("broken.yaml");
    expect(within(changed).getByText("Changed")).toHaveAttribute(
      "data-variant",
      "warning",
    );
    expect(within(added).getByText("New")).toHaveAttribute(
      "data-variant",
      "success",
    );
    expect(within(broken).getByText("Not a mosaic")).toHaveAttribute(
      "data-variant",
      "destructive",
    );
    expect(broken).toHaveTextContent('"title" must be a non-empty string');
    expect(within(broken).getByRole("checkbox")).toBeDisabled();
    expect(within(changed).getByRole("checkbox")).toBeChecked();
  });

  it("File deleted from the folder", async function showsMissing(): Promise<void> {
    const fixture = await buildDialogFixture(
      [STORED_NOBEL],
      new Map([[STORED_NOBEL.address, NOBEL_TEXT]]),
    );
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile("poets.yaml", POETS_TEXT, "my-mosaics/poets.yaml"),
    ]);
    await waitForReview();

    const missing = findReviewRow("nobel_map.yaml");
    expect(within(missing).getByText("Not in the folder")).toHaveAttribute(
      "data-variant",
      "outline",
    );
    expect(within(missing).getByRole("checkbox")).not.toBeChecked();
  });

  it("disables Import with nothing checked", async function disablesImport(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);
    pickWithInput("Files to import", [
      buildPickedFile("nobel_map.yaml", NOBEL_TEXT),
    ]);
    await waitForReview();
    expect(readImportButton()).toBeEnabled();

    fireEvent.click(
      screen.getByRole("checkbox", { name: "Import nobel_map.yaml" }),
    );

    expect(readImportButton()).toBeDisabled();
  });

  it("Applied", async function appliesImport(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);
    pickWithInput("Files to import", [
      buildPickedFile("nobel_map.yaml", NOBEL_TEXT),
      buildPickedFile("poets.yaml", POETS_TEXT),
    ]);
    await waitForReview();

    fireEvent.click(readImportButton());

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const entries = readUserCatalogSnapshot(fixture.store).entries;
    expect(entries).toHaveLength(2);
    expect(entries[0].provenance).toMatchObject({
      folder: null,
      path: "nobel_map.yaml",
    });
    expect(await fixture.database.readText(entries[0].address)).toBe(
      NOBEL_TEXT,
    );
  });

  it("Collection with covers and a missing cover", async function showsMedia(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);
    const collectionText = [
      "collection:",
      '  title: "Laureates"',
      "  tiles:",
      '    - path: "./tiles/han_kang.md"',
      '    - path: "./tiles/fosse.md"',
      '    - path: "./tiles/ernaux.md"',
      "",
    ].join("\n");

    pickWithInput("Folder to import", [
      buildPickedFile(
        "collection.yaml",
        collectionText,
        "laureates/collection.yaml",
      ),
      buildPickedFile(
        "han_kang.md",
        '---\ncover: "./covers/han_kang.jpg"\n---\n',
        "laureates/tiles/han_kang.md",
      ),
      buildPickedFile(
        "fosse.md",
        '---\ncover: "./covers/fosse.jpg"\n---\n',
        "laureates/tiles/fosse.md",
      ),
      buildPickedFile(
        "ernaux.md",
        '---\ncover: "./covers/ernaux.jpg"\n---\n',
        "laureates/tiles/ernaux.md",
      ),
      buildPickedFile(
        "han_kang.jpg",
        "JPEG",
        "laureates/tiles/covers/han_kang.jpg",
      ),
      buildPickedFile("fosse.jpg", "JPEG", "laureates/tiles/covers/fosse.jpg"),
    ]);
    await waitForReview();

    const collection = findReviewRow("collection.yaml");
    expect(collection).toHaveTextContent(
      "Lists 3 tiles and 2 media files: 3 new.",
    );
    expect(collection).toHaveTextContent(
      '"./covers/ernaux.jpg" is not in this browser, so it will not show',
    );
    expect(screen.queryByText(/other files? w(as|ere) ignored/)).toBeNull();
    expect(readImportButton()).toBeEnabled();

    fireEvent.click(readImportButton());

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const tile = readUserCatalogSnapshot(fixture.store).entries[1];
    const coverAddress = new URL("./covers/han_kang.jpg", tile.address).href;
    expect(await fixture.database.readBlob(coverAddress)).toMatchObject({
      type: "image/jpeg",
    });
  });

  it("Cover kept for its tile", async function showsLooseTileMedia(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile("a.md", '---\ncover: "./cover.png"\n---\n', "notes/a.md"),
      buildPickedFile("cover.png", "PNG", "notes/cover.png"),
    ]);
    await waitForReview();

    expect(findReviewRow("a.md")).toHaveTextContent("Brings 1 media file.");
    expect(screen.queryByText(/other files? w(as|ere) ignored/)).toBeNull();
  });

  it("Cancelled", async function answersCancel(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, IMPORT);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, false);
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
  });

  it("Escape answers false", async function answersEscape(): Promise<void> {
    const fixture = await buildDialogFixture();
    const dialog = renderCatalogDialog(fixture, IMPORT);

    const cancelEvent = pressEscape(dialog);

    expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, false);
    expect(cancelEvent.defaultPrevented).toBe(true);
  });

  it("Store refused", async function showsRefusedStore(): Promise<void> {
    const fixture = await buildDialogFixture([], new Map(), null);
    renderCatalogDialog(fixture, IMPORT);

    expect(screen.getByRole("alert")).toHaveTextContent(
      "This browser does not let the app store files",
    );
    expect(
      screen.getByRole("button", { name: "Choose files…" }),
    ).toBeDisabled();
    expect(readImportButton()).toBeDisabled();
  });

  it("Edited here, file untouched", async function showsChangedHere(): Promise<void> {
    const fixture = await buildEditedFixture();
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile(
        "nobel_map.yaml",
        NOBEL_TEXT,
        "my-mosaics/nobel_map.yaml",
      ),
    ]);
    await waitForReview();

    const row = findReviewRow("nobel_map.yaml");
    expect(within(row).getByText("Changed here only")).toHaveAttribute(
      "data-variant",
      "outline",
    );
    expect(within(row).getByRole("checkbox")).toBeDisabled();
    expect(readImportButton()).toBeDisabled();
  });

  it("Edited on both sides", async function choosesConflict(): Promise<void> {
    const fixture = await buildEditedFixture();
    renderCatalogDialog(fixture, IMPORT);

    pickWithInput("Folder to import", [
      buildPickedFile(
        "nobel_map.yaml",
        POETS_TEXT,
        "my-mosaics/nobel_map.yaml",
      ),
    ]);
    await waitForReview();

    const row = findReviewRow("nobel_map.yaml");
    expect(
      within(row).getByText("Changed here and in the file"),
    ).toHaveAttribute("data-variant", "warning");
    const choices = within(row).getAllByRole("radio");
    expect(choices.map(readLabel)).toEqual([
      "Keep mine",
      "Take the file",
      "Keep both",
    ]);
    for (const choice of choices) {
      expect(choice).not.toBeChecked();
    }
    expect(readImportButton()).toBeDisabled();

    fireEvent.click(within(row).getByRole("radio", { name: "Keep both" }));
    expect(readImportButton()).toBeEnabled();
    fireEvent.click(readImportButton());

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const entries = readUserCatalogSnapshot(fixture.store).entries;
    expect(entries).toHaveLength(2);
    expect(entries[1].provenance.path).toBe("nobel_map (from file).yaml");
    expect(await fixture.database.readText(STORED_NOBEL.address)).toBe(
      EDITED_TEXT,
    );
  });
});

const EDITED_TEXT = writeTestMosaic(
  "Nobel map, mine",
  "https://tiles.example.net/a/",
);

/** The stored Nobel map, edited here after its import: its synced version keeps the imported text. */
async function buildEditedFixture(): Promise<DialogFixture> {
  const edited: UserCatalogEntry = {
    ...STORED_NOBEL,
    provenance: { ...STORED_NOBEL.provenance, changedSinceExport: true },
  };
  const fixture = await buildDialogFixture(
    [edited],
    new Map([[STORED_NOBEL.address, EDITED_TEXT]]),
  );
  await fixture.database.apply({
    putFiles: [],
    putEntries: [],
    putVersions: [
      {
        address: STORED_NOBEL.address,
        savedAt: STORED_NOBEL.syncedAt as string,
        kind: "imported",
        text: NOBEL_TEXT,
      },
    ],
    deleteAddresses: [],
  });
  return fixture;
}

function readLabel(element: HTMLElement): string {
  return element.closest("label")?.textContent ?? "";
}
