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

export interface AuditPhase3Summary {
  title: string | null;
  metaDescription: string | null;
  htmlLang: string | null;
  canonicalUrl: string | null;
  robotsMeta: string | null;
  viewport: string | null;
  jsonLdCount: number;
  hasOpenGraph: boolean;
  hasTwitterCard: boolean;
  headingsCount: Record<HeadingTag, number>;
  headingsSample: ParsedHeading[];
  imagesTotal: number;
  imagesWithoutAlt: number;
  imagesWithEmptyAlt: number;
  internalLinksCount: number;
  externalLinksCount: number;
  paragraphCount: number;
  approximateWordCount: number;
}

export interface AuditPhase3ApiSuccess {
  success: true;
  data: {
    requestedUrl: string;
    finalUrl: string;
    targetKeyword: string;
    statusCode: number;
    contentType: string;
    redirectCount: number;
    fetchDurationMs: number;
    byteLength: number;
    parsedSummary: AuditPhase3Summary;
  };
}

export interface AuditApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}