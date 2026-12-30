import { NextResponse } from "next/server";
import { auditRequestSchema } from "@/schemas/audit";
import { fetchPage, FetchPageError } from "@/lib/fetch-page";
import { parseHtml } from "@/lib/parser";
import { runAuditAnalyzers } from "@/analyzers";
import { calculateAuditScore, sortFindingsBySeverity } from "@/lib/scoring";
import { saveAuditReport } from "@/lib/audit-repository";
import { getServerSession } from "@/lib/session";
import type {
  AuditApiError,
  AuditApiSuccess,
  AuditReportData,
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
    const session = await getServerSession();
    const fetched = await fetchPage(url);
    const parsedPage = parseHtml(fetched.html, fetched.finalUrl);
    const analysis = runAuditAnalyzers(parsedPage, targetKeyword);
    const sortedFindings = sortFindingsBySeverity(analysis.findings);
    const score = calculateAuditScore(sortedFindings);

    const report: AuditReportData = {
      requestedUrl: fetched.requestedUrl,
      finalUrl: fetched.finalUrl,
      targetKeyword,
      statusCode: fetched.statusCode,
      redirectCount: fetched.redirectCount,
      fetchDurationMs: fetched.fetchDurationMs,
      byteLength: fetched.byteLength,
      auditedAt: new Date().toISOString(),
      score,
      analysis: {
        ...analysis,
        findings: sortedFindings,
      },
    };

    // Option A: Save to database only when user is authenticated
    const finalReport = session?.user?.id
      ? await saveAuditReport(report, session.user.id)
      : report;

    const successResponse: AuditApiSuccess = {
      success: true,
      data: finalReport,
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