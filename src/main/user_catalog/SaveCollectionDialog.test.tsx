import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  buildDialogFixture,
  renderCatalogDialog,
  SHOWN_ID,
} from "../../test/user_catalog_dialogs.tsx";
import type { DialogFixture } from "../../test/user_catalog_dialogs.tsx";
import type { UserCatalogEntry } from "../../lib/user_catalog/index.ts";
import { readUserCatalogSnapshot } from "./user_catalog_store.ts";

const ADDRESS = "teselarium-browser:///r1/laureates/collection.yaml";
const TILES = "teselarium-browser:///r1/laureates/tiles/";
const IMPORT_TIME = "2026-11-20T10:00:00.000Z";

/** Builds a collection file whose tiles are the stored tiles of these file names. */
function writeCollection(title: string | null, names: string[]): string {
  const lines = ["collection:"];
  if (title !== null) {
    lines.push(`  title: "${title}"`);
  }
  lines.push("  tiles:");
  for (const name of names) {
    lines.push(`    - path: "./tiles/${name}.md"`);
  }
  const text = `${lines.join("\n")}\n`;
  return text;
}

function writeTile(title: string): string {
  const tile = `---\ntitle: "${title}"\n---\n\n${title}.\n`;
  return tile;
}

const IMPORTED_TEXT = writeCollection("Laureates", ["boye", "han"]);

const ENTRY: UserCatalogEntry = {
  kind: "collection",
  address: ADDRESS,
  place: "browser",
  root: "r1",
  provenance: {
    folder: "laureates",
    path: "collection.yaml",
    addedAt: IMPORT_TIME,
    updatedAt: null,
    changedSinceExport: false,
    copiedFrom: null,
  },
  syncedAt: IMPORT_TIME,
};

function buildCollectionFixture(): Promise<DialogFixture> {
  return buildDialogFixture(
    [ENTRY],
    new Map([
      [ADDRESS, IMPORTED_TEXT],
      [`${TILES}boye.md`, writeTile("Karin Boye")],
      [`${TILES}han.md`, writeTile("Han Kang")],
      [`${TILES}ernaux.md`, writeTile("Annie Ernaux")],
      [`${TILES}fosse.md`, writeTile("Jon Fosse")],
    ]),
  );
}

function readKind(version: { kind: string }): string {
  return version.kind;
}

function readTileChange(item: HTMLElement): string {
  const badge = item.querySelector("[data-variant]");
  const description = `${item.getAttribute("data-tile-change")} ${badge?.getAttribute("data-variant")} ${item.textContent}`;
  return description;
}

describe("SaveCollectionDialog", function describeSaveCollectionDialog(): void {
  it("Two tiles added", async function listsAddedTiles(): Promise<void> {
    const fixture = await buildCollectionFixture();
    const draft = writeCollection("Laureates", [
      "han",
      "boye",
      "ernaux",
      "fosse",
    ]);
    renderCatalogDialog(fixture, {
      kind: "catalogSave",
      entryKind: "collection",
      content: draft,
      address: ADDRESS,
      copiedFrom: null,
    });

    const list = await screen.findByRole("list", { name: "Changes" });

    expect(
      screen.getByRole("heading", { name: "Save collection" }),
    ).toBeInTheDocument();
    const tileItems = list.querySelectorAll<HTMLElement>(
      '[data-collection-change="tile"]',
    );
    expect(Array.from(tileItems, readTileChange)).toEqual([
      "added success AddedAnnie Ernaux",
      "added success AddedJon Fosse",
    ]);
    expect(
      within(list).getByText("The order of the tiles changed."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(
        SHOWN_ID,
        ADDRESS,
      );
    });
    expect(await fixture.database.readText(ADDRESS)).toBe(draft);
    const versions = await fixture.database.readVersions(ADDRESS);
    expect(versions.map(readKind)).toEqual(["saved", "imported"]);
    expect(await fixture.database.readText(`${TILES}fosse.md`)).toBe(
      writeTile("Jon Fosse"),
    );
  });

  it("shows a removed tile as an outline badge", async function listsRemovedTile(): Promise<void> {
    const fixture = await buildCollectionFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogSave",
      entryKind: "collection",
      content: writeCollection("Laureates", ["boye"]),
      address: ADDRESS,
      copiedFrom: null,
    });

    const list = await screen.findByRole("list", { name: "Changes" });

    const item = list.querySelector<HTMLElement>("[data-tile-change]");
    expect(item === null ? null : readTileChange(item)).toBe(
      "removed outline RemovedHan Kang",
    );
  });

  it("Draft with errors", async function refusesDraftWithErrors(): Promise<void> {
    const fixture = await buildCollectionFixture();
    renderCatalogDialog(fixture, {
      kind: "catalogSave",
      entryKind: "collection",
      content: writeCollection(null, ["boye"]),
      address: ADDRESS,
      copiedFrom: null,
    });

    const errors = await screen.findByRole("list", { name: "Errors" });

    expect(errors).toHaveTextContent('"title" must be a non-empty string');
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, false);
    expect(await fixture.database.readText(ADDRESS)).toBe(IMPORTED_TEXT);
  });

  it("saves a new collection as a file of its own root, named after its title", async function savesNewCollection(): Promise<void> {
    const fixture = await buildCollectionFixture();
    const draft = `collection:\n  title: "Favourite laureates"\n  tiles:\n    - url: "${TILES}han.md"\n`;
    renderCatalogDialog(fixture, {
      kind: "catalogSave",
      entryKind: "collection",
      content: draft,
      address: null,
      copiedFrom: null,
    });

    await screen.findByText(
      "The collection is stored in this browser as a new collection:",
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledWith(
        SHOWN_ID,
        expect.stringMatching(
          /^teselarium-browser:\/\/\/[^/]+\/favourite_laureates\.yaml$/,
        ),
      );
    });
    const entries = readUserCatalogSnapshot(fixture.store).entries;
    expect(entries[entries.length - 1].kind).toBe("collection");
  });
});

describe("HistoryDialog of a collection", function describeCollectionHistory(): void {
  it("Restore the imported collection", async function restoresImported(): Promise<void> {
    const fixture = await buildCollectionFixture();
    const edited = writeCollection("Laureates", ["boye"]);
    await fixture.database.apply({
      putFiles: [{ address: ADDRESS, text: edited }],
      putEntries: [],
      putVersions: [
        {
          address: ADDRESS,
          savedAt: "2026-11-21T10:00:00.000Z",
          kind: "saved",
          text: edited,
        },
      ],
      deleteAddresses: [],
    });
    renderCatalogDialog(fixture, { kind: "catalogHistory", address: ADDRESS });

    expect(
      await screen.findByRole("heading", { name: "History of Laureates" }),
    ).toBeInTheDocument();
    const list = await screen.findByRole("list", { name: "Versions" });
    const imported = within(list).getAllByRole("listitem")[1];
    fireEvent.click(within(imported).getByRole("button", { name: /Restore/ }));
    expect(
      await screen.findByRole("heading", { name: "Save collection" }),
    ).toBeInTheDocument();
    await screen.findByRole("list", { name: "Changes" });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(function answered(): void {
      expect(fixture.onAnswer).toHaveBeenCalledExactlyOnceWith(SHOWN_ID, true);
    });
    expect(await fixture.database.readText(ADDRESS)).toBe(IMPORTED_TEXT);
    const versions = await fixture.database.readVersions(ADDRESS);
    expect(versions[0].kind).toBe("restored");
  });
});
