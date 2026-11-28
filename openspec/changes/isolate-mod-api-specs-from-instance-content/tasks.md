# Tasks

Apply after `isolate-tests-from-instance-content`: these tasks use its fixtures, its guards and its `instance-content` runs.

## 1. Tests of the reworded scenarios

- [ ] 1.1 For each reworded scenario of `mod-engine-api` (see its delta), find the unit and e2e tests named after it (`rg` with the scenario's name in `src/` and `e2e/`). Check that each test does what the new steps say, on fixtures. A test that still reads a sample, or asserts a sample's title, score or field, moves to a fixture with the property the step names. Verify with `npx vitest run src/lib/core/engine` and `npx playwright test e2e/mod_engine_api.spec.ts`, and that the tests of "Vanilla catalog" and "Default mosaic entry" compare with the vanilla instance catalog's entries, read from it, not with fixed sample addresses.
- [ ] 1.2 Do the same for the reworded scenarios of `mod-loading`, `mod-api-version` and `mod-theme`, whose tests use the book list fixture mod or any mod in place of the sample. Verify with `npx vitest run src/lib/mod` and `npx playwright test e2e/mod_api_version.spec.ts e2e/mod_theme.spec.ts`.

## 2. Changeset and verification

- [ ] 2.1 Add `.changeset/isolate-mod-api-specs-from-instance-content.md` with a patch bump, following the "Bump rule" of `docs/releasing.md`, and the summary "The mod API specs no longer name the shipped samples." Verify with `npx changeset status`.
- [ ] 2.2 On a clean install (`npm ci`), run `npm run build`, `npm run test`, `npm run lint`, `npm run format:check` and `npm run test:e2e`. Since the change touches the mod API specs, also run `npm run test:instance-content` and `npm run test:e2e:instance-content`. Verify that all pass.

## Workflow follow-up

- Archive the change once it is reviewed. It and `isolate-tests-from-instance-content` modify different requirements, so either can be archived first.
- After this change and `isolate-core-specs-from-instance-content` are archived, propose the change that renames the scenarios that still mention a sample.
