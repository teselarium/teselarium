import { afterEach, describe, expect, it } from "vitest";
import {
  buildEditTabs,
  listenToEditTabs,
  selectEditTab,
  setFormReadable,
} from "./edit_tabs.ts";
import type { EditTab } from "./edit_tabs.ts";
import { buildKeptDraftOffer, buildDraftKey } from "./kept_draft.ts";
import { buildSaveBar, buildSaveButton } from "./save_bar.ts";
import {
  buildProblemList,
  buildSourceText,
  renderProblems,
} from "./source_tab.ts";
import { clearDocument } from "./test_document.ts";

afterEach(clearDocument);

function doNothing(): void {
  // A handler the test does not follow.
}

describe("buildEditTabs", function describeEditTabs(): void {
  it("names the source tab and its panel after its user's label", function namesSourceTab(): void {
    const tabs = buildEditTabs("Markdown");

    expect(tabs.list.getAttribute("aria-label")).toBe("Draft views");
    expect(tabs.sourceTab.textContent).toBe("Markdown");
    expect(tabs.sourceTab.id).toBe("draft-markdown-tab");
    expect(tabs.sourcePanel.id).toBe("draft-markdown");
    expect(tabs.formPanel.getAttribute("aria-labelledby")).toBe(
      "draft-form-tab",
    );
  });

  it("selects one tab and shows its panel only", function selectsTab(): void {
    const tabs = buildEditTabs("YAML");
    const pressed: EditTab[] = [];
    function recordTab(tab: EditTab): void {
      pressed.push(tab);
    }
    listenToEditTabs(tabs, recordTab);

    tabs.sourceTab.click();
    selectEditTab(tabs, "source");

    expect(pressed).toEqual(["source"]);
    expect(tabs.sourceTab.getAttribute("aria-selected")).toBe("true");
    expect(tabs.formTab.getAttribute("aria-selected")).toBe("false");
    expect(tabs.formPanel.hidden).toBe(true);
    expect(tabs.sourcePanel.hidden).toBe(false);
  });

  it("disables the Form tab with the reason, naming the source", function disablesForm(): void {
    const tabs = buildEditTabs("YAML");

    setFormReadable(tabs, false, "Line 3: YAML: bad indentation");

    expect(tabs.formTab.disabled).toBe(true);
    expect(tabs.formNote.textContent).toBe(
      "The form is unavailable until the YAML can be read: Line 3: YAML: bad indentation",
    );
    setFormReadable(tabs, true, null);
    expect(tabs.formTab.disabled).toBe(false);
    expect(tabs.formNote.childElementCount).toBe(0);
  });
});

describe("the source tab", function describeSourceTab(): void {
  it("is a named monospace textarea", function buildsTextarea(): void {
    const textarea = buildSourceText("Collection file");

    expect(textarea.name).toBe("content");
    expect(textarea.dataset.tesVariant).toBe("code");
    expect(textarea.getAttribute("aria-label")).toBe("Collection file");
  });

  it("lists errors, then warnings, each with its line when it has one", function listsProblems(): void {
    const list = buildProblemList();

    renderProblems(
      list,
      [{ message: "YAML: bad indentation", line: 3 }],
      [{ message: "Entry 2 is listed twice", line: null }],
    );

    const items = list.querySelectorAll("li");
    expect(list.hidden).toBe(false);
    expect(items[0].dataset.problem).toBe("error");
    expect(items[0].textContent).toBe("Error Line 3: YAML: bad indentation");
    expect(items[1].dataset.problem).toBe("warning");
    expect(items[1].textContent).toBe("Warning Entry 2 is listed twice");
    renderProblems(list, [], []);
    expect(list.hidden).toBe(true);
  });
});

describe("buildSaveBar", function describeSaveBar(): void {
  it("holds the status, then Save and Cancel in the Draft form", function buildsBar(): void {
    const status = document.createElement("output");
    const bar = buildSaveBar({
      status,
      saveButton: buildSaveButton(),
      handleSave: doNothing,
      handleCancel: doNothing,
    });

    expect(bar.dataset.tesPart).toBe("action-bar");
    expect(bar.firstElementChild).toBe(status);
    const buttons = bar.querySelectorAll('form[aria-label="Draft"] > button');
    expect(buttons[0].textContent).toBe("Save");
    expect(buttons[0].getAttribute("type")).toBe("submit");
    expect(buttons[1].textContent).toBe("Cancel");
  });
});

describe("kept drafts", function describeKeptDrafts(): void {
  it("offers Restore draft and Discard for the entry's kind", function offersDraft(): void {
    const parts = buildKeptDraftOffer({
      entryName: "collection",
      handleRestore: doNothing,
      handleDiscard: doNothing,
    });

    expect(parts[0].textContent).toBe(
      "A draft of this collection was kept from your last visit.",
    );
    expect(parts[1].getAttribute("aria-label")).toBe("Kept draft");
    expect(parts[1].textContent).toBe("Restore draftDiscard");
  });

  it("keys each entry's draft apart", function keysDrafts(): void {
    const target = "teselarium-browser:///r1/laureates/collection.yaml";

    expect(buildDraftKey("edit", target)).toBe(`draft:${target}`);
    expect(buildDraftKey("copy", target)).toBe(`draft:copy:${target}`);
  });
});
