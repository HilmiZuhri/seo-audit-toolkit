import { containsKeyword, createFinding } from "@/analyzers/helpers";
import type { AuditFinding, ParsedPageData, TitleFacts } from "@/types/audit";

const MIN_TITLE_LENGTH = 30;
const MAX_TITLE_LENGTH = 60;

export function analyzeTitle(
  parsed: ParsedPageData,
  targetKeyword: string
): { facts: TitleFacts; findings: AuditFinding[] } {
  const value = parsed.title;
  const exists = Boolean(value && value.length > 0);
  const length = value ? value.length : 0;
  const hasKeywordArg = targetKeyword.trim().length > 0;
  const hasTargetKeyword = hasKeywordArg
    ? containsKeyword(value, targetKeyword)
    : null;

  const facts: TitleFacts = {
    exists,
    value,
    length,
    hasTargetKeyword,
  };

  const findings: AuditFinding[] = [];

  if (!exists) {
    findings.push(
      createFinding({
        id: "title-missing",
        category: "on_page",
        type: "title",
        severity: "critical",
        title: "Missing page title tag",
        description: "No <title> element with text content was found on this page.",
        evidence: "<title> is missing or empty.",
        impact:
          "Search engines rely heavily on the title tag to understand page topic and display the primary clickable headline in search results.",
        recommendation:
          "Add a unique, descriptive <title> tag between 30 and 60 characters that clearly summarizes the page.",
      })
    );
    return { facts, findings };
  }

  if (length < MIN_TITLE_LENGTH) {
    findings.push(
      createFinding({
        id: "title-too-short",
        category: "on_page",
        type: "title",
        severity: "warning",
        title: "Title tag is too short",
        description: `The page title has ${length} characters, which is below the recommended minimum of ${MIN_TITLE_LENGTH}.`,
        evidence: `Title: "${value}" (${length} characters).`,
        impact:
          "A very short title may miss opportunities to communicate page context and attract clicks in search results.",
        recommendation:
          "Expand the title with relevant context or value propositions while keeping it concise (30–60 characters).",
      })
    );
  } else if (length > MAX_TITLE_LENGTH) {
    findings.push(
      createFinding({
        id: "title-too-long",
        category: "on_page",
        type: "title",
        severity: "warning",
        title: "Title tag may be truncated in search results",
        description: `The page title has ${length} characters, exceeding the typical ${MAX_TITLE_LENGTH}-character display limit.`,
        evidence: `Title: "${value}" (${length} characters).`,
        impact:
          "Search engines often truncate long titles with an ellipsis, potentially hiding important words.",
        recommendation:
          "Trim unnecessary words and place the most important topic near the beginning (aim for 30–60 characters).",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "title-optimal",
        category: "on_page",
        type: "title",
        severity: "pass",
        title: "Title tag length is within recommended range",
        description: `The title tag is present and well-sized at ${length} characters.`,
        evidence: `Title: "${value}" (${length} characters).`,
        impact:
          "A concise, descriptive title displays cleanly across most desktop and mobile search snippets.",
        recommendation: "Keep monitoring click-through performance and uniqueness across pages.",
      })
    );
  }

  if (hasTargetKeyword === false) {
    findings.push(
      createFinding({
        id: "title-keyword-missing",
        category: "on_page",
        type: "title",
        severity: "notice",
        title: "Target keyword not found in title tag",
        description: `The target keyword "${targetKeyword}" does not appear in the <title> tag.`,
        evidence: `Title: "${value}".`,
        impact:
          "Including the primary topic phrase naturally in the title helps users immediately confirm relevance.",
        recommendation:
          "Consider incorporating the target keyword naturally into the title if it fits the reader's intent.",
      })
    );
  }

  return { facts, findings };
}