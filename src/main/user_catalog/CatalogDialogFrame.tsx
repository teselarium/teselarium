import { useId, useRef } from "react";
import type { ReactElement, ReactNode } from "react";
import { Alert, AlertDescription } from "../Alert.tsx";
import { Button } from "../Button.tsx";
import type { ActionMod } from "../../lib/core/stage/index.ts";
import { StageDialog } from "../stage/StageDialog.tsx";
import {
  StageDialogDescription,
  StageDialogFooter,
  StageDialogTitle,
} from "../stage/StageDialogParts.tsx";

interface CatalogDialogFrameProps {
  /** The stage's id of the shown action. */
  shownId: number;
  title: string;
  /** The mod that asked. */
  mod: ActionMod;
  /** The error to show above the buttons, or `null`. */
  error: string | null;
  /** The accept button's label, or `null` for a dialog with only Cancel. */
  acceptLabel: string | null;
  isAcceptDisabled: boolean;
  isAcceptDestructive?: boolean;
  /** "Cancel", or "Close" when nothing can be accepted. */
  cancelLabel?: string;
  onAccept: () => void;
  onCancel: () => void;
  children?: ReactNode;
}

/**
 * The frame of the user catalog dialogs: a `StageDialog` with the dialog's
 * title, the mod that asked, the content, an error, Cancel (focused) and the
 * accept button. Its box fits a phone's width, and Cancel and Escape answer
 * `false`.
 */
export function CatalogDialogFrame({
  shownId,
  title,
  mod,
  error,
  acceptLabel,
  isAcceptDisabled,
  isAcceptDestructive = false,
  cancelLabel = "Cancel",
  onAccept,
  onCancel,
  children,
}: CatalogDialogFrameProps): ReactElement {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  return (
    <StageDialog
      shownKey={shownId}
      labelledBy={titleId}
      cancelRef={cancelRef}
      onCancel={onCancel}
    >
      <div
        className="flex max-h-[calc(100dvh-6rem)] min-w-0 flex-col gap-4"
        data-user-catalog-dialog=""
      >
        <div>
          <StageDialogTitle id={titleId}>{title}</StageDialogTitle>
          <StageDialogDescription>
            Asked by {mod.title} <code>{mod.source}</code>
          </StageDialogDescription>
        </div>
        {children}
        {error === null ? null : (
          <Alert variant="destructive" className="wrap-anywhere">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <StageDialogFooter className="mt-0">
          <Button
            ref={cancelRef}
            type="button"
            variant="outline"
            onClick={onCancel}
          >
            {cancelLabel}
          </Button>
          {acceptLabel === null ? null : (
            <Button
              type="button"
              variant={isAcceptDestructive ? "destructive" : "default"}
              disabled={isAcceptDisabled}
              onClick={onAccept}
            >
              {acceptLabel}
            </Button>
          )}
        </StageDialogFooter>
      </div>
    </StageDialog>
  );
}
