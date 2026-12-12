# Spec Delta

## MODIFIED Requirements

### Requirement: Assets next to the mod
A mod SHALL be able to load images, media, fonts and stylesheets from its own folder at the URLs `engine.assetUrl` answers, without declaring a permission, wherever the mod is served from, stored in this browser included. A mod that is not stored SHALL also be able to load them by resolving their paths against `context.mod.source`.

#### Scenario: Asset of a mod from the app's origin
- **WHEN** a mod served from the app's origin shows an image at `engine.assetUrl("./icon.svg")`
- **THEN** the image loads and no issue is reported

#### Scenario: Asset of a mod from another origin
- **WHEN** the mod at `https://mods.example.net/probe/mod_conf.yaml` shows an image at `engine.assetUrl("./icon.svg")`
- **THEN** the image loads from `https://mods.example.net/probe/icon.svg` and no issue is reported

## ADDED Requirements

### Requirement: Stored mods are mods from another site
A mod whose file is stored in this browser SHALL be granted its declared permissions as a mod from another origin is: only those the user allows (see `site-consent`), with a warning issue for each one not granted. Its site decisions SHALL be remembered under its `teselarium-browser:` address.

#### Scenario: Stored mod with a show permission
- **WHEN** a stored mod that declares `show` for `https://upload.wikimedia.org` is opened
- **THEN** the site consent dialog asks for it, and images from that host load only if the user allows it

#### Scenario: Stored mod without permissions
- **WHEN** a stored mod that declares no permissions is opened
- **THEN** it runs with the default content policy, and no permission issue is reported

### Requirement: Assets of a stored mod
For a stored mod, the app SHALL deliver to its frame, before it is mounted, the bytes of its assets (see "Kinds of mod assets" in `browser-media`), as `browser-media` delivers stored media. The frame SHALL make one `blob:` URL of its own for each, which `engine.assetUrl` answers. Stored files SHALL NOT be added to the frame's content policy.

#### Scenario: Stored icon
- **WHEN** a stored mod shows the image at `engine.assetUrl("./icon.svg")`
- **THEN** the stored `icon.svg` shows, and no request for a `teselarium-browser:` address leaves the frame

#### Scenario: Asset resolved against the source
- **WHEN** a stored mod shows an image at `new URL("./icon.svg", context.mod.source)`
- **THEN** nothing loads, and the request is reported as blocked
