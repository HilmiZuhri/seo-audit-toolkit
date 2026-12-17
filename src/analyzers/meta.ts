import { containsKeyword, createFinding } from "@/analyzers/helpers";
import type { AuditFinding, MetaFacts, ParsedPageData } from "@/types/audit";

const MIN_META_LENGTH = 70;
const MAX_META_LENGTH = 160;

export function analyzeMetaDescription(
  parsed: ParsedPageData,
  targetKeyword: string
): { facts: MetaFacts; findings: AuditFinding[] } {
  const value = parsed.metaDescription;
  const exists = Boolean(value && value.length > 0);
  const length = value ? value.length : 0;
  const hasKeywordArg = targetKeyword.trim().length > 0;
  const hasTargetKeyword = hasKeywordArg
    ? containsKeyword(value, targetKeyword)
    : null;

  const facts: MetaFacts = {
    exists,
    value,
    length,
    hasTargetKeyword,
  };

  const findings: AuditFinding[] = [];

  if (!exists) {
    findings.push(
      createFinding({
        id: "meta-description-missing",
        category: "on_page",
        type: "meta_description",
        severity: "warning",
        title: "Missing meta description",
        description: "No <meta name=\"description\"> tag with content was found.",
        evidence: "Meta description is missing or empty.",
        impact:
          "Search engines will auto-generate a snippet from page text, which may be less compelling than a crafted summary.",
        recommendation:
          "Write a clear, engaging meta description between 70 and 160 characters summarizing the page value.",
      })
    );
    return { facts, findings };
  }

  if (length < MIN_META_LENGTH) {
    findings.push(
      createFinding({
        id: "meta-description-short",
        category: "on_page",
        type: "meta_description",
        severity: "notice",
        title: "Meta description is relatively short",
        description: `The meta description is ${length} characters, below the typical ${MIN_META_LENGTH}–${MAX_META_LENGTH} character range.`,
        evidence: `Meta description (${length} chars): "${value}"`,
        impact:
          "A short description leaves snippet space unused that could encourage higher click-through rates.",
        recommendation:
          "Consider adding a brief benefit or context so the summary is closer to 120–155 characters.",
      })
    );
  } else if (length > MAX_META_LENGTH) {
    findings.push(
      createFinding({
        id: "meta-description-long",
        category: "on_page",
        type: "meta_description",
        severity: "warning",
        title: "Meta description is too long",
        description: `The meta description has ${length} characters, exceeding the ${MAX_META_LENGTH}-character guideline.`,
        evidence: `Meta description (${length} chars): "${value}"`,
        impact:
          "Descriptions over ~160 characters are frequently truncated in search results, cutting off key information.",
        recommendation:
          "Shorten the meta description and front-load the main value proposition within 155–160 characters.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "meta-description-optimal",
        category: "on_page",
        type: "meta_description",
        severity: "pass",
        title: "Meta description length is optimal",
        description: `The meta description is well-sized at ${length} characters.`,
        evidence: `Meta description (${length} chars).`,
        impact:
          "A concise description is more likely to display completely in search snippets.",
        recommendation: "No length changes needed.",
      })
    );
  }

  if (hasTargetKeyword === false) {
    findings.push(
      createFinding({
        id: "meta-keyword-missing",
        category: "on_page",
        type: "meta_description",
        severity: "notice",
        title: "Target keyword not found in meta description",
        description: `The target keyword "${targetKeyword}" was not detected in the meta description.`,
        evidence: `Meta description: "${value}".`,
        impact:
          "Matching search terms in snippets are often bolded by search engines, improving visual relevance.",
        recommendation:
          "Include the target keyword naturally if it improves clarity for searchers.",
      })
    );
  }

  return { facts, findings };
}