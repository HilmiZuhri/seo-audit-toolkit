import { createFinding } from "@/analyzers/helpers";
import type {
  AuditFinding,
  HeadingsFacts,
  HeadingTag,
  ParsedPageData,
} from "@/types/audit";

export function analyzeHeadings(parsed: ParsedPageData): {
  facts: HeadingsFacts;
  findings: AuditFinding[];
} {
  const counts: Record<HeadingTag, number> = {
    h1: 0,
    h2: 0,
    h3: 0,
    h4: 0,
    h5: 0,
    h6: 0,
  };

  const h1Texts: string[] = [];
  let emptyHeadingsCount = 0;
  const hierarchySkips: string[] = [];

  for (let i = 0; i < parsed.headings.length; i += 1) {
    const current = parsed.headings[i];
    counts[current.tag] += 1;

    if (current.tag === "h1" && current.text) {
      h1Texts.push(current.text);
    }

    if (!current.text) {
      emptyHeadingsCount += 1;
    }

    if (i > 0) {
      const previous = parsed.headings[i - 1];
      if (current.level - previous.level > 1) {
        hierarchySkips.push(`${previous.tag.toUpperCase()} -> ${current.tag.toUpperCase()}`);
      }
    }
  }

  const facts: HeadingsFacts = {
    totalHeadings: parsed.headings.length,
    counts,
    h1Texts,
    emptyHeadingsCount,
    hierarchySkips,
  };

  const findings: AuditFinding[] = [];

  if (counts.h1 === 0) {
    findings.push(
      createFinding({
        id: "headings-missing-h1",
        category: "on_page",
        type: "headings",
        severity: "critical",
        title: "Missing H1 heading",
        description: "The page does not contain an <h1> element.",
        evidence: `Found 0 <h1> tags out of ${facts.totalHeadings} total headings.`,
        impact:
          "Screen readers and search engines use the H1 to identify the main topic of the page.",
        recommendation:
          "Add a single, clear <h1> heading at the top of the main content describing the page topic.",
      })
    );
  } else if (counts.h1 > 1) {
    findings.push(
      createFinding({
        id: "headings-multiple-h1",
        category: "on_page",
        type: "headings",
        severity: "warning",
        title: "Multiple H1 headings detected",
        description: `The page contains ${counts.h1} <h1> tags.`,
        evidence: `H1 texts: ${h1Texts.map((t) => `"${t}"`).join(", ") || "(empty)"}`,
        impact:
          "Multiple H1 tags can dilute the primary page hierarchy and confuse assistive technologies.",
        recommendation:
          "Use one primary <h1> for the main page title and demote secondary headings to <h2> or <h3>.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "headings-single-h1",
        category: "on_page",
        type: "headings",
        severity: "pass",
        title: "Single H1 heading properly used",
        description: "The page has exactly one <h1> heading.",
        evidence: `H1: "${h1Texts[0] ?? ""}"`,
        impact: "Establishes a clear primary heading for both users and crawlers.",
        recommendation: "Keep one descriptive H1 per page.",
      })
    );
  }

  if (emptyHeadingsCount > 0) {
    findings.push(
      createFinding({
        id: "headings-empty",
        category: "on_page",
        type: "headings",
        severity: "warning",
        title: "Empty heading tags found",
        description: `Detected ${emptyHeadingsCount} heading tag(s) without visible text.`,
        evidence: `${emptyHeadingsCount} empty heading element(s) in DOM.`,
        impact:
          "Empty headings create confusing navigation landmarks for screen readers and offer zero semantic value.",
        recommendation:
          "Remove empty heading tags or replace decorative headings with styled <p> or <span> elements.",
      })
    );
  }

  if (hierarchySkips.length > 0) {
    findings.push(
      createFinding({
        id: "headings-hierarchy-skip",
        category: "on_page",
        type: "headings",
        severity: "notice",
        title: "Heading hierarchy skips levels",
        description: "Some headings jump over intermediate levels (e.g. H1 directly to H3).",
        evidence: `Detected skips: ${hierarchySkips.slice(0, 5).join(", ")}`,
        impact:
          "Skipped heading levels make document outlines harder to scan for both readers and accessibility tools.",
        recommendation:
          "Structure headings sequentially (H1 -> H2 -> H3) without skipping levels.",
      })
    );
  }

  if (counts.h1 > 0 && counts.h2 === 0 && facts.totalHeadings <= 1) {
    findings.push(
      createFinding({
        id: "headings-no-subheadings",
        category: "on_page",
        type: "headings",
        severity: "notice",
        title: "No H2 subheadings found",
        description: "The page has no <h2> subheadings to break up sections.",
        evidence: `H1: ${counts.h1}, H2: 0.`,
        impact:
          "Subheadings improve scannability and help clarify content subsections.",
        recommendation:
          "Use <h2> tags to organize major sections if the page has multiple topics.",
      })
    );
  }

  return { facts, findings };
}