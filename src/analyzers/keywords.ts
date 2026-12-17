import {
  containsKeyword,
  countKeywordOccurrences,
  createFinding,
  extractWords,
} from "@/analyzers/helpers";
import type { AuditFinding, KeywordFacts, ParsedPageData } from "@/types/audit";

export function analyzeKeywords(
  parsed: ParsedPageData,
  targetKeyword: string
): { facts: KeywordFacts; findings: AuditFinding[] } {
  const trimmed = targetKeyword.trim();

  if (!trimmed) {
    return {
      facts: {
        provided: false,
        targetKeyword: "",
        inUrl: false,
        inTitle: false,
        inMetaDescription: false,
        inH1: false,
        inH2: false,
        inFirstParagraph: false,
        inBody: false,
        inImageAlt: false,
        occurrencesInBody: 0,
        frequencyPercent: 0,
      },
      findings: [],
    };
  }

  const h1Combined = parsed.headings
    .filter((h) => h.tag === "h1")
    .map((h) => h.text)
    .join(" ");
  const h2Combined = parsed.headings
    .filter((h) => h.tag === "h2")
    .map((h) => h.text)
    .join(" ");
  const altCombined = parsed.images
    .map((img) => img.alt ?? "")
    .join(" ");

  const inUrl = containsKeyword(
    decodeURIComponent(parsed.finalUrl).replace(/[-_/+]/g, " "),
    trimmed
  );
  const inTitle = containsKeyword(parsed.title, trimmed);
  const inMetaDescription = containsKeyword(parsed.metaDescription, trimmed);
  const inH1 = containsKeyword(h1Combined, trimmed);
  const inH2 = containsKeyword(h2Combined, trimmed);
  const inFirstParagraph = containsKeyword(parsed.content.firstParagraph, trimmed);
  const inBody = containsKeyword(parsed.content.bodyText, trimmed);
  const inImageAlt = containsKeyword(altCombined, trimmed);

  const occurrencesInBody = countKeywordOccurrences(
    parsed.content.bodyText,
    trimmed
  );
  const totalWords = extractWords(parsed.content.bodyText).length;
  const keywordWordLen = extractWords(trimmed).length || 1;
  const frequencyPercent =
    totalWords > 0
      ? Number((((occurrencesInBody * keywordWordLen) / totalWords) * 100).toFixed(2))
      : 0;

  const facts: KeywordFacts = {
    provided: true,
    targetKeyword: trimmed,
    inUrl,
    inTitle,
    inMetaDescription,
    inH1,
    inH2,
    inFirstParagraph,
    inBody,
    inImageAlt,
    occurrencesInBody,
    frequencyPercent,
  };

  const findings: AuditFinding[] = [];

  if (!inH1) {
    findings.push(
      createFinding({
        id: "keyword-missing-h1",
        category: "on_page",
        type: "keyword",
        severity: "warning",
        title: "Target keyword missing from H1",
        description: `The target keyword "${trimmed}" was not found in the page's H1 heading.`,
        evidence: `H1 text: "${h1Combined || "(none)"}"`,
        impact:
          "Aligning the main heading with the primary topic reinforces relevance for both visitors and search engines.",
        recommendation:
          "Include the target keyword or a natural close variant in the H1 if appropriate.",
      })
    );
  }

  if (!inBody) {
    findings.push(
      createFinding({
        id: "keyword-missing-body",
        category: "content",
        type: "keyword",
        severity: "warning",
        title: "Target keyword not found in body content",
        description: `The target keyword "${trimmed}" does not appear in the extracted body text.`,
        evidence: `Body occurrences: 0 across ${totalWords} words.`,
        impact:
          "If the main topic phrase never appears in the copy, the page may lack clear topical alignment.",
        recommendation:
          "Ensure the content naturally addresses and mentions the target topic in the body text.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "keyword-present-body",
        category: "content",
        type: "keyword",
        severity: "pass",
        title: "Target keyword appears in page content",
        description: `Found "${trimmed}" ${occurrencesInBody} time(s) in the body text.`,
        evidence: `Frequency indicator: ${frequencyPercent}% (${occurrencesInBody} occurrences). First paragraph: ${inFirstParagraph ? "Yes" : "No"}.`,
        impact:
          "Confirms topical alignment without relying on rigid keyword density targets.",
        recommendation:
          "Focus on natural phrasing and semantic related terms rather than repeating the exact keyword.",
      })
    );
  }

  if (frequencyPercent > 4 && occurrencesInBody > 5) {
    findings.push(
      createFinding({
        id: "keyword-high-repetition",
        category: "content",
        type: "keyword",
        severity: "notice",
        title: "High keyword repetition indicator",
        description: `"${trimmed}" appears ${occurrencesInBody} times (${frequencyPercent}% frequency indicator).`,
        evidence: `Occurrences: ${occurrencesInBody} out of ${totalWords} words.`,
        impact:
          "Excessive repetition can make copy feel unnatural to readers and trigger over-optimization concerns.",
        recommendation:
          "Review the text aloud and replace repetitive exact matches with natural synonyms or pronouns.",
      })
    );
  }

  return { facts, findings };
}