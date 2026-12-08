# Proposal

## Why

The app's interface repeats its patterns as copied class strings instead of naming them. An audit of `src/main/` (60 components, about 300 class names) found:

- `[overflow-wrap:anywhere]` written 39 times, though Tailwind has the `wrap-anywhere` utility;
- the same muted text 24 times (`m-0 text-sm text-muted-foreground`, `text-xs text-muted-foreground`), for seven different meanings, five of them repeated;
- the Settings rows' layout 6 times, the dialog titles' and footers' classes 4 times each, and `min-h-8` button constants in four files;
- `<CardTitle role="heading" aria-level={2}>` 6 times, patching a shadcn `div` into a heading at each call site.

The app also has two badge components with overlapping variants (shadcn's `Badge` and the project's `StatusBadge`), and its alerts differ from the mods' (no red border on errors, no small shadow). Every app alert also has the role `alert`, so assistive technology interrupts the user for a simple notice as for an error. Since `unify-app-and-mod-look`, the parity check catches such differences, but it only covers buttons, the card and the input so far.

## What Changes

- **One named part per meaning instead of copied classes** (see "User interfaces" in the principles): dialog title, description, status and footer parts for the stage dialogs, a description part for the stage popovers, a "Coming soon" label shared by the sidebar and Settings, a Settings section that renders a real heading once, shadcn's `Item` for list rows (Settings rows, user catalog rows, recently used rows), shadcn's `Field` with its description for form rows, and shadcn's `Empty` for "nothing here" messages. Each new shadcn component is generated with the pinned CLI and listed in the vendored README.
- **Built-in utilities**: `[overflow-wrap:anywhere]` becomes `wrap-anywhere`, and button heights come from one Button size instead of `min-h-8` constants.
- **One badge, one alert**: a project `Badge` with the base stylesheet's variants (`primary`, `secondary`, `outline`, `destructive`, `success`, `warning`, `tag`) replaces `StatusBadge` and direct uses of shadcn's badge, and a project `Alert` gives the destructive alert the `--tes-destructive` border, both alerts the small shadow, and the default alert the role `status`, as in mods.
- **Parity for badges and alerts**: the parity check gains every badge variant and both alerts.
- **A guard against new copies**: a unit test fails when the same class pattern appears in more than one file, unless an allow list names it as a coincidence with its reason, and when an arbitrary value has a built-in Tailwind utility.
- **Conventions**: `docs/code_conventions.md`, "UI components", states how the principles' "one component per meaning" applies here (a project component or a shadcn part, never class strings or constants copied between files, as the guard checks), and that a built-in Tailwind utility is used instead of an arbitrary value when one exists.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `theme`: new requirements make the app's badges and alerts match the base stylesheet's badges, alerts and statuses in both color schemes, and give the app's alerts the role that matches their urgency.

## Impact

- **Code**: `src/main/` components (stage dialogs, Settings, user catalog, stage bar lists), new project wrappers `Badge` and `Alert`, new vendored shadcn components (`item`, `field`, `empty`) in `src/vendor/shadcn/ui/` with the README's component table, the lint rule from `unify-app-and-mod-look` extended to badge and alert imports, `e2e/theme_parity.spec.ts`, the component gallery (`src/test/gallery/`) and the gallery test mod (`e2e/test_mods/gallery/`).
- **Docs**: `docs/code_conventions.md`, the vendored README, the theme README's vocabulary table (the app's component for each part), and `docs/modules/main/README.md`, which names `StatusBadge`.
- **Visible changes**: the app's error alerts get a red border and every alert the small shadow; screen readers announce the app's notices without interrupting; message badges from mods (the stage bar's "Mod" badge, `secondary`) are already a quiet fill since `unify-app-and-mod-look`; spacing may even out where rows move to `Item`. Everything else looks the same.
- **Phones and color schemes**: the badge and alert parity runs in light and in dark. Rows moved to `Item` keep their current layout at 360×740, checked by the existing Settings and dialog e2e tests at phone viewports.
- **Mod API**: no change.
- **Depends on**: `unify-app-and-mod-look` (wrappers, the parity check, the naming rule).
- **Out of scope**: the default mods (`add-default-mods-ui`, `rework-mosaic-editor`), and a Tailwind preset for mod authors, which would be its own change once the shared parts have proven their value.
