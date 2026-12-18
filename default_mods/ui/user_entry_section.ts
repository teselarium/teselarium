import type {
  CatalogEntry,
  CatalogProvenance,
  ModEngine,
  UserCatalogKind,
} from "../mod_api.d.ts";
import { buildActionButton, buildActionRow } from "./actions.ts";
import { buildStatusMessage } from "./alerts.ts";
import { buildBadge } from "./badges.ts";
import { buildCardSection } from "./card_section.ts";
import { buildDataList } from "./data_list.ts";
import type { DataListEntry } from "./data_list.ts";

/**
 * A button of the section: "Update from file…" ("Update from folder…" for a
 * mod), "Export", "History…", "Export folder" (for an entry imported with a
 * folder) and "Remove". The first four are for a stored entry only.
 */
export type UserEntryAction =
  "update" | "export" | "history" | "exportFolder" | "remove";

/** A user entry of the catalog, of any kind: what the section reads of it. */
export type UserEntry = Pick<CatalogEntry, "source" | "place" | "provenance">;

/** What the section shows and sends its requests with. */
export interface UserEntrySectionOptions {
  engine: ModEngine;
  kind: UserCatalogKind;
  entry: UserEntry;
  /** The buttons the entry's kind offers, in their order. */
  actions: readonly UserEntryAction[];
  /** The viewer's messages, emptied before a request, which say that the entry was removed. */
  messages: HTMLElement;
  /** Shows a request's refusal in the viewer's messages. */
  showError: (error: unknown) => void;
  /** Called after an update or a restore, so the viewer inspects the entry anew. */
  onUpdated: () => void;
}

/** The actions a stored entry offers, which a remote one does not. */
const STORED_ACTIONS = new Set<UserEntryAction>([
  "update",
  "export",
  "history",
  "exportFolder",
]);

/** The user's entry of the catalog at `source`, or `null` when the user did not list it. */
export function findUserEntry<Entry extends CatalogEntry>(
  entries: readonly Entry[],
  source: string,
): Entry | null {
  for (const entry of entries) {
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

function buildStoredDetails(entry: UserEntry): HTMLElement[] {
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

function buildRemoteDetails(entry: UserEntry): HTMLElement[] {
  const note = document.createElement("p");
  note.append("You added it by URL on ");
  if (entry.provenance !== null) {
    note.append(buildTime(entry.provenance.addedAt));
  }
  note.append(".");
  return [note];
}

/** The params of a request that names the entry. */
function buildEntryParams(options: UserEntrySectionOptions): {
  kind: UserCatalogKind;
  entry: string;
} {
  const params = { kind: options.kind, entry: options.entry.source };
  return params;
}

/** After a removal: the status in the messages, and the section without its buttons. */
function showRemoved(
  options: UserEntrySectionOptions,
  actionRow: HTMLElement,
  isRemoved: boolean,
): void {
  if (!isRemoved) {
    return;
  }
  options.messages.replaceChildren(
    buildStatusMessage(`The ${options.kind} was removed from your catalog.`),
  );
  actionRow.remove();
}

/** After an update or a restore: the viewer inspects the entry anew. */
function showUpdated(
  options: UserEntrySectionOptions,
  isUpdated: boolean,
): void {
  if (isUpdated) {
    options.onUpdated();
  }
}

function removeEntry(
  options: UserEntrySectionOptions,
  actionRow: HTMLElement,
): void {
  options.messages.replaceChildren();
  options.engine
    .request("userCatalog.remove", buildEntryParams(options))
    .then(showRemoved.bind(undefined, options, actionRow), options.showError);
}

function exportEntry(options: UserEntrySectionOptions): void {
  options.messages.replaceChildren();
  options.engine
    .request("userCatalog.export", buildEntryParams(options))
    .catch(options.showError);
}

function updateEntry(options: UserEntrySectionOptions): void {
  options.messages.replaceChildren();
  options.engine
    .request("userCatalog.update", buildEntryParams(options))
    .then(showUpdated.bind(undefined, options), options.showError);
}

function showHistory(options: UserEntrySectionOptions): void {
  options.messages.replaceChildren();
  options.engine
    .request("userCatalog.history", {
      // Only mosaics and collections offer "History…".
      kind: options.kind as "mosaic" | "collection",
      entry: options.entry.source,
    })
    .then(showUpdated.bind(undefined, options), options.showError);
}

function exportFolder(options: UserEntrySectionOptions, folder: string): void {
  options.messages.replaceChildren();
  options.engine
    .request("userCatalog.exportFolder", { folder })
    .catch(options.showError);
}

/** The outline buttons that send a request naming the entry: their label and their request. */
const ENTRY_BUTTONS: Record<
  "update" | "export" | "history",
  [string, (options: UserEntrySectionOptions) => void]
> = {
  update: ["Update from file…", updateEntry],
  export: ["Export", exportEntry],
  history: ["History…", showHistory],
};

/** A mod is updated from its folder, which the app's update dialog also takes. */
const MOD_UPDATE_LABEL = "Update from folder…";

function readButtonLabel(
  options: UserEntrySectionOptions,
  action: "update" | "export" | "history",
): string {
  if (action === "update" && options.kind === "mod") {
    return MOD_UPDATE_LABEL;
  }
  return ENTRY_BUTTONS[action][0];
}

/** "Export folder" for an entry imported with a folder, or `null`. */
function buildExportFolderButton(
  options: UserEntrySectionOptions,
): HTMLButtonElement | null {
  const folder = options.entry.provenance?.folder ?? null;
  if (folder === null) {
    return null;
  }
  return buildActionButton({
    label: "Export folder",
    handleClick: exportFolder.bind(undefined, options, folder),
    variant: "outline",
  });
}

/** A button of the section, or `null` when the entry does not offer it. */
function buildSectionButton(
  options: UserEntrySectionOptions,
  actionRow: HTMLElement,
  action: UserEntryAction,
): HTMLButtonElement | null {
  if (STORED_ACTIONS.has(action) && options.entry.place !== "browser") {
    return null;
  }
  if (action === "remove") {
    return buildActionButton({
      label: "Remove",
      handleClick: removeEntry.bind(undefined, options, actionRow),
      variant: "destructive",
    });
  }
  if (action === "exportFolder") {
    return buildExportFolderButton(options);
  }
  const send = ENTRY_BUTTONS[action][1];
  return buildActionButton({
    label: readButtonLabel(options, action),
    handleClick: send.bind(undefined, options),
    variant: "outline",
  });
}

/** The section's action row, with the buttons of `actions` in their order: for a remote entry, "Remove" only. */
function buildSectionActions(options: UserEntrySectionOptions): HTMLElement {
  const actionRow = buildActionRow([]);
  for (const action of options.actions) {
    const button = buildSectionButton(options, actionRow, action);
    if (button !== null) {
      actionRow.append(button);
    }
  }
  return actionRow;
}

/**
 * "Where it comes from" of a user entry, of any kind: for a stored entry,
 * its folder, path, and when it was imported and updated, whether it has
 * unexported changes, and the buttons its kind offers; for a remote entry,
 * when the user added it, and "Remove". After a removal, the viewer's
 * messages say that the entry was removed from your catalog, and the
 * section has no buttons.
 */
export function buildUserEntrySection(
  options: UserEntrySectionOptions,
): HTMLElement {
  const details =
    options.entry.place === "browser"
      ? buildStoredDetails(options.entry)
      : buildRemoteDetails(options.entry);
  const section = buildCardSection("Where it comes from", [
    ...details,
    buildSectionActions(options),
  ]);
  return section;
}
