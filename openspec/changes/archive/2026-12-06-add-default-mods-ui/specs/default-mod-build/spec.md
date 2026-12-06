# Spec Delta

## MODIFIED Requirements

### Requirement: Default mods source folder
The repository SHALL keep the default mods' source in a top-level `default_mods/` folder, one subfolder per mod named after the mod. The app SHALL serve each subfolder at `./default_mods/<name>/`, in the dev server and in the built site's `default_mods/<name>/`. Files at the root of `default_mods/` SHALL NOT be mods and SHALL NOT be served. The subfolder `default_mods/ui/` SHALL NOT be a mod and SHALL NOT be served.

#### Scenario: Viewer served from its source folder
- **WHEN** the repository has `default_mods/mod_viewer/mod_conf.yaml` and the app is built
- **THEN** the built site has `default_mods/mod_viewer/mod_conf.yaml`
- **AND** the dev server answers `/default_mods/mod_viewer/mod_conf.yaml` with the same content

#### Scenario: Root files are not served
- **WHEN** the repository has `default_mods/README.md` and `default_mods/mod_api.d.ts`, and the app is built
- **THEN** the built site has no `default_mods/README.md` and no `default_mods/mod_api.d.ts`

#### Scenario: The interface folder is not served
- **WHEN** the repository has `default_mods/ui/` and the app is built
- **THEN** the built site has no `default_mods/ui/`, and the dev server answers `/default_mods/ui/` and any file under it with HTTP 404

## ADDED Requirements

### Requirement: Default mods share an interface folder
A default mod's source SHALL be able to import files of `default_mods/ui/`, which the build bundles into the mod's own entry points. An import of any other file outside the mod's folder and outside `node_modules/` SHALL fail the build with an error that names the mod folder and the imported file.

#### Scenario: Import from the interface folder
- **WHEN** `default_mods/mod_viewer/src/main.ts` imports a module of `default_mods/ui/` and the app is built
- **THEN** the build succeeds, and the built `default_mods/mod_viewer/main.js` holds that module's code and imports no file

#### Scenario: Import from another mod
- **WHEN** `default_mods/mod_viewer/src/main.ts` imports `../../mod_explorer/src/main.ts` and the app is built
- **THEN** the build fails with an error that names `default_mods/mod_viewer/` and `mod_explorer/src/main.ts`

### Requirement: Interface changes rebuild the default mods in dev
When a file of `default_mods/ui/` changes while the dev server runs, the dev server SHALL build again every default mod that imports it, so reopening any of them runs the changed code without a restart.

#### Scenario: Changed part
- **WHEN** the dev server runs, the mod viewer was opened, and a module of `default_mods/ui/` that the mod viewer imports changes
- **THEN** reopening the mod viewer runs the changed module's code
