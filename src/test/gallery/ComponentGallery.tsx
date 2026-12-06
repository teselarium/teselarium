import type { ReactElement } from "react";
import { Button } from "../../main/Button.tsx";
import type { ButtonVariant } from "../../main/button_variants.ts";
import { Card, CardContent } from "../../main/Card.tsx";
import { Input } from "../../main/Input.tsx";

/** The page of the gallery: `#/settings/component-gallery`, a page of a section every build has. */
export const GALLERY_SECTION = "settings";
export const GALLERY_PAGE = "component-gallery";

/** Every variant of the app's button, in the order of shadcn's variants. */
const BUTTON_VARIANTS: readonly ButtonVariant[] = [
  "default",
  "secondary",
  "destructive",
  "outline",
  "ghost",
  "link",
];

function renderButton(variant: ButtonVariant): ReactElement {
  return (
    <Button
      key={variant}
      type="button"
      variant={variant}
      data-gallery-item={`button-${variant}`}
    >
      {variant}
    </Button>
  );
}

/**
 * The app's side of the parity check (e2e/theme_parity.spec.ts): each
 * wrapped component the base stylesheet mirrors, marked with
 * `data-gallery-item`. Only the e2e builds show it (see vite.config.ts); it
 * also lets a person compare the pairs by eye with the gallery test mod.
 */
export function ComponentGallery(): ReactElement {
  const buttons: ReactElement[] = [];
  for (const variant of BUTTON_VARIANTS) {
    buttons.push(renderButton(variant));
  }
  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-page-title font-semibold tracking-tight">
        Component gallery
      </h1>
      <div className="flex flex-wrap gap-2">{buttons}</div>
      <Card data-gallery-item="card">
        <CardContent>Card</CardContent>
      </Card>
      <Input aria-label="Field" data-gallery-item="input" />
    </div>
  );
}
