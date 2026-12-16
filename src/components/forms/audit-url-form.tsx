"use client";

import { useState } from "react";
import {
  Globe,
  Search,
  Sparkles,
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type {
  AuditApiError,
  AuditPhase3ApiSuccess,
} from "@/types/audit";

type AuditPreviewData = AuditPhase3ApiSuccess["data"];

export function AuditUrlForm() {
  const [url, setUrl] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditPreviewData | null>(null);

  function validateBasicUrl(rawUrl: string): string | null {
    const trimmed = rawUrl.trim();
    if (!trimmed) {
      return "Please enter a page URL to audit.";
    }

    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        return "URL must use the http:// or https:// protocol.";
      }
      return null;
    } catch {
      return "Invalid URL format. Example: https://example.com/article";
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setResult(null);

    const validationError = validateBasicUrl(url);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          targetKeyword: targetKeyword.trim(),
        }),
      });

      const payload = (await response.json()) as
        | AuditPhase3ApiSuccess
        | AuditApiError;

      if (!response.ok || !payload.success) {
        const message = !payload.success
          ? payload.error.message
          : "Failed to audit the target webpage.";
        setError(message);
        return;
      }

      setResult(payload.data);
    } catch {
      setError("Network error while contacting the audit server.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full shadow-sm">
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <label
              htmlFor="audit-url"
              className="text-sm font-medium leading-none"
            >
              Webpage URL
            </label>
            <div className="relative flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="audit-url"
                  type="url"
                  placeholder="https://example.com/seo-guide"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  disabled={isLoading}
                  className="pl-9"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "url-error" : undefined}
                />
              </div>
              <Button type="submit" disabled={isLoading} className="sm:w-auto">
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Parsing...
                  </>
                ) : (
                  <>
                    <Search className="mr-2 h-4 w-4" />
                    Run Audit
                  </>
                )}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <label
              htmlFor="target-keyword"
              className="flex items-center gap-1.5 text-sm font-medium leading-none"
            >
              <span>Target Keyword</span>
              <span className="text-xs font-normal text-muted-foreground">
                (Optional)
              </span>
            </label>
            <div className="relative">
              <Sparkles className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="target-keyword"
                type="text"
                placeholder="e.g. best laptop for programming"
                value={targetKeyword}
                onChange={(e) => setTargetKeyword(e.target.value)}
                disabled={isLoading}
                className="pl-9"
              />
            </div>
          </div>

          {error && (
            <div
              id="url-error"
              role="alert"
              className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && (
            <div className="space-y-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>DOM Signals Extracted (Phase 3)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary">HTTP {result.statusCode}</Badge>
                  <Badge variant="secondary">
                    {(result.byteLength / 1024).toFixed(1)} KB
                  </Badge>
                  <Badge variant="secondary">{result.fetchDurationMs} ms</Badge>
                  <Badge variant="secondary">
                    {result.redirectCount} redirects
                  </Badge>
                </div>
              </div>

              <div className="grid gap-3 rounded-md border bg-background/80 p-3 text-xs sm:grid-cols-2">
                <div className="space-y-1.5">
                  <p>
                    <span className="font-semibold">Title:</span>{" "}
                    {result.parsedSummary.title ?? (
                      <span className="italic text-muted-foreground">Missing</span>
                    )}
                  </p>
                  <p>
                    <span className="font-semibold">Meta Description:</span>{" "}
                    {result.parsedSummary.metaDescription ?? (
                      <span className="italic text-muted-foreground">Missing</span>
                    )}
                  </p>
                  <p>
                    <span className="font-semibold">Canonical:</span>{" "}
                    <span className="break-all font-mono">
                      {result.parsedSummary.canonicalUrl ?? "None"}
                    </span>
                  </p>
                  <p>
                    <span className="font-semibold">Language:</span>{" "}
                    {result.parsedSummary.htmlLang ?? "Not declared"}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <p>
                    <span className="font-semibold">Headings:</span> H1 (
                    {result.parsedSummary.headingsCount.h1}), H2 (
                    {result.parsedSummary.headingsCount.h2}), H3 (
                    {result.parsedSummary.headingsCount.h3})
                  </p>
                  <p>
                    <span className="font-semibold">Content:</span> ~
                    {result.parsedSummary.approximateWordCount} words across{" "}
                    {result.parsedSummary.paragraphCount} paragraphs
                  </p>
                  <p>
                    <span className="font-semibold">Images:</span>{" "}
                    {result.parsedSummary.imagesTotal} total (
                    {result.parsedSummary.imagesWithoutAlt} missing alt,{" "}
                    {result.parsedSummary.imagesWithEmptyAlt} empty alt)
                  </p>
                  <p>
                    <span className="font-semibold">Links:</span>{" "}
                    {result.parsedSummary.internalLinksCount} internal,{" "}
                    {result.parsedSummary.externalLinksCount} external
                  </p>
                  <p>
                    <span className="font-semibold">Social &amp; Schema:</span>{" "}
                    OG ({result.parsedSummary.hasOpenGraph ? "Yes" : "No"}),
                    Twitter ({result.parsedSummary.hasTwitterCard ? "Yes" : "No"}),
                    JSON-LD ({result.parsedSummary.jsonLdCount})
                  </p>
                </div>
              </div>

              {result.parsedSummary.headingsSample.length > 0 && (
                <div className="rounded-md border bg-background/80 p-3 text-xs">
                  <p className="mb-1.5 font-semibold">
                    Heading Outline Preview (first{" "}
                    {result.parsedSummary.headingsSample.length}):
                  </p>
                  <ul className="space-y-1 font-mono text-muted-foreground">
                    {result.parsedSummary.headingsSample.map((h, index) => (
                      <li key={`${h.tag}-${index}`}>
                        <span className="font-semibold uppercase text-foreground">
                          [{h.tag}]
                        </span>{" "}
                        {h.text || "(empty heading)"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}