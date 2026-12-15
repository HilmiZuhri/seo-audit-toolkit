import { assertSafePublicUrl, SsrfError } from "@/lib/url-security";
import type { FetchedPageResult, FetchErrorCode } from "@/types/audit";

const REQUEST_TIMEOUT_MS = 10_000;
const MAX_REDIRECTS = 5;
const MAX_HTML_BYTES = 5 * 1024 * 1024; // 5 MB

const REDIRECT_STATUS_CODES = new Set([301, 302, 303, 307, 308]);

export class FetchPageError extends Error {
  readonly code: FetchErrorCode;
  readonly statusCode?: number;

  constructor(code: FetchErrorCode, message: string, statusCode?: number) {
    super(message);
    this.name = "FetchPageError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

async function readHtmlWithSizeLimit(
  response: Response,
  maxBytes: number
): Promise<{ html: string; byteLength: number }> {
  const contentLengthHeader = response.headers.get("content-length");
  if (contentLengthHeader) {
    const declaredSize = Number(contentLengthHeader);
    if (!Number.isNaN(declaredSize) && declaredSize > maxBytes) {
      throw new FetchPageError(
        "RESPONSE_TOO_LARGE",
        `Page exceeds the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`
      );
    }
  }

  if (!response.body) {
    return { html: "", byteLength: 0 };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    if (value) {
      totalBytes += value.byteLength;
      if (totalBytes > maxBytes) {
        await reader.cancel();
        throw new FetchPageError(
          "RESPONSE_TOO_LARGE",
          `Page exceeded the maximum allowed size of ${Math.round(maxBytes / (1024 * 1024))} MB.`
        );
      }
      chunks.push(value);
    }
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const decoder = new TextDecoder("utf-8", { fatal: false });
  return {
    html: decoder.decode(combined),
    byteLength: totalBytes,
  };
}

export async function fetchPage(targetUrl: string): Promise<FetchedPageResult> {
  const startedAt = Date.now();
  let currentUrl = targetUrl;
  let redirectCount = 0;

  while (true) {
    let safeUrl: URL;
    try {
      safeUrl = await assertSafePublicUrl(currentUrl);
    } catch (error) {
      if (error instanceof SsrfError) {
        throw new FetchPageError(error.code, error.message);
      }
      throw error;
    }

    let response: Response;
    try {
      response = await fetch(safeUrl.toString(), {
        method: "GET",
        redirect: "manual",
        cache: "no-store",
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        headers: {
          "User-Agent":
            "SEOAuditToolkit/1.0 (+https://seo-audit-toolkit.local)",
          Accept:
            "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9",
        },
      });
    } catch (error) {
      if (
        error instanceof Error &&
        (error.name === "TimeoutError" || error.name === "AbortError")
      ) {
        throw new FetchPageError(
          "TIMEOUT",
          `Request timed out after ${REQUEST_TIMEOUT_MS / 1000} seconds.`
        );
      }
      throw new FetchPageError(
        "NETWORK_ERROR",
        "Failed to connect to the target webpage. The server may be unreachable."
      );
    }

    // Handle redirects manually so every redirect target goes through SSRF validation
    if (REDIRECT_STATUS_CODES.has(response.status)) {
      const location = response.headers.get("location");
      if (!location) {
        throw new FetchPageError(
          "HTTP_ERROR",
          `Received redirect (${response.status}) without a Location header.`,
          response.status
        );
      }

      if (redirectCount >= MAX_REDIRECTS) {
        throw new FetchPageError(
          "TOO_MANY_REDIRECTS",
          `Stopped after exceeding ${MAX_REDIRECTS} redirects.`
        );
      }

      // Cancel body before following redirect
      await response.body?.cancel();

      try {
        currentUrl = new URL(location, safeUrl).toString();
      } catch {
        throw new FetchPageError(
          "INVALID_URL",
          "Target server returned an invalid redirect URL."
        );
      }

      redirectCount += 1;
      continue;
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw new FetchPageError(
        "HTTP_ERROR",
        `Target page returned HTTP ${response.status} (${response.statusText || "Error"}).`,
        response.status
      );
    }

    const contentType = response.headers.get("content-type") ?? "";
    const lowerContentType = contentType.toLowerCase();
    const isHtml =
      lowerContentType.includes("text/html") ||
      lowerContentType.includes("application/xhtml+xml");

    if (!isHtml) {
      await response.body?.cancel();
      throw new FetchPageError(
        "UNSUPPORTED_CONTENT_TYPE",
        `Expected an HTML page, but received "${contentType || "unknown content type"}".`
      );
    }

    const { html, byteLength } = await readHtmlWithSizeLimit(
      response,
      MAX_HTML_BYTES
    );

    return {
      requestedUrl: targetUrl,
      finalUrl: safeUrl.toString(),
      statusCode: response.status,
      contentType,
      redirectCount,
      fetchDurationMs: Date.now() - startedAt,
      byteLength,
      html,
    };
  }
}