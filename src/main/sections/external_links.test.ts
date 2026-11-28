import { Link } from "lucide-react";
import { describe, expect, it } from "vitest";
import { EXTERNAL_LINKS, validateExternalLinks } from "./external_links.ts";
import type { ExternalLinkDefinition } from "./external_links.ts";

function buildLink(
  overrides: Partial<ExternalLinkDefinition> = {},
): ExternalLinkDefinition {
  const link: ExternalLinkDefinition = {
    id: "github",
    label: "GitHub",
    href: "https://github.com/teselarium/teselarium",
    icon: { lucide: Link },
    ...overrides,
  };
  return link;
}

describe("validateExternalLinks", () => {
  it("accepts a valid list", () => {
    const links = [
      buildLink(),
      buildLink({ id: "intranet", href: "http://intranet.example/home" }),
    ];
    expect(validateExternalLinks(links)).toEqual([]);
  });

  it("accepts an empty list", () => {
    expect(validateExternalLinks([])).toEqual([]);
  });

  it("names a link whose id breaks the pattern", () => {
    const errors = validateExternalLinks([buildLink({ id: "My GitHub" })]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"My GitHub"');
    expect(errors[0]).toContain("[a-z][a-z0-9_-]*");
  });

  it("names a link whose id is a duplicate", () => {
    const errors = validateExternalLinks([buildLink(), buildLink()]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"github"');
    expect(errors[0]).toContain("duplicate");
  });

  it("names a link whose label is empty", () => {
    const errors = validateExternalLinks([buildLink({ label: "  " })]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"github"');
    expect(errors[0]).toContain("label is empty");
  });

  it("names a link whose address is not a web address", () => {
    const errors = validateExternalLinks([
      buildLink({ href: "javascript:alert(1)" }),
    ]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('"github"');
    expect(errors[0]).toContain("http: or https:");
  });

  it("names a link whose address is not an address at all", () => {
    const errors = validateExternalLinks([buildLink({ href: "github" })]);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("http: or https:");
  });

  it("returns one error per broken rule", () => {
    const errors = validateExternalLinks([
      buildLink({ label: "", href: "ftp://example.com" }),
    ]);
    expect(errors).toHaveLength(2);
  });
});

describe("EXTERNAL_LINKS", () => {
  it("passes validateExternalLinks", () => {
    expect(validateExternalLinks(EXTERNAL_LINKS)).toEqual([]);
  });

  it("holds the GitHub link", () => {
    expect(EXTERNAL_LINKS).toHaveLength(1);
    expect(EXTERNAL_LINKS[0]?.id).toBe("github");
    expect(EXTERNAL_LINKS[0]?.label).toBe("GitHub");
    expect(EXTERNAL_LINKS[0]?.href).toBe(
      "https://github.com/teselarium/teselarium",
    );
  });
});
