import { Eye } from "lucide-react";
import type { ReactElement } from "react";
import { Alert, AlertDescription } from "../../main/Alert.tsx";
import { Badge } from "../../main/Badge.tsx";
import { BADGE_VARIANTS } from "../../main/badge_variants.ts";
import type { BadgeVariant } from "../../main/badge_variants.ts";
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

function renderBadge(variant: BadgeVariant): ReactElement {
  return (
    <Badge
      key={variant}
      variant={variant}
      data-gallery-item={`badge-${variant}`}
    >
      {variant}
    </Badge>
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
  const badges: ReactElement[] = [];
  for (const variant of BADGE_VARIANTS) {
    badges.push(renderBadge(variant));
  }
  return (
    <div className="flex flex-col gap-6 p-6">
      <h1 className="text-page-title font-semibold tracking-tight">
        Component gallery
      </h1>
      <div className="flex flex-wrap gap-2">
        {buttons}
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="View"
          data-gallery-item="button-icon"
        >
          <Eye aria-hidden="true" />
        </Button>
      </div>
      <Card data-gallery-item="card">
        <CardContent>Card</CardContent>
      </Card>
      <Input aria-label="Field" data-gallery-item="input" />
      <div className="flex flex-wrap gap-2">{badges}</div>
      <Alert variant="destructive" data-gallery-item="alert-destructive">
        <AlertDescription>Alert</AlertDescription>
      </Alert>
      <Alert data-gallery-item="alert-default">
        <AlertDescription>Status</AlertDescription>
      </Alert>
    </div>
  );
}
