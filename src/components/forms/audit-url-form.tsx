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
  AuditPhase4ApiSuccess,
  FindingSeverity,
} from "@/types/audit";

type AuditData = AuditPhase4ApiSuccess["data"];

const SEVERITY_BADGE_STYLES: Record<FindingSeverity, string> = {
  critical: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
  warning:
    "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30",
  notice:
    "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30",
  pass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30",
};

export function AuditUrlForm() {
  const [url, setUrl] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AuditData | null>(null);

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
        | AuditPhase4ApiSuccess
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
                    Analyzing...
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
            <div className="space-y-4 rounded-md border bg-muted/30 p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  <span>Analyzer Engine Complete (Phase 4)</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="outline" className={SEVERITY_BADGE_STYLES.critical}>
                    Critical: {result.analysis.countsBySeverity.critical}
                  </Badge>
                  <Badge variant="outline" className={SEVERITY_BADGE_STYLES.warning}>
                    Warning: {result.analysis.countsBySeverity.warning}
                  </Badge>
                  <Badge variant="outline" className={SEVERITY_BADGE_STYLES.notice}>
                    Notice: {result.analysis.countsBySeverity.notice}
                  </Badge>
                  <Badge variant="outline" className={SEVERITY_BADGE_STYLES.pass}>
                    Pass: {result.analysis.countsBySeverity.pass}
                  </Badge>
                </div>
              </div>

              <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
                {result.analysis.findings.map((finding) => (
                  <div
                    key={finding.id}
                    className="rounded-md border bg-background p-3 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {finding.title}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <Badge variant="secondary" className="uppercase text-[10px]">
                          {finding.category.replace("_", " ")}
                        </Badge>
                        <Badge
                          variant="outline"
                          className={`uppercase text-[10px] ${SEVERITY_BADGE_STYLES[finding.severity]}`}
                        >
                          {finding.severity}
                        </Badge>
                      </div>
                    </div>
                    <p className="text-muted-foreground">{finding.description}</p>
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">Evidence:</span>{" "}
                      {finding.evidence}
                    </p>
                    <p className="text-muted-foreground">
                      <span className="font-medium text-foreground">
                        Recommendation:
                      </span>{" "}
                      {finding.recommendation}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}