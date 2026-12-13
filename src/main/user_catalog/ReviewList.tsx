import type { ReactElement } from "react";
import { Checkbox } from "@/vendor/shadcn/ui/checkbox.tsx";
import { isCheckableRow } from "../../lib/user_catalog/index.ts";
import type {
  ConflictChoice,
  ImportReview,
  ImportReviewRow,
} from "../../lib/user_catalog/index.ts";
import { ENTRY_KIND_NAMES } from "./entry_kind_names.ts";
import {
  describeMediaCount,
  describeTileSummary,
  STATUS_VIEWS,
} from "./review_statuses.ts";
import { Badge } from "../Badge.tsx";
import { StageDialogDescription } from "../stage/StageDialogParts.tsx";

interface ReviewListProps {
  review: ImportReview;
  /** The checked rows, by address. */
  checked: ReadonlySet<string>;
  /** The choice of each conflict, a collection's tiles included, by address. */
  choices: ReadonlyMap<string, ConflictChoice>;
  isDisabled: boolean;
  onToggle: (address: string, isChecked: boolean) => void;
  onChoose: (address: string, choice: ConflictChoice) => void;
}

interface ReviewRowProps {
  row: ImportReviewRow;
  isChecked: boolean;
  choices: ReadonlyMap<string, ConflictChoice>;
  isDisabled: boolean;
  onToggle: (address: string, isChecked: boolean) => void;
  onChoose: (address: string, choice: ConflictChoice) => void;
}

interface RowDetailsProps {
  row: ImportReviewRow;
  /**
   * Whether the row shows its media warnings: a top-level row does, a
   * collection's tile does not, since its collection's row shows them.
   */
  showsMediaWarnings: boolean;
  choice: ConflictChoice | null;
  isDisabled: boolean;
  onChoose: (address: string, choice: ConflictChoice) => void;
}

/** The choices of a conflict, in the order the review offers them (`user-catalog`, "Conflict choices"). */
const CONFLICT_CHOICE_LABELS: Record<ConflictChoice, string> = {
  "keep-mine": "Keep mine",
  "take-file": "Take the file",
  "keep-both": "Keep both",
};

/** What an update says when it replaces changes made here since export. */
const REPLACES_LOCAL_CHANGES_MESSAGE =
  "The changes made here since the last export are replaced. They stay in the history.";

/** The statuses of a collection's tile that its row lists by name, under its summary. */
const TILE_STATUSES_SHOWN = new Set(["conflict", "changed-here", "not-tile"]);

interface ConflictChoicesProps {
  path: string;
  address: string;
  choice: ConflictChoice | null;
  isDisabled: boolean;
  onChoose: (address: string, choice: ConflictChoice) => void;
}

/**
 * A conflict's choices: native radio buttons, which keep the radio group's
 * keyboard and screen reader behavior, 32px tall on a phone. None is chosen
 * at first.
 */
function ConflictChoices({
  path,
  address,
  choice,
  isDisabled,
  onChoose,
}: ConflictChoicesProps): ReactElement {
  const options: ReactElement[] = [];
  for (const [value, label] of Object.entries(CONFLICT_CHOICE_LABELS)) {
    const conflictChoice = value as ConflictChoice;
    options.push(
      <label
        key={value}
        className="flex min-h-8 cursor-pointer items-center gap-2 text-sm"
      >
        <input
          type="radio"
          name={`conflict-${address}`}
          value={value}
          className="size-5 accent-primary"
          checked={choice === conflictChoice}
          disabled={isDisabled}
          onChange={onChoose.bind(undefined, address, conflictChoice)}
        />
        {label}
      </label>,
    );
  }
  return (
    <fieldset className="m-0 flex flex-wrap gap-x-4 border-0 p-0">
      <legend className="sr-only">What to do with {path}</legend>
      {options}
    </fieldset>
  );
}

function describeCheckbox(row: ImportReviewRow): string {
  if (row.status === "missing") {
    return `Remove ${row.path} from your catalog`;
  }
  return `Import ${row.path}`;
}

function describeIgnored(count: number): string {
  if (count === 1) {
    return "1 other file was ignored.";
  }
  return `${count} other files were ignored.`;
}

/** What a mod's row says of the files it brings: `Brings 1 file.` or `Brings 2 files.`. */
function describeModFiles(count: number): string {
  const files = count === 1 ? "1 file" : `${count} files`;
  const description = `Brings ${files}.`;
  return description;
}

/** The path, kind and status of a row, which wrap on a narrow dialog. */
function RowHeading({ row }: { row: ImportReviewRow }): ReactElement {
  const view = STATUS_VIEWS[row.status];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <code className="text-sm wrap-anywhere">{row.path}</code>
      <span className="text-sm text-muted-foreground" data-review-kind="">
        {ENTRY_KIND_NAMES[row.kind].label}
      </span>
      <Badge variant={view.variant}>{view.label}</Badge>
    </div>
  );
}

/** What a row says under its heading: its title, error, warnings, media warnings, and its conflict's choices. */
function RowDetails({
  row,
  showsMediaWarnings,
  choice,
  isDisabled,
  onChoose,
}: RowDetailsProps): ReactElement {
  const shownWarnings = showsMediaWarnings
    ? [...row.warnings, ...row.mediaWarnings]
    : row.warnings;
  const warnings: ReactElement[] = [];
  for (const warning of shownWarnings) {
    warnings.push(
      <li key={warning} className="text-warning">
        {warning}
      </li>,
    );
  }
  return (
    <>
      {row.title === null ? null : (
        <span className="text-sm wrap-anywhere">{row.title}</span>
      )}
      {row.error === null ? null : (
        <p className="m-0 text-sm text-destructive wrap-anywhere">
          {row.error}
        </p>
      )}
      {warnings.length === 0 ? null : (
        <ul className="m-0 list-none p-0 text-sm wrap-anywhere">{warnings}</ul>
      )}
      {row.status === "conflict" ? (
        <ConflictChoices
          path={row.path}
          address={row.address}
          choice={choice}
          isDisabled={isDisabled}
          onChoose={onChoose}
        />
      ) : null}
    </>
  );
}

interface CollectionTilesProps {
  row: ImportReviewRow;
  choices: ReadonlyMap<string, ConflictChoice>;
  isDisabled: boolean;
  onChoose: (address: string, choice: ConflictChoice) => void;
}

/** A collection's summary, and its tiles that need a look: those in conflict, changed here, or not tiles. */
function CollectionTiles({
  row,
  choices,
  isDisabled,
  onChoose,
}: CollectionTilesProps): ReactElement | null {
  if (row.tileSummary === null) {
    return null;
  }
  const shownTiles: ReactElement[] = [];
  for (const tile of row.tiles) {
    if (TILE_STATUSES_SHOWN.has(tile.status)) {
      shownTiles.push(
        <li key={tile.address} className="flex flex-col gap-1 py-1">
          <RowHeading row={tile} />
          <RowDetails
            row={tile}
            showsMediaWarnings={false}
            choice={choices.get(tile.address) ?? null}
            isDisabled={isDisabled}
            onChoose={onChoose}
          />
        </li>,
      );
    }
  }
  return (
    <>
      <p className="m-0 text-sm wrap-anywhere" data-tile-summary="">
        {describeTileSummary(row.tileSummary)}
      </p>
      {shownTiles.length === 0 ? null : (
        <ul
          aria-label={`Tiles of ${row.path}`}
          className="m-0 list-none border-l-2 py-0 pr-0 pl-3"
        >
          {shownTiles}
        </ul>
      )}
    </>
  );
}

function ReviewRow({
  row,
  isChecked,
  choices,
  isDisabled,
  onToggle,
  onChoose,
}: ReviewRowProps): ReactElement {
  const isCheckable = isCheckableRow(row);

  function handleCheckedChange(checkedState: boolean | "indeterminate"): void {
    onToggle(row.address, checkedState === true);
  }

  return (
    <li
      className="flex gap-3 py-2"
      data-review-row={row.status}
      data-review-row-kind={row.kind}
    >
      {/* 32px on a phone, as touch needs; the app's usual size from `sm`. */}
      <Checkbox
        className="mt-0.5 size-8 shadow-none sm:size-5"
        aria-label={describeCheckbox(row)}
        checked={isCheckable && isChecked}
        disabled={!isCheckable || isDisabled}
        onCheckedChange={handleCheckedChange}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <RowHeading row={row} />
        <RowDetails
          row={row}
          showsMediaWarnings={true}
          choice={choices.get(row.address) ?? null}
          isDisabled={isDisabled}
          onChoose={onChoose}
        />
        {row.media.length === 0 ? null : (
          <p className="m-0 text-sm wrap-anywhere" data-media-count="">
            {`Brings ${describeMediaCount(row.media.length)}.`}
          </p>
        )}
        <CollectionTiles
          row={row}
          choices={choices}
          isDisabled={isDisabled}
          onChoose={onChoose}
        />
        {row.modFileCount === 0 ? null : (
          <p className="m-0 text-sm wrap-anywhere" data-mod-file-count="">
            {describeModFiles(row.modFileCount)}
          </p>
        )}
        {row.status === "missing" ? (
          <StageDialogDescription>
            Check it to remove it from your catalog.
          </StageDialogDescription>
        ) : null}
        {row.replacesLocalChanges ? (
          <p
            className="m-0 text-sm text-warning"
            data-replaces-local-changes=""
          >
            {REPLACES_LOCAL_CHANGES_MESSAGE}
          </p>
        ) : null}
      </div>
    </li>
  );
}

/** The review's rows, in a list that scrolls inside the dialog, and the count of ignored files. */
export function ReviewList({
  review,
  checked,
  choices,
  isDisabled,
  onToggle,
  onChoose,
}: ReviewListProps): ReactElement {
  const rows: ReactElement[] = [];
  for (const row of review.rows) {
    rows.push(
      <ReviewRow
        key={row.address}
        row={row}
        isChecked={checked.has(row.address)}
        choices={choices}
        isDisabled={isDisabled}
        onToggle={onToggle}
        onChoose={onChoose}
      />,
    );
  }
  return (
    <div className="flex min-h-0 flex-col gap-2">
      {rows.length === 0 ? (
        <StageDialogDescription>
          No file to import was picked.
        </StageDialogDescription>
      ) : (
        <ul
          aria-label="Picked files"
          data-review-list=""
          className="m-0 max-h-[45vh] list-none divide-y overflow-y-auto p-0"
        >
          {rows}
        </ul>
      )}
      {review.ignoredCount === 0 ? null : (
        <StageDialogDescription>
          {describeIgnored(review.ignoredCount)}
        </StageDialogDescription>
      )}
    </div>
  );
}
