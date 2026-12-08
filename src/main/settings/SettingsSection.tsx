import type { ReactElement, ReactNode } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../Card.tsx";

interface SettingsSectionProps {
  title: string;
  /** What the section's settings do, under its title. */
  description?: ReactNode;
  children: ReactNode;
}

/**
 * One section of the Settings page: a card whose title is a real level 2
 * heading, under the page's `<h1>`. shadcn's `CardTitle` is a `<div>`, so the
 * heading goes inside it.
 */
export function SettingsSection({
  title,
  description,
  children,
}: SettingsSectionProps): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
        {description === undefined ? null : (
          <CardDescription>{description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}
