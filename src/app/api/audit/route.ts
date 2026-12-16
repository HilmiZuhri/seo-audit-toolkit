import { NextResponse } from "next/server";
import { auditRequestSchema } from "@/schemas/audit";
import { fetchPage, FetchPageError } from "@/lib/fetch-page";
import { parseHtml } from "@/lib/parser";
import type {
  AuditApiError,
  AuditPhase3ApiSuccess,
  AuditPhase3Summary,
  HeadingTag,
  ParsedPageData,
} from "@/types/audit";

function mapFetchErrorToHttpStatus(error: FetchPageError): number {
  switch (error.code) {
    case "INVALID_URL":
      return 400;
    case "SSRF_BLOCKED":
      return 403;
    case "UNSUPPORTED_CONTENT_TYPE":
      return 422;
    case "RESPONSE_TOO_LARGE":
      return 413;
    case "TIMEOUT":
      return 504;
    default:
      return 502;
  }
}

function buildPhase3Summary(parsed: ParsedPageData): AuditPhase3Summary {
  const headingsCount: Record<HeadingTag, number> = {
    h1: 0,
    h2: 0,
    h3: 0,
    h4: 0,
    h5: 0,
    h6: 0,
  };

  for (const heading of parsed.headings) {
    headingsCount[heading.tag] += 1;
  }

  const imagesWithoutAlt = parsed.images.filter(
    (img) => !img.hasAltAttribute
  ).length;
  const imagesWithEmptyAlt = parsed.images.filter(
    (img) => img.hasAltAttribute && (img.alt === null || img.alt.length === 0)
  ).length;

  const internalLinksCount = parsed.links.filter(
    (link) => link.type === "internal"
  ).length;
  const externalLinksCount = parsed.links.filter(
    (link) => link.type === "external"
  ).length;

  const approximateWordCount = parsed.content.bodyText
    ? parsed.content.bodyText.split(/\s+/).filter(Boolean).length
    : 0;

  return {
    title: parsed.title,
    metaDescription: parsed.metaDescription,
    htmlLang: parsed.htmlLang,
    canonicalUrl: parsed.canonicalUrl,
    robotsMeta: parsed.robotsMeta,
    viewport: parsed.viewport,
    jsonLdCount: parsed.jsonLdCount,
    hasOpenGraph: Boolean(
      parsed.openGraph.title || parsed.openGraph.description || parsed.openGraph.image
    ),
    hasTwitterCard: Boolean(
      parsed.twitterCard.card || parsed.twitterCard.title
    ),
    headingsCount,
    headingsSample: parsed.headings.slice(0, 8),
    imagesTotal: parsed.images.length,
    imagesWithoutAlt,
    imagesWithEmptyAlt,
    internalLinksCount,
    externalLinksCount,
    paragraphCount: parsed.content.paragraphs.length,
    approximateWordCount,
  };
}

export async function POST(request: Request) {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    const errorResponse: AuditApiError = {
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Request body must be valid JSON.",
      },
    };
    return NextResponse.json(errorResponse, { status: 400 });
  }

  const parsedInput = auditRequestSchema.safeParse(rawBody);
  if (!parsedInput.success) {
    const firstIssue = parsedInput.error.issues[0];
    const errorResponse: AuditApiError = {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: firstIssue?.message ?? "Invalid input parameters.",
      },
    };
    return NextResponse.json(errorResponse, { status: 400 });
  }

  const { url, targetKeyword } = parsedInput.data;

  try {
    const fetched = await fetchPage(url);
    const parsedPage = parseHtml(fetched.html, fetched.finalUrl);

    const successResponse: AuditPhase3ApiSuccess = {
      success: true,
      data: {
        requestedUrl: fetched.requestedUrl,
        finalUrl: fetched.finalUrl,
        targetKeyword,
        statusCode: fetched.statusCode,
        contentType: fetched.contentType,
        redirectCount: fetched.redirectCount,
        fetchDurationMs: fetched.fetchDurationMs,
        byteLength: fetched.byteLength,
        parsedSummary: buildPhase3Summary(parsedPage),
      },
    };

    return NextResponse.json(successResponse, { status: 200 });
  } catch (error) {
    if (error instanceof FetchPageError) {
      const errorResponse: AuditApiError = {
        success: false,
        error: {
          code: error.code,
          message: error.message,
        },
      };
      return NextResponse.json(errorResponse, {
        status: mapFetchErrorToHttpStatus(error),
      });
    }

    const unexpectedError: AuditApiError = {
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "An unexpected server error occurred while auditing the page.",
      },
    };
    return NextResponse.json(unexpectedError, { status: 500 });
  }
}