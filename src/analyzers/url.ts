import { createFinding } from "@/analyzers/helpers";
import type { AuditFinding, ParsedPageData, UrlFacts } from "@/types/audit";

const MAX_URL_LENGTH = 100;

export function analyzeUrl(parsed: ParsedPageData): {
  facts: UrlFacts;
  findings: AuditFinding[];
} {
  const urlObj = new URL(parsed.finalUrl);
  const isHttps = urlObj.protocol === "https:";
  const urlLength = parsed.finalUrl.length;
  const pathname = urlObj.pathname;
  const segments = pathname.split("/").filter(Boolean);
  const slug = segments.length > 0 ? segments[segments.length - 1] : "/";
  const hasQueryParams = urlObj.search.length > 0;
  const hasUppercasePath = /[A-Z]/.test(pathname);
  const hasMessyChars = /[^a-zA-Z0-9\-/.]/.test(pathname);

  const facts: UrlFacts = {
    finalUrl: parsed.finalUrl,
    isHttps,
    urlLength,
    slug,
    hasQueryParams,
    hasUppercasePath,
    hasMessyChars,
    pathDepth: segments.length,
  };

  const findings: AuditFinding[] = [];

  if (!isHttps) {
    findings.push(
      createFinding({
        id: "url-not-https",
        category: "on_page",
        type: "url",
        severity: "critical",
        title: "Page is not served over HTTPS",
        description: "The final resolved URL uses unencrypted HTTP.",
        evidence: `Final URL: ${parsed.finalUrl}`,
        impact:
          "Browsers flag HTTP sites as \"Not Secure\", hurting user trust and security.",
        recommendation:
          "Install an SSL/TLS certificate and redirect all HTTP traffic permanently (301) to HTTPS.",
      })
    );
  } else {
    findings.push(
      createFinding({
        id: "url-https-enabled",
        category: "on_page",
        type: "url",
        severity: "pass",
        title: "HTTPS is enabled",
        description: "The page is served securely over HTTPS.",
        evidence: `Protocol: ${urlObj.protocol}`,
        impact: "Protects user data and meets modern browser security expectations.",
        recommendation: "Ensure all internal links and canonicals also point to HTTPS.",
      })
    );
  }

  if (urlLength > MAX_URL_LENGTH) {
    findings.push(
      createFinding({
        id: "url-too-long",
        category: "on_page",
        type: "url",
        severity: "notice",
        title: "URL is relatively long",
        description: `The URL is ${urlLength} characters long (above ${MAX_URL_LENGTH} characters).`,
        evidence: `URL (${urlLength} chars): ${parsed.finalUrl}`,
        impact:
          "Shorter, descriptive URLs are easier to read, share, and remember.",
        recommendation:
          "Use concise, hyphen-separated slugs that reflect the core topic.",
      })
    );
  }

  if (hasUppercasePath) {
    findings.push(
      createFinding({
        id: "url-uppercase-path",
        category: "on_page",
        type: "url",
        severity: "notice",
        title: "URL path contains uppercase characters",
        description: "Uppercase letters were detected in the URL path.",
        evidence: `Path: ${pathname}`,
        impact:
          "URLs are case-sensitive on many servers, which can lead to duplicate URL variations or 404s.",
        recommendation:
          "Standardize URL paths to lowercase and redirect uppercase variants if needed.",
      })
    );
  }

  if (hasQueryParams) {
    findings.push(
      createFinding({
        id: "url-query-params",
        category: "on_page",
        type: "url",
        severity: "notice",
        title: "URL contains query parameters",
        description: "Query parameters were found in the final URL.",
        evidence: `Query string: ${urlObj.search}`,
        impact:
          "Dynamic query parameters can create duplicate URL versions unless handled with canonical tags.",
        recommendation:
          "Prefer clean static slugs for primary content pages and verify canonical URLs are set.",
      })
    );
  }

  if (hasMessyChars) {
    findings.push(
      createFinding({
        id: "url-messy-chars",
        category: "on_page",
        type: "url",
        severity: "notice",
        title: "URL path contains underscores or special characters",
        description: "The URL path uses characters outside standard lowercase letters, numbers, and hyphens.",
        evidence: `Path: ${pathname}`,
        impact:
          "Hyphens (-) are the standard word separator for readable URLs; underscores or special characters reduce readability.",
        recommendation:
          "Use hyphens instead of underscores or encoded special characters in new URL slugs.",
      })
    );
  }

  return { facts, findings };
}