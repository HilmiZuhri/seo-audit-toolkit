import { createFinding } from "@/analyzers/helpers";
import type { AuditFinding, LinksFacts, ParsedPageData } from "@/types/audit";

const GENERIC_ANCHORS = new Set([
  "click here",
  "here",
  "read more",
  "learn more",
  "more",
  "link",
  "this",
  "details",
  "continue",
]);

export function analyzeLinks(parsed: ParsedPageData): {
  facts: LinksFacts;
  findings: AuditFinding[];
} {
  let internalCount = 0;
  let externalCount = 0;
  let noFollowExternalCount = 0;
  let emptyAnchorCount = 0;
  let genericAnchorCount = 0;

  for (const link of parsed.links) {
    if (link.type === "internal") {
      internalCount += 1;
    } else {
      externalCount += 1;
      if (link.isNoFollow) {
        noFollowExternalCount += 1;
      }
    }

    const normalizedAnchor = link.text.trim().toLowerCase();
    if (!normalizedAnchor) {
      emptyAnchorCount += 1;
    } else if (GENERIC_ANCHORS.has(normalizedAnchor)) {
      genericAnchorCount += 1;
    }
  }

  const facts: LinksFacts = {
    totalLinks: parsed.links.length,
    internalCount,
    externalCount,
    noFollowExternalCount,
    emptyAnchorCount,
    genericAnchorCount,
  };

  const findings: AuditFinding[] = [];

  if (internalCount === 0) {
    findings.push(
      createFinding({
        id: "links-no-internal",
        category: "links",
        type: "links",
        severity: "warning",
        title: "No internal links detected",
        description: "The page has 0 internal links pointing to other pages on the same domain.",
        evidence: `Internal links: 0, External links: ${externalCount}.`,
        impact:
          "Internal links help crawlers discover related pages and guide visitors through your site architecture.",
        recommendation:
          "Add contextual internal links to relevant pages or navigation hubs on your domain.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "links-internal-present",
        category: "links",
        type: "links",
        severity: "pass",
        title: "Internal links present",
        description: `Found ${internalCount} internal link(s) on the page.`,
        evidence: `Internal: ${internalCount}, External: ${externalCount}.`,
        impact: "Supports site crawlability and user navigation.",
        recommendation: "Ensure anchor texts clearly describe the destination page.",
      })
    );
  }

  if (emptyAnchorCount > 0) {
    findings.push(
      createFinding({
        id: "links-empty-anchor",
        category: "links",
        type: "links",
        severity: "warning",
        title: "Links with empty anchor text",
        description: `${emptyAnchorCount} link(s) have no readable anchor text or accessible label.`,
        evidence: `${emptyAnchorCount} of ${facts.totalLinks} links lack anchor text.`,
        impact:
          "Screen readers and search engines cannot tell what the linked page is about without anchor text.",
        recommendation:
          "Add descriptive link text, an aria-label, or alt text on linked images.",
      })
    );
  }

  if (genericAnchorCount > 0) {
    findings.push(
      createFinding({
        id: "links-generic-anchor",
        category: "links",
        type: "links",
        severity: "notice",
        title: "Generic anchor text detected",
        description: `${genericAnchorCount} link(s) use generic labels like "click here" or "read more".`,
        evidence: `${genericAnchorCount} generic anchor(s) found.`,
        impact:
          "Generic anchor text misses an opportunity to provide semantic context about the target URL.",
        recommendation:
          "Replace generic phrases with descriptive anchor text explaining what the link leads to.",
      })
    );
  }

  return { facts, findings };
}