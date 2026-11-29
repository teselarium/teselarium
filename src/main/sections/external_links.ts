import type { SectionIcon } from "./section_registry.ts";

/** One external link of the sidebar: a row that opens a web address in a new tab. */
export interface ExternalLinkDefinition {
  /** Matches `[a-z][a-z0-9_-]*` and is unique among the links. */
  id: string;
  label: string;
  /** An `http:` or `https:` address. */
  href: string;
  icon: SectionIcon;
}

/**
 * The vanilla app's external links, in sidebar order. This is the file an
 * instantiation edits to add, remove or change a link (see
 * docs/modules/main/README.md).
 */
export const EXTERNAL_LINKS: readonly ExternalLinkDefinition[] = [
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/teselarium/teselarium",
    icon: { image: "./icons/github.svg" },
  },
];

const EXTERNAL_LINK_ID_PATTERN = /^[a-z][a-z0-9_-]*$/;

const WEB_PROTOCOLS: readonly string[] = ["http:", "https:"];

function isWebAddress(href: string): boolean {
  try {
    return WEB_PROTOCOLS.includes(new URL(href).protocol);
  } catch {
    return false;
  }
}

function checkLinkId(id: string, seenIds: Set<string>): string | null {
  if (!EXTERNAL_LINK_ID_PATTERN.test(id)) {
    return `External link "${id}": the id must match [a-z][a-z0-9_-]*.`;
  }
  if (seenIds.has(id)) {
    return `External link "${id}": the id is a duplicate. Each external link id must be unique.`;
  }
  return null;
}

function checkLinkLabel(link: ExternalLinkDefinition): string | null {
  if (link.label.trim() === "") {
    return `External link "${link.id}": the label is empty.`;
  }
  return null;
}

function checkLinkAddress(link: ExternalLinkDefinition): string | null {
  if (!isWebAddress(link.href)) {
    return `External link "${link.id}": the address "${link.href}" must be an http: or https: address.`;
  }
  return null;
}

/**
 * The rule errors of the external links, each naming its link, or none. A
 * broken list is a mistake of whoever edited it, so the app does not start.
 */
export function validateExternalLinks(
  links: readonly ExternalLinkDefinition[],
): string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  for (const link of links) {
    const found = [
      checkLinkId(link.id, seenIds),
      checkLinkLabel(link),
      checkLinkAddress(link),
    ];
    for (const error of found) {
      if (error !== null) {
        errors.push(error);
      }
    }
    seenIds.add(link.id);
  }
  return errors;
}
