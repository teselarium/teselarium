import type {
  Catalog,
  CatalogMosaicEntry,
  CatalogProvenance,
} from "../../mod_api.d.ts";
import { buildActionButton, buildActionRow } from "../../ui/actions.ts";
import { buildStatusMessage } from "../../ui/alerts.ts";
import { buildBadge } from "../../ui/badges.ts";
import { buildCardSection } from "../../ui/card_section.ts";
import { buildDataList } from "../../ui/data_list.ts";
import type { DataListEntry } from "../../ui/data_list.ts";
import { showError } from "./viewer_view.ts";
import type { ViewerView } from "./viewer_view.ts";

/** The message after a removal from the viewer. */
const REMOVED_MESSAGE = "The mosaic was removed from your catalog.";

/** The viewed mosaic's entry in the catalog when the user listed it, or `null`. */
export function findUserEntry(
  catalog: Catalog,
  source: string,
): CatalogMosaicEntry | null {
  for (const entry of catalog.mosaics) {
    if (entry.source === source && entry.listedBy === "user") {
      return entry;
    }
  }
  return null;
}

/** A time of the provenance: a `<time>` with the ISO string, shown in the reader's locale. */
function buildTime(iso: string): HTMLElement {
  const time = document.createElement("time");
  time.dateTime = iso;
  time.textContent = new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
  return time;
}

function listStoredEntries(provenance: CatalogProvenance): DataListEntry[] {
  const entries: DataListEntry[] = [];
  if (provenance.folder !== null) {
    entries.push({ term: "Folder", value: provenance.folder });
  }
  entries.push(
    {
      term: provenance.folder === null ? "File" : "Path",
      value: provenance.path ?? "",
    },
    { term: "Imported", value: buildTime(provenance.addedAt) },
    {
      term: "Updated",
      value:
        provenance.updatedAt === null
          ? "Never"
          : buildTime(provenance.updatedAt),
    },
  );
  if (provenance.copiedFrom !== null) {
    const copiedFrom = document.createElement("code");
    copiedFrom.textContent = provenance.copiedFrom;
    entries.push({ term: "Copied from", value: copiedFrom });
  }
  return entries;
}

function buildStoredDetails(entry: CatalogMosaicEntry): HTMLElement[] {
  const provenance = entry.provenance;
  if (provenance === null) {
    const noDetails = [buildDataList([])];
    return noDetails;
  }
  const details = buildDataList(listStoredEntries(provenance));
  const note = document.createElement("p");
  note.textContent =
    "It is kept only in this browser. Export it to keep a copy as a backup.";
  if (!provenance.changedSinceExport) {
    return [details, note];
  }
  const changed = document.createElement("p");
  changed.append(buildBadge("Unexported changes", "warning"));
  return [details, changed, note];
}

function buildRemoteDetails(entry: CatalogMosaicEntry): HTMLElement[] {
  const note = document.createElement("p");
  note.append("You added it by URL on ");
  if (entry.provenance !== null) {
    note.append(buildTime(entry.provenance.addedAt));
  }
  note.append(".");
  return [note];
}

/** After a removal: the status in the messages, and the section without its buttons. */
function showRemoved(view: ViewerView, isRemoved: boolean): void {
  if (!isRemoved) {
    return;
  }
  view.messages.replaceChildren(buildStatusMessage(REMOVED_MESSAGE));
  view.provenance.querySelector('[data-tes-part="actions"]')?.remove();
}

function removeMosaic(view: ViewerView): void {
  view.messages.replaceChildren();
  view.engine
    .request("userCatalog.remove", { mosaic: view.inspection.source })
    .then(showRemoved.bind(undefined, view), showError.bind(undefined, view));
}

function exportMosaic(view: ViewerView): void {
  view.messages.replaceChildren();
  view.engine
    .request("userCatalog.export", { mosaic: view.inspection.source })
    .catch(showError.bind(undefined, view));
}

/** After an update: the mosaic inspected anew, so its new title and contents show. */
function showUpdated(view: ViewerView, isUpdated: boolean): void {
  if (isUpdated) {
    void view.onUpdated();
  }
}

function showHistory(view: ViewerView): void {
  view.messages.replaceChildren();
  view.engine
    .request("userCatalog.history", { mosaic: view.inspection.source })
    .then(showUpdated.bind(undefined, view), showError.bind(undefined, view));
}

function exportFolder(view: ViewerView, folder: string): void {
  view.messages.replaceChildren();
  view.engine
    .request("userCatalog.exportFolder", { folder })
    .catch(showError.bind(undefined, view));
}

function updateMosaic(view: ViewerView): void {
  view.messages.replaceChildren();
  view.engine
    .request("userCatalog.update", { mosaic: view.inspection.source })
    .then(showUpdated.bind(undefined, view), showError.bind(undefined, view));
}

/**
 * The section's actions: "Update from file…", "Export", "History…",
 * "Export folder" when it came from a folder, and "Remove" for a stored
 * mosaic, "Remove" only for a remote one. "Remove" is destructive, the
 * others outline buttons.
 */
function buildProvenanceActions(
  view: ViewerView,
  entry: CatalogMosaicEntry,
): HTMLElement {
  const buttons: HTMLElement[] = [];
  if (entry.place === "browser") {
    buttons.push(
      buildActionButton({
        label: "Update from file…",
        handleClick: updateMosaic.bind(undefined, view),
        variant: "outline",
      }),
      buildActionButton({
        label: "Export",
        handleClick: exportMosaic.bind(undefined, view),
        variant: "outline",
      }),
      buildActionButton({
        label: "History…",
        handleClick: showHistory.bind(undefined, view),
        variant: "outline",
      }),
    );
    const folder = entry.provenance?.folder ?? null;
    if (folder !== null) {
      buttons.push(
        buildActionButton({
          label: "Export folder",
          handleClick: exportFolder.bind(undefined, view, folder),
          variant: "outline",
        }),
      );
    }
  }
  buttons.push(
    buildActionButton({
      label: "Remove",
      handleClick: removeMosaic.bind(undefined, view),
      variant: "destructive",
    }),
  );
  return buildActionRow(buttons);
}

/** "Where it comes from" of a user mosaic: its provenance and its actions. */
function buildProvenanceSection(
  view: ViewerView,
  entry: CatalogMosaicEntry,
): HTMLElement {
  const details =
    entry.place === "browser"
      ? buildStoredDetails(entry)
      : buildRemoteDetails(entry);
  const section = buildCardSection("Where it comes from", [
    ...details,
    buildProvenanceActions(view, entry),
  ]);
  return section;
}

/**
 * Shows "Where it comes from" when the catalog lists the viewed mosaic as
 * the user's, and nothing otherwise, in place of what was shown.
 */
export function showProvenance(view: ViewerView, catalog: Catalog): void {
  const entry = findUserEntry(catalog, view.inspection.source);
  if (entry === null) {
    view.provenance.replaceChildren();
    return;
  }
  view.provenance.replaceChildren(buildProvenanceSection(view, entry));
}

/** Reads the catalog and shows the provenance. A catalog that cannot be read shows none. */
export async function readProvenance(view: ViewerView): Promise<void> {
  try {
    const catalog = await view.engine.request("catalog.list", {});
    showProvenance(view, catalog);
  } catch {
    view.provenance.replaceChildren();
  }
}
