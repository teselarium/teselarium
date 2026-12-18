/**
 * Tests of the collection viewer, which `mods.check` runs after mounting it.
 * Each case mounts the viewer with a fixture collection of `fixtures/` as its
 * target, so the cases pass whatever samples the app ships
 * (default_mods/README.md). The label and filter cases call the viewer's pure
 * modules directly.
 */

import type { ModTestRegistration } from "../../mod_api.d.ts";
import {
  addsParentForSharedFileNames,
  decodesFileNames,
  filtersIgnoringCase,
  keepsEveryIndexForAnEmptyFilter,
  keepsLabelsThatStillClash,
  keepsUndecodableFileNames,
  labelsByFileName,
} from "./label_cases.ts";
import {
  drawsCardBackground,
  drawsIssueBadges,
  drawsTilesInCard,
  keepsFilterNarrow,
  keepsOwnStylesToLayout,
} from "./look_cases.ts";
import {
  addsTwoTiles,
  editsCopyOfInstanceCollection,
  keepsDraftBackAndForth,
  movesTileWithKeyboard,
  refusesEditOfRemoteCollection,
  removesTileInForm,
  restoresKeptDraft,
  savesCopy,
  showsBrokenYaml,
  showsHistoryOfStoredCollection,
} from "./edit_cases.ts";
import { opensSelectedTile, showsRefusedOpen } from "./open_cases.ts";
import {
  removesStoredCollection,
  showsNothingForInstanceCollection,
  showsRemoteCollection,
  showsStoredCollection,
} from "./user_entry_cases.ts";
import {
  clearsFilter,
  filtersTiles,
  givesTableRoles,
  labelsEncodedFileName,
  labelsFilterField,
  labelsSharedFileNames,
  saysEmptyTarget,
  saysNoTarget,
  showsEntryIssues,
  showsMissingTargetError,
  showsNoIssueListWithoutIssues,
  showsTargetCollection,
  showsTargetFormatError,
  showsTileAddresses,
} from "./viewer_cases.ts";

export default function registerViewerTests(t: ModTestRegistration): void {
  t.test("labels tiles by file name", labelsByFileName);
  t.test("decodes file names", decodesFileNames);
  t.test("keeps a file name that cannot be decoded", keepsUndecodableFileNames);
  t.test(
    "adds the parent folder to shared file names",
    addsParentForSharedFileNames,
  );
  t.test("keeps labels that still clash", keepsLabelsThatStillClash);
  t.test("filters labels ignoring letter case", filtersIgnoringCase);
  t.test(
    "keeps every tile for an empty filter",
    keepsEveryIndexForAnEmptyFilter,
  );
  t.test("shows the collection of its target", showsTargetCollection);
  t.test("shows each tile's address", showsTileAddresses);
  t.test("gives its tile table explicit table roles", givesTableRoles);
  t.test("labels tiles that share a file name", labelsSharedFileNames);
  t.test("labels an encoded file name decoded", labelsEncodedFileName);
  t.test("shows the entry issues", showsEntryIssues);
  t.test("shows no issue list without issues", showsNoIssueListWithoutIssues);
  t.test("labels its filter field", labelsFilterField);
  t.test("filters the tiles and says how many are shown", filtersTiles);
  t.test("shows every tile once the filter is empty", clearsFilter);
  t.test("opens the selected tile in the tile viewer", opensSelectedTile);
  t.test("shows a refused open", showsRefusedOpen);
  t.test("says no collection was given without a target", saysNoTarget);
  t.test("says no collection was given for an empty target", saysEmptyTarget);
  t.test(
    "shows why a missing target cannot be inspected",
    showsMissingTargetError,
  );
  t.test("shows the format error of its target", showsTargetFormatError);
  t.test("keeps its own styles to layout", keepsOwnStylesToLayout);
  t.test("draws the collection on the card background", drawsCardBackground);
  t.test("draws issue levels as badges", drawsIssueBadges);
  t.test(
    "draws the tiles in a card, with the count under the filter",
    drawsTilesInCard,
  );
  t.test("keeps the filter field to a readable width", keepsFilterNarrow);
  t.test("shows where a stored collection comes from", showsStoredCollection);
  t.test("shows where a remote collection comes from", showsRemoteCollection);
  t.test(
    "shows nothing of the kind for an instance collection",
    showsNothingForInstanceCollection,
  );
  t.test("removes a stored collection", removesStoredCollection);
  t.test(
    "Edit a copy of an instance collection",
    editsCopyOfInstanceCollection,
  );
  t.test("Edit mode for a remote collection", refusesEditOfRemoteCollection);
  t.test("History of a stored collection", showsHistoryOfStoredCollection);
  t.test("Tile removed in the form", removesTileInForm);
  t.test("Move with the keyboard", movesTileWithKeyboard);
  t.test("Broken YAML", showsBrokenYaml);
  t.test("Two tiles added", addsTwoTiles);
  t.test("Back and forth", keepsDraftBackAndForth);
  t.test("restores a kept draft", restoresKeptDraft);
  t.test("Save a copy", savesCopy);
}
