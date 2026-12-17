import { analyzeTitle } from "@/analyzers/title";
import { analyzeMetaDescription } from "@/analyzers/meta";
import { analyzeHeadings } from "@/analyzers/headings";
import { analyzeContent } from "@/analyzers/content";
import { analyzeKeywords } from "@/analyzers/keywords";
import { analyzeImages } from "@/analyzers/images";
import { analyzeLinks } from "@/analyzers/links";
import { analyzeUrl } from "@/analyzers/url";
import { analyzeTechnical } from "@/analyzers/technical";
import type {
  AuditAnalysisResult,
  AuditFinding,
  FindingSeverity,
  ParsedPageData,
} from "@/types/audit";

export function runAuditAnalyzers(
  parsed: ParsedPageData,
  targetKeyword: string
): AuditAnalysisResult {
  const titleResult = analyzeTitle(parsed, targetKeyword);
  const metaResult = analyzeMetaDescription(parsed, targetKeyword);
  const headingsResult = analyzeHeadings(parsed);
  const contentResult = analyzeContent(parsed);
  const keywordsResult = analyzeKeywords(parsed, targetKeyword);
  const imagesResult = analyzeImages(parsed);
  const linksResult = analyzeLinks(parsed);
  const urlResult = analyzeUrl(parsed);
  const technicalResult = analyzeTechnical(parsed);

  const findings: AuditFinding[] = [
    ...titleResult.findings,
    ...metaResult.findings,
    ...headingsResult.findings,
    ...contentResult.findings,
    ...keywordsResult.findings,
    ...imagesResult.findings,
    ...linksResult.findings,
    ...urlResult.findings,
    ...technicalResult.findings,
  ];

  const countsBySeverity: Record<FindingSeverity, number> = {
    critical: 0,
    warning: 0,
    notice: 0,
    pass: 0,
  };

  for (const finding of findings) {
    countsBySeverity[finding.severity] += 1;
  }

  return {
    facts: {
      title: titleResult.facts,
      meta: metaResult.facts,
      headings: headingsResult.facts,
      content: contentResult.facts,
      keywords: keywordsResult.facts,
      images: imagesResult.facts,
      links: linksResult.facts,
      url: urlResult.facts,
      technical: technicalResult.facts,
    },
    findings,
    countsBySeverity,
  };
}