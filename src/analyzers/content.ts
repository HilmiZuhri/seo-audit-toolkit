import { createFinding, extractWords } from "@/analyzers/helpers";
import type { AuditFinding, ContentFacts, ParsedPageData } from "@/types/audit";

const STOPWORDS = new Set([
  "the", "and", "for", "that", "with", "this", "from", "are", "was", "were",
  "have", "has", "had", "not", "but", "you", "your", "can", "will", "all",
  "one", "about", "more", "when", "what", "which", "their", "there", "they",
  "how", "use", "using", "into", "also", "than", "then", "them", "these",
  "those", "been", "being", "its", "our", "out", "any", "only", "very",
  "dan", "yang", "untuk", "dengan", "dari", "ini", "itu", "pada", "adalah",
  "atau", "juga", "tidak", "akan", "bisa", "dalam", "ke", "di", "oleh",
]);

export function analyzeContent(parsed: ParsedPageData): {
  facts: ContentFacts;
  findings: AuditFinding[];
} {
  const { bodyText, paragraphs, htmlByteLength, textLength } = parsed.content;
  const words = extractWords(bodyText);
  const wordCount = words.length;
  const paragraphCount = paragraphs.length;

  const sentences = bodyText
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const sentenceCount = sentences.length;

  const avgSentenceLength =
    sentenceCount > 0 ? Number((wordCount / sentenceCount).toFixed(1)) : 0;

  const paragraphWordTotal = paragraphs.reduce(
    (sum, p) => sum + extractWords(p).length,
    0
  );
  const avgParagraphLength =
    paragraphCount > 0
      ? Number((paragraphWordTotal / paragraphCount).toFixed(1))
      : 0;

  const textToHtmlRatioPercent =
    htmlByteLength > 0
      ? Number(((textLength / htmlByteLength) * 100).toFixed(1))
      : 0;

  const freqMap = new Map<string, number>();
  for (const word of words) {
    if (word.length < 3 || STOPWORDS.has(word)) continue;
    freqMap.set(word, (freqMap.get(word) ?? 0) + 1);
  }

  const topRepeatedWords = Array.from(freqMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([word, count]) => ({ word, count }));

  const facts: ContentFacts = {
    wordCount,
    paragraphCount,
    sentenceCount,
    avgSentenceLength,
    avgParagraphLength,
    textToHtmlRatioPercent,
    topRepeatedWords,
  };

  const findings: AuditFinding[] = [];

  if (wordCount < 150) {
    findings.push(
      createFinding({
        id: "content-thin-text",
        category: "content",
        type: "content",
        severity: "warning",
        title: "Low visible word count",
        description: `Only ${wordCount} visible words were extracted from the page body.`,
        evidence: `Word count: ${wordCount}, Paragraphs: ${paragraphCount}.`,
        impact:
          "While word count is not a direct ranking rule, pages with very little text may struggle to provide sufficient context for users and search engines (or may rely on client-side JS rendering).",
        recommendation:
          "Verify that core content is rendered in HTML and ensure the page answers user intent thoroughly without fluff.",
      })
    );
  } else if (wordCount < 300) {
    findings.push(
      createFinding({
        id: "content-moderate-length",
        category: "content",
        type: "content",
        severity: "notice",
        title: "Brief content depth indicator",
        description: `The page contains ${wordCount} visible words across ${paragraphCount} paragraph(s).`,
        evidence: `Word count: ${wordCount}, Avg sentence length: ${avgSentenceLength} words.`,
        impact:
          "Short pages work well for simple utilities or landing pages, but informational guides often benefit from deeper explanation.",
        recommendation:
          "Evaluate whether the topic requires additional examples, FAQs, or supporting details to satisfy search intent.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "content-substantial",
        category: "content",
        type: "content",
        severity: "pass",
        title: "Substantial visible text content",
        description: `Extracted ${wordCount} words across ${paragraphCount} paragraphs.`,
        evidence: `Word count: ${wordCount}, Sentences: ${sentenceCount}, Text-to-HTML ratio: ${textToHtmlRatioPercent}%.`,
        impact:
          "Provides clear textual context for search engines to understand page relevance.",
        recommendation:
          "Maintain clear formatting and ensure content stays accurate and scannable.",
      })
    );
  }

  if (avgSentenceLength > 25) {
    findings.push(
      createFinding({
        id: "content-long-sentences",
        category: "content",
        type: "content",
        severity: "notice",
        title: "High average sentence length",
        description: `Sentences average ${avgSentenceLength} words, which may reduce readability.`,
        evidence: `${wordCount} words across ${sentenceCount} sentences.`,
        impact:
          "Long, complex sentences are harder to scan on mobile devices and can increase bounce rates.",
        recommendation:
          "Break long sentences into shorter, clearer statements where appropriate.",
      })
    );
  }

  if (textToHtmlRatioPercent > 0 && textToHtmlRatioPercent < 10) {
    findings.push(
      createFinding({
        id: "content-low-text-html-ratio",
        category: "content",
        type: "content",
        severity: "notice",
        title: "Low text-to-HTML ratio",
        description: `Visible text makes up ${textToHtmlRatioPercent}% of total HTML size.`,
        evidence: `Text length: ${textLength} chars vs HTML size: ${htmlByteLength} bytes.`,
        impact:
          "A very low ratio often indicates heavy inline scripts, CSS, or boilerplate markup relative to actual content.",
        recommendation:
          "Check for excessive inline assets or verify that main content isn't hidden behind client-side hydration.",
      })
    );
  }

  if (paragraphCount === 0 && wordCount > 50) {
    findings.push(
      createFinding({
        id: "content-no-paragraphs",
        category: "content",
        type: "content",
        severity: "notice",
        title: "No <p> paragraph tags detected",
        description: "Text exists on the page, but no <p> tags were found.",
        evidence: `${wordCount} words found with 0 <p> elements.`,
        impact:
          "Using semantic <p> tags improves document structure and reading flow.",
        recommendation:
          "Wrap body copy in semantic <p> elements rather than raw <div> or <br> tags.",
      })
    );
  }

  return { facts, findings };
}