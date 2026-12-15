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

export interface AuditPhase2ApiSuccess {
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
    htmlPreview: string;
  };
}

export interface AuditApiError {
  success: false;
  error: {
    code: string;
    message: string;
  };
}