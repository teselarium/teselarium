import type {
  MosaicDraftFields,
  MosaicDraftValidation,
} from "../../mod_api.d.ts";
import { buildActionButton } from "../../ui/actions.ts";
import { buildBadge } from "../../ui/badges.ts";
import { buildConfigText } from "../../ui/config_text.ts";
import { buildField } from "../../ui/field.ts";
import { buildVisuallyHidden } from "../../ui/visually_hidden.ts";
import {
  buildAliasesEdit,
  buildShowEdit,
  readOptionalText,
} from "./draft_edits.ts";
import type { ShowRowValues } from "./draft_edits.ts";
import type { EditView } from "./edit_view.ts";

/** The id of the list of the collection's field names, which the alias rows suggest. */
const COLLECTION_FIELDS_LIST_ID = "collection-fields";

/** The column headings of the site rows, which each row's hidden labels repeat with the site's position. */
const SITE_COLUMNS = { host: "Host", reason: "Reason" };

/** An alias field's name, and the badge that says how the tile type declares it, if any. */
interface AliasField {
  name: string;
  badge: string | null;
}

/**
 * A group of the form: a `<fieldset>` named by its `<legend>`, and described
 * by its explanation, when it has one, through `aria-describedby`.
 */
function buildGroup(
  legendText: string,
  explanation: { id: string; text: string } | null,
  content: Node[],
): HTMLElement {
  const group = document.createElement("fieldset");
  const legend = document.createElement("legend");
  legend.textContent = legendText;
  group.append(legend);
  if (explanation !== null) {
    const description = document.createElement("p");
    description.id = explanation.id;
    description.textContent = explanation.text;
    group.setAttribute("aria-describedby", explanation.id);
    group.append(description);
  }
  group.append(...content);
  return group;
}

function buildInput(name: string, value: string | null): HTMLInputElement {
  const input = document.createElement("input");
  input.type = "text";
  input.name = name;
  input.value = value ?? "";
  input.autocomplete = "off";
  return input;
}

function sendTextEdit(
  view: EditView,
  key: "title" | "mod",
  event: Event,
): void {
  const input = event.currentTarget as HTMLInputElement;
  view.sendEdits({ [key]: input.value.trim() });
}

function sendOptionalTextEdit(
  view: EditView,
  key: "description" | "collection",
  event: Event,
): void {
  const input = event.currentTarget as HTMLInputElement | HTMLTextAreaElement;
  view.sendEdits({ [key]: readOptionalText(input.value) });
}

/** "General": the title, the description, and the mod's and the collection's addresses. */
function buildGeneralGroup(
  view: EditView,
  draft: MosaicDraftFields,
): HTMLElement {
  const title = buildInput("title", draft.title);
  title.addEventListener("change", sendTextEdit.bind(undefined, view, "title"));
  const description = document.createElement("textarea");
  description.name = "description";
  description.rows = 2;
  description.value = draft.description ?? "";
  description.addEventListener(
    "change",
    sendOptionalTextEdit.bind(undefined, view, "description"),
  );
  const mod = buildInput("mod", draft.mod);
  mod.addEventListener("change", sendTextEdit.bind(undefined, view, "mod"));
  const collection = buildInput("collection", draft.collection);
  collection.placeholder = "None";
  collection.addEventListener(
    "change",
    sendOptionalTextEdit.bind(undefined, view, "collection"),
  );
  const group = buildGroup("General", null, [
    buildField({ name: ["Title"], control: title }),
    buildField({ name: ["Description"], control: description }),
    buildField({ name: ["Mod address"], control: mod }),
    buildField({
      name: ["Collection address (empty for none)"],
      control: collection,
    }),
  ]);
  return group;
}

/** The alias fields: the tile type's, then those of the draft the type does not declare. */
function listAliasFields(
  draft: MosaicDraftFields,
  validation: MosaicDraftValidation,
): AliasField[] {
  const fields: AliasField[] = [];
  const names = new Set<string>();
  for (const field of validation.typeFields) {
    names.add(field.name);
    fields.push({
      name: field.name,
      badge: field.required ? "required" : null,
    });
  }
  for (const name of Object.keys(draft.aliases)) {
    if (!names.has(name)) {
      fields.push({ name, badge: "not in the tile type" });
    }
  }
  return fields;
}

/** An alias field's name, followed by its badge, which its accessible name includes. */
function buildAliasName(field: AliasField): (string | Node)[] {
  const name: (string | Node)[] = [field.name];
  if (field.badge !== null) {
    name.push(" ", buildBadge(field.badge, "outline"));
  }
  return name;
}

function readAliasRows(panel: HTMLElement): [string, string][] {
  const rows: [string, string][] = [];
  for (const input of panel.querySelectorAll<HTMLInputElement>(
    "input[data-alias-field]",
  )) {
    rows.push([input.dataset.aliasField ?? "", input.value]);
  }
  return rows;
}

function sendAliasesEdit(view: EditView): void {
  view.sendEdits({
    aliases: buildAliasesEdit(readAliasRows(view.editor.nodes.tabs.formPanel)),
  });
}

function buildCollectionFieldsList(fieldNames: string[]): HTMLElement {
  const list = document.createElement("datalist");
  list.id = COLLECTION_FIELDS_LIST_ID;
  for (const name of fieldNames) {
    const option = document.createElement("option");
    option.value = name;
    list.append(option);
  }
  return list;
}

/** "Aliases": a field per field of the tile type, in as many columns at least 14rem wide as fit. */
function buildAliasesGroup(
  view: EditView,
  draft: MosaicDraftFields,
  validation: MosaicDraftValidation,
): HTMLElement {
  const grid = document.createElement("div");
  grid.className = "edit-columns";
  for (const field of listAliasFields(draft, validation)) {
    const input = buildInput(
      `alias-${field.name}`,
      (draft.aliases[field.name] ?? []).join(", "),
    );
    input.dataset.aliasField = field.name;
    input.setAttribute("list", COLLECTION_FIELDS_LIST_ID);
    input.addEventListener("change", sendAliasesEdit.bind(undefined, view));
    grid.append(buildField({ name: buildAliasName(field), control: input }));
  }
  const content: Node[] = [
    buildCollectionFieldsList(validation.collectionFields),
  ];
  if (grid.childElementCount === 0) {
    const none = document.createElement("p");
    none.textContent = "The mod's tile type declares no field to rename to.";
    content.push(none);
  } else {
    content.push(grid);
  }
  const group = buildGroup(
    "Aliases",
    {
      id: "aliases-description",
      text: "For each field of the mod's tile type, the names the collection uses for it, separated by commas.",
    },
    content,
  );
  return group;
}

function readShowRows(panel: HTMLElement): ShowRowValues[] {
  const rows: ShowRowValues[] = [];
  for (const row of panel.querySelectorAll<HTMLElement>("[data-show-row]")) {
    const host = row.querySelector<HTMLInputElement>('input[name="host"]');
    const reason = row.querySelector<HTMLInputElement>('input[name="reason"]');
    rows.push({ host: host?.value ?? "", reason: reason?.value ?? "" });
  }
  return rows;
}

function sendShowEdit(view: EditView): void {
  view.sendEdits({
    show: buildShowEdit(readShowRows(view.editor.nodes.tabs.formPanel)),
  });
}

function removeShowRow(view: EditView, row: HTMLElement): void {
  row.remove();
  sendShowEdit(view);
}

function buildShowRow(
  view: EditView,
  values: ShowRowValues,
  position: number,
): HTMLElement {
  const row = document.createElement("div");
  row.dataset.showRow = "";
  const host = buildInput("host", values.host);
  host.placeholder = "https://images.example.org";
  host.addEventListener("change", sendShowEdit.bind(undefined, view));
  const reason = buildInput("reason", values.reason);
  reason.addEventListener("change", sendShowEdit.bind(undefined, view));
  const removeButton = buildActionButton({
    label: "Remove",
    handleClick: removeShowRow.bind(undefined, view, row),
    variant: "outline",
  });
  removeButton.setAttribute("aria-label", `Remove site ${position}`);
  row.append(
    buildField({
      name: [buildVisuallyHidden(`${SITE_COLUMNS.host} of site ${position}`)],
      control: host,
    }),
    buildField({
      name: [buildVisuallyHidden(`${SITE_COLUMNS.reason} of site ${position}`)],
      control: reason,
    }),
    removeButton,
  );
  return row;
}

/**
 * The column headings, shown once above the rows, and an empty cell above
 * the "Remove" buttons. Each field has its own label, so they are hidden
 * from assistive technology.
 */
function buildSiteHeader(): HTMLElement {
  const header = document.createElement("div");
  header.setAttribute("aria-hidden", "true");
  const host = document.createElement("span");
  host.textContent = SITE_COLUMNS.host;
  const reason = document.createElement("span");
  reason.textContent = SITE_COLUMNS.reason;
  header.append(host, reason, document.createElement("span"));
  return header;
}

function addShowRow(view: EditView, rows: HTMLElement): void {
  const position = rows.querySelectorAll("[data-show-row]").length + 1;
  const row = buildShowRow(view, { host: "", reason: "" }, position);
  rows.append(row);
  row.querySelector("input")?.focus();
}

/** "Sites": the column headings, then a row per `show` line, then "Add a site". */
function buildSitesGroup(
  view: EditView,
  draft: MosaicDraftFields,
): HTMLElement {
  const rows = document.createElement("div");
  rows.className = "site-rows";
  rows.append(buildSiteHeader());
  for (const [index, line] of draft.show.entries()) {
    rows.append(buildShowRow(view, line, index + 1));
  }
  const addButton = buildActionButton({
    label: "Add",
    handleClick: addShowRow.bind(undefined, view, rows),
    variant: "outline",
  });
  addButton.setAttribute("aria-label", "Add a site");
  const group = buildGroup(
    "Sites",
    {
      id: "sites-description",
      text: "The sites the collection's images and media come from, each with the reason the mosaic needs it.",
    },
    [rows, addButton],
  );
  return group;
}

function buildDefaultConfig(view: EditView): HTMLElement {
  const defaults = view.defaultConfig;
  if (defaults === null || !defaults.isLoaded) {
    const loading = document.createElement("p");
    loading.textContent =
      defaults === null ? "No mod is named." : "Reading the mod…";
    return loading;
  }
  if (defaults.config === null) {
    const failed = document.createElement("p");
    failed.textContent = "The mod's config cannot be read.";
    return failed;
  }
  return buildConfigText(defaults.config);
}

/** "Config": the draft's own config beside the mod's defaults, both read-only. */
function buildConfigGroup(
  view: EditView,
  draft: MosaicDraftFields,
): HTMLElement {
  const own = document.createElement("div");
  const ownHeading = document.createElement("h3");
  ownHeading.textContent = "This mosaic";
  own.append(ownHeading, buildConfigText(draft.config));
  const defaults = document.createElement("div");
  const defaultsHeading = document.createElement("h3");
  defaultsHeading.textContent = "The mod's defaults";
  defaults.append(defaultsHeading, buildDefaultConfig(view));
  const columns = document.createElement("div");
  columns.className = "edit-columns";
  columns.append(own, defaults);
  const group = buildGroup(
    "Config",
    { id: "config-description", text: "Config is edited in the YAML tab." },
    [columns],
  );
  return group;
}

/** The "Form" tab's groups, from the draft's fields as the latest validation read them. */
export function renderForm(view: EditView): void {
  const validation = view.editor.validation;
  if (validation === null || validation.draft === null) {
    return;
  }
  const draft = validation.draft;
  view.editor.nodes.tabs.formPanel.replaceChildren(
    buildGeneralGroup(view, draft),
    buildAliasesGroup(view, draft, validation),
    buildSitesGroup(view, draft),
    buildConfigGroup(view, draft),
  );
}
