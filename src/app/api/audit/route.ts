import { NextResponse } from "next/server";
import { auditRequestSchema } from "@/schemas/audit";
import { fetchPage, FetchPageError } from "@/lib/fetch-page";
import { parseHtml } from "@/lib/parser";
import { runAuditAnalyzers } from "@/analyzers";
import { calculateAuditScore, sortFindingsBySeverity } from "@/lib/scoring";
import { saveAuditReport } from "@/lib/audit-repository";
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

    const savedReport = await saveAuditReport(report);

    const successResponse: AuditApiSuccess = {
      success: true,
      data: savedReport,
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
        message: "An unexpected server error occurred while saving the audit.",
      },
    };
    return NextResponse.json(unexpectedError, { status: 500 });
  }
}