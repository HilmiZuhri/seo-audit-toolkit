import { createFinding } from "@/analyzers/helpers";
import type {
  AuditFinding,
  ParsedPageData,
  TechnicalFacts,
} from "@/types/audit";

export function analyzeTechnical(parsed: ParsedPageData): {
  facts: TechnicalFacts;
  findings: AuditFinding[];
} {
  const hasCanonical = Boolean(parsed.canonicalUrl);
  const canonicalMatchesFinalUrl =
    hasCanonical && parsed.canonicalUrl === parsed.finalUrl;

  const robotsTokens = (parsed.robotsMeta ?? "")
    .toLowerCase()
    .split(/[\s,]+/)
    .filter(Boolean);
  const isNoIndex = robotsTokens.includes("noindex");

  const hasViewport = Boolean(parsed.viewport);
  const hasHtmlLang = Boolean(parsed.htmlLang);
  const hasOpenGraph = Boolean(
    parsed.openGraph.title ||
      parsed.openGraph.description ||
      parsed.openGraph.image
  );
  const hasTwitterCard = Boolean(
    parsed.twitterCard.card || parsed.twitterCard.title
  );
  const hasFavicon = Boolean(parsed.faviconUrl);

  const facts: TechnicalFacts = {
    hasCanonical,
    canonicalMatchesFinalUrl,
    robotsMeta: parsed.robotsMeta,
    isNoIndex,
    hasViewport,
    hasHtmlLang,
    hasOpenGraph,
    hasTwitterCard,
    jsonLdCount: parsed.jsonLdCount,
    hasFavicon,
  };

  const findings: AuditFinding[] = [];

  if (isNoIndex) {
    findings.push(
      createFinding({
        id: "tech-robots-noindex",
        category: "technical",
        type: "robots",
        severity: "critical",
        title: "Page is blocked from indexing (noindex)",
        description: "The robots meta tag contains a \"noindex\" directive.",
        evidence: `<meta name="robots" content="${parsed.robotsMeta}">`,
        impact:
          "Search engines will exclude this page from search results completely.",
        recommendation:
          "Remove \"noindex\" if this page is meant to appear in organic search.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "tech-indexable",
        category: "technical",
        type: "robots",
        severity: "pass",
        title: "No noindex directive detected in HTML",
        description: "The HTML robots meta tag does not block search engine indexing.",
        evidence: parsed.robotsMeta
          ? `robots meta: "${parsed.robotsMeta}"`
          : "No restrictive robots meta tag present.",
        impact: "Allows search engines to index the page (subject to robots.txt).",
        recommendation: "Also verify site-wide rules in /robots.txt.",
      })
    );
  }

  if (!hasCanonical) {
    findings.push(
      createFinding({
        id: "tech-missing-canonical",
        category: "technical",
        type: "canonical",
        severity: "notice",
        title: "Missing canonical link tag",
        description: "No <link rel=\"canonical\"> tag was found.",
        evidence: "Canonical URL: None",
        impact:
          "Without a canonical tag, URL variations (trailing slashes, UTM params) may be treated as duplicates.",
        recommendation:
          "Add a self-referencing <link rel=\"canonical\"> pointing to the preferred URL.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "tech-canonical-present",
        category: "technical",
        type: "canonical",
        severity: "pass",
        title: "Canonical URL is declared",
        description: canonicalMatchesFinalUrl
          ? "Self-referencing canonical tag matches the final page URL."
          : "Canonical tag points to a different preferred URL.",
        evidence: `Canonical: ${parsed.canonicalUrl}`,
        impact: "Helps search engines consolidate duplicate URL signals.",
        recommendation:
          canonicalMatchesFinalUrl
            ? "Canonical setup looks clean."
            : "Verify that pointing the canonical to another URL is intentional.",
      })
    );
  }

  if (!hasViewport) {
    findings.push(
      createFinding({
        id: "tech-missing-viewport",
        category: "technical",
        type: "viewport",
        severity: "warning",
        title: "Missing mobile viewport meta tag",
        description: "No <meta name=\"viewport\"> tag was detected.",
        evidence: "Viewport meta: Missing",
        impact:
          "Pages without a viewport meta tag often render poorly on mobile devices.",
        recommendation:
          "Add <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"> inside <head>.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "tech-viewport-present",
        category: "technical",
        type: "viewport",
        severity: "pass",
        title: "Viewport meta tag configured",
        description: "A responsive viewport meta tag is present.",
        evidence: `viewport: "${parsed.viewport}"`,
        impact: "Enables proper mobile scaling for responsive layouts.",
        recommendation: "No changes required.",
      })
    );
  }

  if (!hasHtmlLang) {
    findings.push(
      createFinding({
        id: "tech-missing-lang",
        category: "technical",
        type: "lang",
        severity: "notice",
        title: "Missing HTML lang attribute",
        description: "The <html> element does not declare a lang attribute.",
        evidence: "<html lang=\"...\"> is missing.",
        impact:
          "Screen readers and search engines use the lang attribute to identify the primary language of the page.",
        recommendation:
          "Add a valid language code to the root tag, e.g. <html lang=\"en\"> or <html lang=\"id\">.",
      })
    );
  }

  if (!hasOpenGraph) {
    findings.push(
      createFinding({
        id: "tech-missing-og",
        category: "technical",
        type: "social",
        severity: "notice",
        title: "Missing Open Graph metadata",
        description: "No Open Graph (og:title, og:description, og:image) tags were found.",
        evidence: "Open Graph tags: None detected.",
        impact:
          "Link previews shared on LinkedIn, Facebook, Slack, or WhatsApp may look plain or incomplete.",
        recommendation:
          "Add og:title, og:description, and og:image meta tags for richer social sharing previews.",
      })
    );
  }

  if (parsed.jsonLdCount === 0) {
    findings.push(
      createFinding({
        id: "tech-missing-jsonld",
        category: "technical",
        type: "structured_data",
        severity: "notice",
        title: "No JSON-LD structured data detected",
        description: "No <script type=\"application/ld+json\"> blocks were found.",
        evidence: "JSON-LD scripts: 0",
        impact:
          "Structured data can enable rich results (articles, FAQs, breadcrumbs) when applicable.",
        recommendation:
          "Consider adding Schema.org JSON-LD markup relevant to your page type.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "tech-jsonld-present",
        category: "technical",
        type: "structured_data",
        severity: "pass",
        title: "JSON-LD structured data present",
        description: `Detected ${parsed.jsonLdCount} JSON-LD structured data block(s).`,
        evidence: `JSON-LD scripts: ${parsed.jsonLdCount}`,
        impact: "Provides explicit machine-readable context to search engines.",
        recommendation:
          "Validate JSON-LD schema syntax periodically using Rich Results Test.",
      })
    );
  }

  return { facts, findings };
}