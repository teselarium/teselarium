import { buildBadge } from "./badges.ts";
import { addPartStyle } from "./part_styles.ts";
import type { PartStyle } from "./part_styles.ts";

// The source tab of an editor: the draft's text in a monospace textarea,
// and the draft's problems under it, each with its line.

/** An error or a warning of a draft, at its 1-based line, or `null` when it has none. */
export interface SourceProblem {
  message: string;
  line: number | null;
}

/** The textarea fills its panel, and the problems list without bullets. */
export const SOURCE_TAB_STYLE: PartStyle = {
  part: "source-tab",
  css: `
    textarea[name="content"] { box-sizing: border-box; width: 100%; max-width: 100%; }
    ul[aria-label="Problems"] { padding-left: 0; list-style: none; }
  `,
};

/**
 * The draft's text: a `<textarea name="content" data-tes-variant="code">`,
 * which the base stylesheet draws in monospace, named `name`, such as
 * "Mosaic file".
 */
export function buildSourceText(name: string): HTMLTextAreaElement {
  addPartStyle(SOURCE_TAB_STYLE);
  const textarea = document.createElement("textarea");
  textarea.name = "content";
  textarea.dataset.tesVariant = "code";
  textarea.rows = 18;
  textarea.spellcheck = false;
  textarea.setAttribute("aria-label", name);
  return textarea;
}

/** The list of the draft's problems, `<ul aria-label="Problems">`, hidden while it is empty. */
export function buildProblemList(): HTMLElement {
  addPartStyle(SOURCE_TAB_STYLE);
  const problems = document.createElement("ul");
  problems.setAttribute("aria-label", "Problems");
  problems.hidden = true;
  return problems;
}

/** A problem's text: "Line <n>: <message>", or its message without a line. */
export function describeProblem(problem: SourceProblem): string {
  if (problem.line === null) {
    return problem.message;
  }
  return `Line ${problem.line}: ${problem.message}`;
}

function buildProblemItem(
  problem: SourceProblem,
  level: "Error" | "Warning",
): HTMLElement {
  const item = document.createElement("li");
  item.dataset.problem = level.toLowerCase();
  const text = document.createElement("span");
  text.textContent = describeProblem(problem);
  item.append(
    buildBadge(level, level === "Error" ? "destructive" : "warning"),
    " ",
    text,
  );
  return item;
}

/** Lists the errors, each with a destructive "Error" badge, then the warnings, each with a warning badge. */
export function renderProblems(
  list: HTMLElement,
  errors: readonly SourceProblem[],
  warnings: readonly SourceProblem[],
): void {
  const items: HTMLElement[] = [];
  for (const error of errors) {
    items.push(buildProblemItem(error, "Error"));
  }
  for (const warning of warnings) {
    items.push(buildProblemItem(warning, "Warning"));
  }
  list.replaceChildren(...items);
  list.hidden = items.length === 0;
}
