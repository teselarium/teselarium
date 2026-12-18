import {
  ArrowDown,
  ArrowUp,
  createElement,
  Download,
  Eye,
  Pencil,
  Play,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide";
import type { IconNode } from "lucide";

/** The names of the icons the default mods draw. */
export type IconName =
  | "open"
  | "view"
  | "edit"
  | "check"
  | "download"
  | "import"
  | "add"
  | "remove"
  | "arrow-up"
  | "arrow-down";

/** Each icon by its name. */
const ICONS: Record<IconName, IconNode> = {
  open: Play,
  view: Eye,
  edit: Pencil,
  check: ShieldCheck,
  download: Download,
  import: Upload,
  add: Plus,
  remove: Trash2,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
};

/**
 * The icon of each action, by the first word of its button's text. Where
 * the app shows the same action, it uses the same icon (design.md of
 * add-default-mods-ui).
 */
const ACTION_ICONS: Record<string, IconName> = {
  Open: "open",
  View: "view",
  Edit: "edit",
  Check: "check",
  Download: "download",
  Import: "import",
  Add: "add",
  Remove: "remove",
};

/** The first word of a button's text, without a trailing "…": "Import…" gives "Import". */
export function readActionWord(label: string): string {
  const [firstWord] = label.trim().split(/\s+/);
  const actionWord = firstWord.replace(/…$/, "");
  return actionWord;
}

/**
 * An icon, by its name. It is decorative: `aria-hidden="true"` keeps its
 * button's accessible name its text or its `aria-label`, and it is drawn in
 * the text's color (`stroke="currentColor"`).
 */
export function buildIcon(name: IconName): SVGElement {
  const icon = createElement(ICONS[name], { "aria-hidden": "true" });
  return icon;
}

/** The icon of an action, by its button's text, or `null` for a text that names no action of the map. */
export function buildActionIcon(label: string): SVGElement | null {
  const name = ACTION_ICONS[readActionWord(label)];
  if (name === undefined) {
    return null;
  }
  return buildIcon(name);
}
