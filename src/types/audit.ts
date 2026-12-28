export interface FetchedPageResult {
  requestedUrl: string;
  finalUrl: string;
  statusCode: number;
  contentType: string;
  redirectCount: number;
  fetchDurationMs: number;
  byteLength: number;
  html: string;
}

export type FetchErrorCode =
  | "INVALID_URL"
  | "SSRF_BLOCKED"
  | "DNS_RESOLUTION_FAILED"
  | "TIMEOUT"
  | "TOO_MANY_REDIRECTS"
  | "HTTP_ERROR"
  | "UNSUPPORTED_CONTENT_TYPE"
  | "RESPONSE_TOO_LARGE"
  | "NETWORK_ERROR";

export type HeadingTag = "h1" | "h2" | "h3" | "h4" | "h5" | "h6";

export interface ParsedHeading {
  tag: HeadingTag;
  level: number;
  text: string;
}

export interface ParsedImage {
  src: string | null;
  alt: string | null;
  hasAltAttribute: boolean;
  width: string | null;
  height: string | null;
  loading: string | null;
}

export interface ParsedLink {
  href: string;
  resolvedUrl: string;
  text: string;
  type: "internal" | "external";
  rel: string | null;
  isNoFollow: boolean;
}

export interface ParsedOpenGraph {
  title: string | null;
  description: string | null;
  image: string | null;
  url: string | null;
  type: string | null;
}

export interface ParsedTwitterCard {
  card: string | null;
  title: string | null;
  description: string | null;
  image: string | null;
}

export interface ParsedPageData {
  finalUrl: string;
  htmlLang: string | null;
  charset: string | null;
  title: string | null;
  metaDescription: string | null;
  canonicalUrl: string | null;
  robotsMeta: string | null;
  viewport: string | null;
  faviconUrl: string | null;
  openGraph: ParsedOpenGraph;
  twitterCard: ParsedTwitterCard;
  jsonLdCount: number;
  headings: ParsedHeading[];
  images: ParsedImage[];
  links: ParsedLink[];
  content: {
    bodyText: string;
    paragraphs: string[];
    firstParagraph: string | null;
    htmlByteLength: number;
    textLength: number;
  };
}

// --- Phase 4: Analyzer & Findings Types ---

export type AuditCategory =
  | "on_page"
  | "content"
  | "technical"
  | "images"
  | "links";

export type FindingSeverity = "critical" | "warning" | "notice" | "pass";

export interface AuditFinding {
  id: string;
  category: AuditCategory;
  type: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  evidence: string;
  impact: string;
  recommendation: string;
}

export interface TitleFacts {
  exists: boolean;
  value: string | null;
  length: number;
  hasTargetKeyword: boolean | null;
}

export interface MetaFacts {
  exists: boolean;
  value: string | null;
  length: number;
  hasTargetKeyword: boolean | null;
}

export interface HeadingsFacts {
  totalHeadings: number;
  counts: Record<HeadingTag, number>;
  h1Texts: string[];
  emptyHeadingsCount: number;
  hierarchySkips: string[];
}

export interface ContentFacts {
  wordCount: number;
  paragraphCount: number;
  sentenceCount: number;
  avgSentenceLength: number;
  avgParagraphLength: number;
  textToHtmlRatioPercent: number;
  topRepeatedWords: Array<{ word: string; count: number }>;
}

export interface KeywordFacts {
  provided: boolean;
  targetKeyword: string;
  inUrl: boolean;
  inTitle: boolean;
  inMetaDescription: boolean;
  inH1: boolean;
  inH2: boolean;
  inFirstParagraph: boolean;
  inBody: boolean;
  inImageAlt: boolean;
  occurrencesInBody: number;
  frequencyPercent: number;
}

export interface ImagesFacts {
  totalImages: number;
  withAlt: number;
  missingAltAttribute: number;
  emptyAltAttribute: number;
  tooLongAlt: number;
  missingDimensions: number;
  lazyLoadedCount: number;
}

export interface LinksFacts {
  totalLinks: number;
  internalCount: number;
  externalCount: number;
  noFollowExternalCount: number;
  emptyAnchorCount: number;
  genericAnchorCount: number;
}

export interface UrlFacts {
  finalUrl: string;
  isHttps: boolean;
  urlLength: number;
  slug: string;
  hasQueryParams: boolean;
  hasUppercasePath: boolean;
  hasMessyChars: boolean;
  pathDepth: number;
}

export interface TechnicalFacts {
  hasCanonical: boolean;
  canonicalMatchesFinalUrl: boolean;
  robotsMeta: string | null;
  isNoIndex: boolean;
  hasViewport: boolean;
  hasHtmlLang: boolean;
  hasOpenGraph: boolean;
  hasTwitterCard: boolean;
  jsonLdCount: number;
  hasFavicon: boolean;
}

export interface AuditFactsBundle {
  title: TitleFacts;
  meta: MetaFacts;
  headings: HeadingsFacts;
  content: ContentFacts;
  keywords: KeywordFacts;
  images: ImagesFacts;
  links: LinksFacts;
  url: UrlFacts;
  technical: TechnicalFacts;
}

export interface AuditAnalysisResult {
  facts: AuditFactsBundle;
  findings: AuditFinding[];
  countsBySeverity: Record<FindingSeverity, number>;
}

export type ScoreGrade = "Excellent" | "Good" | "Needs Improvement" | "Poor";

export interface CategoryScore {
  category: AuditCategory;
  label: string;
  score: number;
  weight: number;
  counts: Record<FindingSeverity, number>;
}

export interface AuditScoreResult {
  overallScore: number;
  grade: ScoreGrade;
  disclaimer: string;
  categories: CategoryScore[];
}

export interface AuditReportData {
  id?: string;
  requestedUrl: string;
  finalUrl: string;
  targetKeyword: string;
  statusCode: number;
  redirectCount: number;
  fetchDurationMs: number;
  byteLength: number;
  auditedAt: string;
  score: AuditScoreResult;
  analysis: AuditAnalysisResult;
}

export interface AuditHistoryItem {
  id: string;
  finalUrl: string;
  targetKeyword: string;
  overallScore: number;
  grade: ScoreGrade;
  criticalCount: number;
  warningCount: number;
  noticeCount: number;
  passCount: number;
  createdAt: string;
}

export interface AuditApiSuccess {
  success: true;
  data: AuditReportData;
}

export interface AuditPhase4ApiSuccess {
  success: true;
  data: {
    requestedUrl: string;
    finalUrl: string;
    targetKeyword: string;
    statusCode: number;
    redirectCount: number;
    fetchDurationMs: number;
    byteLength: number;
    analysis: AuditAnalysisResult;
  };
}

export interface AuditApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}

