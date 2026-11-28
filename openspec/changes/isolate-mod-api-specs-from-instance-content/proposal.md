# Proposal

## Why

The mod API specs still describe instance content in their scenarios: the sample book list mod and its collection, the country map's laureates, the vanilla catalog's entries and `nobel_laureates_map.yaml`. Tests are named after scenarios and written from them, so a scenario that names a sample invites a test that reads it. That is how the coupling kept coming back (see `isolate-tests-from-instance-content`, "Why").

Some of these scenarios already run on unit fixtures that copy the samples' names, such as `fixtures/mods/book_list`. Their wording still says "the sample", which points readers at the shipped files.

## What Changes

- The scenarios of the requirements below name the property they need instead of a sample: "a mod with a tile type, opened with a collection of three tiles of that type" in place of "the sample book list mod with the sample collection". The behavior they describe does not change.
- Scenarios that check the vanilla catalog check what it lists, not which samples it lists.
- Addresses under `fixtures/` stay: they are test-owned.
- Example strings stay: a tile named `kallocain.md` in an address that nothing reads, or the link text `https://en.wikipedia.org/wiki/Bob_Dylan`.
- Scenario names stay the same, because a modified requirement keeps its scenarios' names. A separate change, after this one and `isolate-core-specs-from-instance-content` are archived, renames the scenarios that still mention a sample.
- Tests named after a reworded scenario are checked against its new steps, and moved to fixtures when they still read a sample.
- Out of scope: the core specs that are not mod API specs, which `isolate-core-specs-from-instance-content` rewords.

Phone viewport and color schemes: no interface or layout changes, so this does not apply.

Mod API version: **none**. These are mod API specs, but no method, event, mount context key, mod file key or permission changes. A mod observes the same behavior. The scenarios now describe it without naming the samples.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mod-engine-api`: the scenarios of "A collection is optional", "Mods receive only tiles of their type", "Storage slots are separate per mod and context", "Tiles changed event", "Engine messages are plain data", "Notify the user", "Mods receive only collection issues", "Inspect a collection", "A mosaic's aliases rename tile fields", "Read the catalog", "Provenance in the catalog" and "Validation result" no longer name the samples.
- `mod-loading`: the scenarios of "One mod, one source", "Mod file format", "Permission declarations" and "Loaded mods are plain data" name the book list fixture mod, not the sample.
- `mod-api-version`: the scenarios of "API version in the mount context" and "Inspect reports the API range" no longer open the sample book list mod.
- `mod-theme`: the scenarios of "Theme in the mount context" no longer open the sample book list mod.

## Impact

- The specs listed above, through their deltas.
- Unit and e2e tests named after the reworded scenarios, only where they still read a sample.
- No change to the app, its mods, the samples or the mod API. A patch changeset says that the mod API specs no longer name the samples.
- Order: apply after `isolate-tests-from-instance-content`, whose guards and fixtures the tests use. The two changes modify different requirements, so they can be archived in either order.
