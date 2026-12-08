import { cn } from "cn";
import type { ComponentProps, ReactElement, ReactNode } from "react";

interface StageDialogTitleProps {
  /** The id that the dialog's `labelledBy` points to, so the title names the dialog. */
  id: string;
  children: ReactNode;
}

/**
 * A stage dialog's title. The stage dialogs are a native `<dialog>` on
 * purpose (see `StageDialog`), so their title is a plain heading, not
 * shadcn's `DialogTitle`.
 */
export function StageDialogTitle({
  id,
  children,
}: StageDialogTitleProps): ReactElement {
  return (
    <h2 id={id} className="text-lg font-semibold tracking-tight wrap-anywhere">
      {children}
    </h2>
  );
}

interface StageDialogTextProps {
  children: ReactNode;
}

/** An explanation under a stage dialog's title or one of its sections. */
export function StageDialogDescription({
  children,
}: StageDialogTextProps): ReactElement {
  return (
    <p className="m-0 text-sm text-muted-foreground wrap-anywhere">
      {children}
    </p>
  );
}

/**
 * A stage dialog's progress or result message, such as "Reading the
 * files…": a notice, which screen readers announce without interrupting.
 */
export function StageDialogStatus({
  children,
}: StageDialogTextProps): ReactElement {
  return (
    <p role="status" className="m-0 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

/**
 * A stage dialog's buttons, at its end. Its top margin separates it from the
 * content above; a dialog that spaces its parts with a gap removes it.
 */
export function StageDialogFooter({
  className,
  ...props
}: ComponentProps<"div">): ReactElement {
  return (
    <div
      className={cn("mt-4 flex flex-wrap justify-end gap-2", className)}
      {...props}
    />
  );
}
