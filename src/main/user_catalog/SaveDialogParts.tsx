import type { ComponentProps, ReactElement, ReactNode } from "react";

// The parts the save confirmations of mosaics and collections share.

/** An error or a warning of a draft, at its 1-based line, or `null` when it has none. */
export interface DraftProblemItem {
  message: string;
  line: number | null;
}

interface DraftProblemListProps {
  problems: readonly DraftProblemItem[];
  /** The list's accessible name, such as "Errors". */
  label: string;
  /** The text color of the list's level, such as `text-destructive`. */
  className: string;
}

function describeProblem(problem: DraftProblemItem): string {
  if (problem.line === null) {
    return problem.message;
  }
  return `Line ${problem.line}: ${problem.message}`;
}

/**
 * The problems of a draft in a save confirmation, each with "Line <n>" when
 * it has one, in a list that scrolls inside the dialog; nothing without
 * problems.
 */
export function DraftProblemList({
  problems,
  label,
  className,
}: DraftProblemListProps): ReactElement | null {
  if (problems.length === 0) {
    return null;
  }
  const items: ReactElement[] = [];
  for (const [index, problem] of problems.entries()) {
    items.push(<li key={index}>{describeProblem(problem)}</li>);
  }
  return (
    <ul
      aria-label={label}
      className={`m-0 max-h-[30vh] list-none overflow-y-auto p-0 text-sm wrap-anywhere ${className}`}
    >
      {items}
    </ul>
  );
}

/** The list of what a save changes, which scrolls inside the dialog. */
export function SaveChangeList({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  return (
    <ul
      aria-label="Changes"
      data-save-changes=""
      className="m-0 max-h-[40vh] min-h-0 list-none divide-y overflow-y-auto p-0 text-sm wrap-anywhere"
    >
      {children}
    </ul>
  );
}

/** A change of the list marked with a badge, such as an added host or tile, wrapping onto more lines as needed. */
export function BadgedChange(props: ComponentProps<"li">): ReactElement {
  return <li {...props} className="flex flex-wrap items-center gap-2 py-1" />;
}
