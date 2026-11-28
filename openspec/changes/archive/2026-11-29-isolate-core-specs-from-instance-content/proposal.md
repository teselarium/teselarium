# Proposal

## Why

The core specs that are not mod API specs still describe instance content in their scenarios. They name the sample mods, collections and mosaics, their titles, the laureates' 17 tiles, and which samples the vanilla catalog lists, in which order. Tests are named after scenarios and written from them, so such a scenario invites a test that reads the samples. `isolate-tests-from-instance-content` and `isolate-mod-api-specs-from-instance-content` removed the coupling from the tests and from the mod API specs. This change does the same for the remaining core specs.

Several of these scenarios already run on unit fixtures that copy the samples' names, such as "the sample collection" for `fixtures/tiles/books_collection.yaml`. Their wording still says "sample", which points readers at the shipped files. Others name `./samples/...` addresses that their tests stopped using when `isolate-tests-from-instance-content` moved them to neutral addresses, so the spec and the test no longer agree.

## What Changes

- The scenarios of the requirements below name the property they need instead of a sample: "a mosaic whose aliases make every tile of its collection match its mod's tile type" in place of "Nobel laureates on the map". Where a scenario needs addresses, it uses neutral ones, such as `./mods/notes`. The behavior they describe does not change.
- "The sample collection", "a sample tile" and "the sample mod", where they mean unit fixtures, become "the books fixture collection", "a fixture tile" and "a mod".
- The scenarios of the vanilla configs (the mod, collection and mosaic explorers', the vanilla catalog's) check what the vanilla catalog lists, not the samples' titles. As `docs/code_conventions.md`, "Tests" says, they check structure, not wording.
- `catalog`'s "Vanilla instance catalog" keeps only its general rule: the vanilla catalog lists the shipped samples' mods, collections and mosaics, and no default mod, fixture, collection of a mod or default mosaic. The exact list and its order move to `sample-mosaics`, next to the samples it names, as a new requirement.
- Addresses under `fixtures/` stay: they are test-owned. So do example strings that nothing reads, such as `nobel_map.yaml` as an imported file's name, and the tile viewer's own fixture tile `Kallocain`.
- Scenario names stay the same, because a modified requirement keeps its scenarios' names. A later change renames the scenarios that still mention a sample.
- Tests named after a reworded scenario are checked against its new steps.
- Out of scope: the scenario names, and the unit fixture constants in `src/test/sample_mods.ts` (`SAMPLE_MOD_SOURCE` and the others), which the rename change takes up.

Phone viewport and color schemes: no interface or layout changes. The phone viewport and color scheme scenarios keep their viewports and schemes, and only their mosaics and collections are described by property.

Mod API version: **none**. No mod API spec changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `catalog`: the scenarios no longer name the samples, and "Vanilla instance catalog" keeps only its general rule.
- `sample-mosaics`: gains "Samples in the vanilla catalog", the exact list and order that leaves `catalog`.
- `default-mods`: the scenarios of the mod explorer and viewer, the theme look, the vanilla configs, the collection and mosaic viewers, the stacked tables and the tile viewer's position no longer name the samples.
- `mod-stage`: the scenarios of the history, the mosaic and `sites` run links, the reload of a mosaic's tiles and the combinations no longer name the samples.
- `mod-sandbox`: "Sites from a mosaic" no longer names Flashcards and the books' mosaic.
- `recently-used`: the scenarios no longer name the sample mods, collections and mosaics.
- `mosaic-editing`: the scenarios of the hints, saving, copies and mosaics from a combination no longer name the samples.
- `mosaic-loading`: "Mod and collection resolve against the mosaic file" uses neutral addresses.
- `collection-loading`: "Resolve the collection location" uses neutral addresses, and "the sample collection" becomes the books fixture collection.
- `collection-validation`, `tile-loading`, `tile-validation`: "sample" becomes "fixture" where the scenarios mean unit fixtures.
- `mod-check`, `tile-bodies`: a scenario no longer names "the sample mod".

## Impact

- The specs listed above, through their deltas.
- Unit and e2e tests named after the reworded scenarios, only where they still read a sample or assert a sample's title, score or field.
- No change to the app, its mods, the samples or the mod API. A patch changeset says that the core specs no longer name the shipped samples.
