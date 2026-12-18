import type {
  ModYamlMapping,
  MosaicDraftEdits,
  MosaicDraftValidation,
} from "../../mod_api.d.ts";
import type { DraftEditor } from "../../ui/draft_editor.ts";
import type { DraftKind } from "../../ui/kept_draft.ts";

/** Where edit mode starts: what it edits, its first text, and what leaving and saving do. */
export interface EditStart {
  kind: DraftKind;
  /** The page's heading, such as `Edit "Shown mosaic"`. */
  heading: string;
  content: string;
  /** The stored mosaic it saves over, or `null` for a copy or a new mosaic. */
  address: string | null;
  /** For a copy, the address of the mosaic it copies, or `null`. */
  copiedFrom: string | null;
  storageKey: string;
  /** Leaves edit mode without saving. */
  onLeave: () => Promise<void>;
  /** Shows the saved mosaic, at its address. */
  onSaved: (address: string) => Promise<void>;
}

/** The mod's default config the form shows beside the draft's, for the mod reference it was read for. */
export interface DefaultConfig {
  reference: string;
  /** `null` while it loads, or when the mod cannot be inspected. */
  config: ModYamlMapping | null;
  isLoaded: boolean;
}

/** Edit mode of a mosaic: the shared editor, and what the mosaic's form adds. Mutable. */
export interface EditView {
  editor: DraftEditor<MosaicDraftValidation>;
  defaultConfig: DefaultConfig | null;
  /** Sends the form's edits to the app and replaces the draft with the answer. */
  sendEdits: (edits: MosaicDraftEdits) => void;
}
