import {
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

/**
 * The icon of each action, by the first word of its button's text. Where
 * the app shows the same action, it uses the same icon (design.md of
 * add-default-mods-ui).
 */
const ACTION_ICONS: Record<string, IconNode> = {
  Open: Play,
  View: Eye,
  Edit: Pencil,
  Check: ShieldCheck,
  Download: Download,
  Import: Upload,
  Add: Plus,
  Remove: Trash2,
};

/** The first word of a button's text, without a trailing "…": "Import…" gives "Import". */
export function readActionWord(label: string): string {
  const [firstWord] = label.trim().split(/\s+/);
  const actionWord = firstWord.replace(/…$/, "");
  return actionWord;
}

/**
 * The icon of an action, by its button's text, or `null` for a text that
 * names no action of the map. It is decorative: `aria-hidden="true"` keeps
 * the button's accessible name its text, and it is drawn in the text's
 * color (`stroke="currentColor"`).
 */
export function buildActionIcon(label: string): SVGElement | null {
  const iconNode = ACTION_ICONS[readActionWord(label)];
  if (iconNode === undefined) {
    return null;
  }
  const icon = createElement(iconNode, { "aria-hidden": "true" });
  return icon;
}
