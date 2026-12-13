import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { strFromU8, unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { testTexts } from "../../test/test_files.ts";
import { BOOKS_MOSAIC_SOURCE } from "../../test/fixture_mods.ts";
import {
  buildDialogFixture,
  buildPickedFile,
  pickWithInput,
  renderCatalogDialog,
  SHOWN_ID,
  writeTestMosaic,
} from "../../test/user_catalog_dialogs.tsx";
import type { DialogFixture } from "../../test/user_catalog_dialogs.tsx";
import type { UserCatalogEntry } from "../../lib/user_catalog/index.ts";
import { readUserCatalogSnapshot } from "./user_catalog_store.ts";

const NOBEL_TEXT = writeTestMosaic("Nobel map", "https://tiles.example.net/a/");
const CHANGED_TEXT = writeTestMosaic(
  "Nobel map 2",
  "https://tiles.example.net/a/",
);
const REMOTE_ADDRESS = "https://mosaics.example.net/maps/laureates.yml";

const STORED_ENTRY: UserCatalogEntry = {
  kind: "mosaic",
  address: "teselarium-browser:///r1/maps/nobel_map.yaml",
  place: "browser",
  root: "r1",
  provenance: {
    folder: "my-mosaics",
    path: "maps/nobel_map.yaml",
    addedAt: "2026-11-20T10:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: "2026-11-20T10:00:00.000Z",
};

const REMOTE_ENTRY: UserCatalogEntry = {
  kind: "mosaic",
  address: REMOTE_ADDRESS,
  place: "remote",
  root: null,
  provenance: {
    folder: null,
    path: null,
    addedAt: "2026-11-20T11:00:00.000Z",
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: null,
};

const LAUREATES_ADDRESS = "teselarium-browser:///r2/laureates/collection.yaml";
const HAN_KANG_ADDRESS = "teselarium-browser:///r2/laureates/tiles/han_kang.md";
const HAN_KANG_TEXT = '---\ntitle: "Han Kang"\n---\n\nHan Kang\n';
const LAUREATES_TEXT = [
  "collection:",
  '  title: "Laureates"',
  "  tiles:",
  '    - path: "./tiles/han_kang.md"',
  '    - url: "https://tiles.example.net/b.md"',
  "",
].join("\n");

function buildLaureatesEntry(
  kind: UserCatalogEntry["kind"],
  address: string,
): UserCatalogEntry {
  const entry: UserCatalogEntry = {
    ...STORED_ENTRY,
    kind,
    address,
    root: "r2",
    provenance: {
      ...STORED_ENTRY.provenance,
      folder: "nobel",
      path: address.slice("teselarium-browser:///r2/".length),
    },
  };
  return entry;
}

/** A user catalog with the stored collection "Laureates" and the tile it lists. */
function buildLaureatesFixture(): Promise<DialogFixture> {
  return buildDialogFixture(
    [
      buildLaureatesEntry("collection", LAUREATES_ADDRESS),
      buildLaureatesEntry("tile", HAN_KANG_ADDRESS),
    ],
    new Map([
      [LAUREATES_ADDRESS, LAUREATES_TEXT],
      [HAN_KANG_ADDRESS, HAN_KANG_TEXT],
    ]),
  );
}

function buildStoredFixture(): Promise<DialogFixture> {
  return buildDialogFixture(
    [STORED_ENTRY, REMOTE_ENTRY],
    new Map([[STORED_ENTRY.address, NOBEL_TEXT]]),
  );
}

function typeAddress(address: string): void {
  fireEvent.change(screen.getByLabelText("Address"), {
    target: { value: address },
  });
}

function recordFetch(
  served: typeof fetch,
  requested: string[],
  input: RequestInfo | URL,
  init?: RequestInit,
): Promise<Response> {
  requested.push(String(input instanceof Request ? input.url : input));
  return served(input, init);
}

/** Records each address the fixture's stage fetches in `requested`. */
function recordRequests(fixture: DialogFixture, requested: string[]): void {
  const fetchOptions = fixture.store.stage.fetchOptions;
  const served = fetchOptions.fetch ?? fetch;
  fetchOptions.fetch = recordFetch.bind(undefined, served, requested);
}

afterEach(function clearTexts(): void {
  testTexts.clear();
});

describe("UpdateDialog", function describeUpdateDialog(): void {
  it("Update from a file", async function updatesFromFile(): Promise<void> {
    const fixture = await buildStoredFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogUpdate",
      address: STORED_ENTRY.address,
    });
    expect(
      screen.getByRole("heading", { name: "Update a mosaic" }),
    ).toBeInTheDocument();

    pickWithInput("Mosaic file", [
      buildPickedFile("nobel_map (2).yaml", CHANGED_TEXT),
    ]);
    const list = await screen.findByRole("list", { name: "Picked files" });
    expect(within(list).getByText("Changed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Update" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(await fixture.database.readText(STORED_ENTRY.address)).toBe(
      CHANGED_TEXT,
    );
    const [entry] = readUserCatalogSnapshot(fixture.store).entries;
    expect(entry.address).toBe(STORED_ENTRY.address);
    expect(entry.provenance.addedAt).toBe(STORED_ENTRY.provenance.addedAt);
    expect(entry.provenance.updatedAt).not.toBeNull();
  });

  it("Unchanged file", async function disablesUnchanged(): Promise<void> {
    const fixture = await buildStoredFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogUpdate",
      address: STORED_ENTRY.address,
    });

    pickWithInput("Mosaic file", [buildPickedFile("copy.yaml", NOBEL_TEXT)]);
    const list = await screen.findByRole("list", { name: "Picked files" });

    expect(within(list).getByText("Unchanged")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Update" })).toBeDisabled();
  });
});

const MOD_ADDRESS = "teselarium-browser:///r3/my_mod/mod_conf.yaml";
const MOD_MAIN_ADDRESS = "teselarium-browser:///r3/my_mod/main.js";
const MOD_TEXT =
  'mod:\n  title: "My mod"\n  version: "1.0.0"\n  entrypoint: "./main.js"\n';

/** A user catalog with the stored mod "My mod" and its entrypoint. */
function buildModFixture(): Promise<DialogFixture> {
  const mod: UserCatalogEntry = {
    ...STORED_ENTRY,
    kind: "mod",
    address: MOD_ADDRESS,
    root: "r3",
    provenance: {
      ...STORED_ENTRY.provenance,
      folder: "mods",
      path: "my_mod/mod_conf.yaml",
    },
    files: [MOD_MAIN_ADDRESS],
  };
  return buildDialogFixture(
    [mod],
    new Map([
      [MOD_ADDRESS, MOD_TEXT],
      [MOD_MAIN_ADDRESS, "export default function mount() {}\n"],
    ]),
  );
}

describe("UpdateDialog of a mod", function describeUpdateMod(): void {
  it("Update a mod from its folder", async function updatesModFolder(): Promise<void> {
    const fixture = await buildModFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogUpdate",
      address: MOD_ADDRESS,
    });
    expect(
      screen.getByRole("heading", { name: "Update a mod" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Choose folder…" }),
    ).toBeEnabled();
    const changedCode = "export default function mount() { /* v2 */ }\n";

    pickWithInput("Mod folder", [
      buildPickedFile("mod_conf.yaml", MOD_TEXT, "my_mod/mod_conf.yaml"),
      buildPickedFile("main.js", changedCode, "my_mod/main.js"),
    ]);
    const list = await screen.findByRole("list", { name: "Picked files" });
    expect(within(list).getByText("Changed")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Update" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(await fixture.database.readText(MOD_MAIN_ADDRESS)).toBe(changedCode);
  });

  it("offers no folder for a mosaic", async function offersFileOnly(): Promise<void> {
    const fixture = await buildStoredFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogUpdate",
      address: STORED_ENTRY.address,
    });

    expect(screen.queryByRole("button", { name: "Choose folder…" })).toBeNull();
  });
});

describe("UpdateDialog over local edits", function describeUpdateOverEdits(): void {
  it("Update over local edits", async function warnsAboutLocalEdits(): Promise<void> {
    const edited: UserCatalogEntry = {
      ...STORED_ENTRY,
      provenance: { ...STORED_ENTRY.provenance, changedSinceExport: true },
    };
    const fixture = await buildDialogFixture(
      [edited],
      new Map([[STORED_ENTRY.address, NOBEL_TEXT]]),
    );
    renderCatalogDialog(fixture, {
      kind: "catalogUpdate",
      address: STORED_ENTRY.address,
    });

    pickWithInput("Mosaic file", [
      buildPickedFile("nobel_map (2).yaml", CHANGED_TEXT),
    ]);
    await screen.findByRole("list", { name: "Picked files" });

    expect(
      screen.getByText(
        "The changes made here since the last export are replaced. They stay in the history.",
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Update" }));
    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const versions = await fixture.database.readVersions(STORED_ENTRY.address);
    expect(versions[1].text).toBe(NOBEL_TEXT);
  });
});

describe("AddMosaicDialog", function describeAddMosaicDialog(): void {
  it("Added", async function addsRemoteMosaic(): Promise<void> {
    testTexts.set(
      REMOTE_ADDRESS,
      writeTestMosaic("Laureates", "https://a.example/"),
    );
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });
    expect(
      screen.getByRole("heading", { name: "Add by URL" }),
    ).toBeInTheDocument();

    typeAddress(REMOTE_ADDRESS);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      expect.objectContaining({
        address: REMOTE_ADDRESS,
        place: "remote",
        provenance: expect.objectContaining({ folder: null, path: null }),
      }),
    ]);
  });

  it("Add with a suggested address", async function fillsSuggestion(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogAdd",
      suggested: REMOTE_ADDRESS,
    });

    expect(screen.getByLabelText("Address")).toHaveValue(REMOTE_ADDRESS);
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
  });

  it("Already listed", async function refusesListed(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(BOOKS_MOSAIC_SOURCE);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The catalog already lists this mosaic.",
    );
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
    expect(fixture.onAnswer).not.toHaveBeenCalled();
  });

  it("Missing file", async function showsNotFound(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(REMOTE_ADDRESS);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(REMOTE_ADDRESS);
    expect(alert).toHaveTextContent("404");
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
  });

  it("Collection added", async function addsRemoteCollection(): Promise<void> {
    const collectionAddress =
      "https://tiles.example.net/laureates/collection.yaml";
    testTexts.set(
      collectionAddress,
      'collection:\n  title: "Laureates"\n  tiles:\n    - path: "./a.md"\n',
    );
    const requested: string[] = [];
    const fixture = await buildDialogFixture();
    recordRequests(fixture, requested);
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(collectionAddress);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      expect.objectContaining({
        kind: "collection",
        address: collectionAddress,
        place: "remote",
      }),
    ]);
    expect(requested).toContain(collectionAddress);
    expect(requested).not.toContain("https://tiles.example.net/laureates/a.md");
  });

  it("Tile added", async function addsRemoteTile(): Promise<void> {
    const tileAddress = "https://tiles.example.net/laureates/han_kang.md";
    testTexts.set(tileAddress, '---\ntitle: "Han Kang"\n---\n');
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(tileAddress);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      expect.objectContaining({ kind: "tile", address: tileAddress }),
    ]);
  });

  it("Mod added", async function addsRemoteMod(): Promise<void> {
    const modAddress = "https://mods.example.net/clock/mod_conf.yaml";
    testTexts.set(
      modAddress,
      'mod:\n  title: "Clock"\n  version: "1.0.0"\n  entrypoint: "./main.js"\n',
    );
    const fixture = await buildDialogFixture();
    const requested: string[] = [];
    recordRequests(fixture, requested);
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(modAddress);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      expect.objectContaining({
        kind: "mod",
        address: modAddress,
        place: "remote",
      }),
    ]);
    expect(requested).not.toContain("https://mods.example.net/clock/main.js");
  });

  it("refuses a mod file the mod loader refuses", async function refusesInvalidMod(): Promise<void> {
    const modAddress = "https://mods.example.net/my_mod/mod_conf.yaml";
    testTexts.set(modAddress, 'mod:\n  title: "My mod"\n');
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(modAddress);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      '"version" must be a non-empty string',
    );
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
  });

  it("refuses a file of no kind", async function refusesNoKind(): Promise<void> {
    const address = "https://example.net/settings.yaml";
    testTexts.set(address, "theme: dark\n");
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress(address);
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "is not a mod, a mosaic, a tile collection or a tile",
    );
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([]);
  });

  it("Wrong scheme", async function refusesScheme(): Promise<void> {
    const fixture = await buildDialogFixture();
    renderCatalogDialog(fixture, { kind: "catalogAdd", suggested: null });

    typeAddress("ftp://mosaics.example.net/maps/laureates.yml");
    fireEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The address must start with http:// or https://.",
    );
  });
});

describe("RemoveMosaicDialog", function describeRemoveMosaicDialog(): void {
  it("Stored entry removed", async function removesStored(): Promise<void> {
    const fixture = await buildStoredFixture();
    const dialog = renderCatalogDialog(fixture, {
      kind: "catalogRemove",
      address: STORED_ENTRY.address,
    });

    await waitFor(function namesTitle(): void {
      expect(dialog).toHaveTextContent(
        'Remove "Nobel map" from your catalog? Its file is deleted from this browser.',
      );
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      REMOTE_ENTRY,
    ]);
    expect(await fixture.database.readText(STORED_ENTRY.address)).toBeNull();
  });

  it("says that a remote mosaic stays on its site", async function namesRemote(): Promise<void> {
    testTexts.set(
      REMOTE_ADDRESS,
      writeTestMosaic("Laureates", "https://a.example/"),
    );
    const fixture = await buildStoredFixture();
    const dialog = renderCatalogDialog(fixture, {
      kind: "catalogRemove",
      address: REMOTE_ADDRESS,
    });

    await waitFor(function namesTitle(): void {
      expect(dialog).toHaveTextContent(
        'Remove "Laureates" from your catalog? The mosaic stays on its site.',
      );
    });
  });

  it("Tile of a collection", async function namesTileCollections(): Promise<void> {
    const fixture = await buildLaureatesFixture();
    const dialog = renderCatalogDialog(fixture, {
      kind: "catalogRemove",
      address: HAN_KANG_ADDRESS,
    });

    expect(
      screen.getByRole("heading", { name: "Remove a tile" }),
    ).toBeInTheDocument();
    await waitFor(function namesCollection(): void {
      expect(dialog).toHaveTextContent(
        'Remove "Han Kang" from your catalog? Its file is deleted from this browser. "Laureates" lists it, and will report it missing.',
      );
    });
  });

  it("Collection removed", async function keepsCollectionTiles(): Promise<void> {
    const fixture = await buildLaureatesFixture();
    const dialog = renderCatalogDialog(fixture, {
      kind: "catalogRemove",
      address: LAUREATES_ADDRESS,
    });

    await waitFor(function namesTitle(): void {
      expect(dialog).toHaveTextContent('Remove "Laureates" from your catalog?');
    });
    fireEvent.click(screen.getByRole("button", { name: "Remove" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(readUserCatalogSnapshot(fixture.store).entries).toEqual([
      buildLaureatesEntry("tile", HAN_KANG_ADDRESS),
    ]);
    expect(await fixture.database.readText(HAN_KANG_ADDRESS)).toBe(
      HAN_KANG_TEXT,
    );
  });

  it("Cancelled", async function keepsEntry(): Promise<void> {
    const fixture = await buildStoredFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogRemove",
      address: STORED_ENTRY.address,
    });

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, false);
    expect(readUserCatalogSnapshot(fixture.store).entries).toHaveLength(2);
  });
});

describe("ExportMosaicDialog", function describeExportMosaicDialog(): void {
  beforeEach(function stubDownloads(): void {
    URL.createObjectURL = vi
      .fn<(blob: Blob) => string>()
      .mockReturnValue("blob:https://example.org/1");
    URL.revokeObjectURL = vi.fn<(url: string) => void>();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);
  });

  afterEach(function restoreDownloads(): void {
    vi.restoreAllMocks();
  });

  it("Exported", async function exportsStoredFile(): Promise<void> {
    const fixture = await buildStoredFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogExport",
      address: STORED_ENTRY.address,
    });

    const saveButton = await screen.findByRole("button", { name: "Save" });
    expect(document.querySelector("dialog")).toHaveTextContent(
      "wants to save a file:nobel_map.yaml",
    );
    fireEvent.click(saveButton);

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/yaml");
    expect(await blob.text()).toBe(NOBEL_TEXT);
  });

  it("Tile exported", async function exportsTile(): Promise<void> {
    const fixture = await buildLaureatesFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogExport",
      address: HAN_KANG_ADDRESS,
    });

    const saveButton = await screen.findByRole("button", { name: "Save" });
    expect(document.querySelector("dialog")).toHaveTextContent(
      "wants to save a file:han_kang.md",
    );
    fireEvent.click(saveButton);

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(blob.type).toBe("text/markdown");
    expect(await blob.text()).toBe(HAN_KANG_TEXT);
  });

  it("Collection with stored and remote tiles", async function exportsCollection(): Promise<void> {
    const fixture = await buildLaureatesFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogExport",
      address: LAUREATES_ADDRESS,
    });

    const saveButton = await screen.findByRole("button", { name: "Save" });
    expect(document.querySelector("dialog")).toHaveTextContent(
      "wants to save a file:laureates.zip",
    );
    fireEvent.click(saveButton);

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0][0] as Blob;
    expect(blob.type).toBe("application/zip");
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(Object.keys(files).sort()).toEqual([
      "collection.yaml",
      "tiles/han_kang.md",
    ]);
    expect(strFromU8(files["collection.yaml"])).toBe(LAUREATES_TEXT);
  });

  it("Saved, then exported", async function syncsExportedEntry(): Promise<void> {
    const edited: UserCatalogEntry = {
      ...STORED_ENTRY,
      provenance: { ...STORED_ENTRY.provenance, changedSinceExport: true },
    };
    const fixture = await buildDialogFixture(
      [edited],
      new Map([[STORED_ENTRY.address, NOBEL_TEXT]]),
    );
    renderCatalogDialog(fixture, {
      kind: "catalogExport",
      address: STORED_ENTRY.address,
    });

    fireEvent.click(await screen.findByRole("button", { name: "Save" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    const [entry] = readUserCatalogSnapshot(fixture.store).entries;
    expect(entry.provenance.changedSinceExport).toBe(false);
    expect(entry.syncedAt).toBe(STORED_ENTRY.syncedAt);
  });
});
