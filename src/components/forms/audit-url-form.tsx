"use client";

import { useState } from "react";
import {
  Globe,
  Search,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

interface SubmittedAuditInput {
  url: string;
  targetKeyword: string;
}

export function AuditUrlForm() {
  const [url, setUrl] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submittedData, setSubmittedData] = useState<SubmittedAuditInput | null>(
    null
  );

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

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmittedData(null);

    const validationError = validateBasicUrl(url);
    if (validationError) {
      setError(validationError);
      return;
    }

    // In Phase 2, this payload will be sent to our server-side fetcher
    setSubmittedData({
      url: url.trim(),
      targetKeyword: targetKeyword.trim(),
    });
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
                  className="pl-9"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? "url-error" : undefined}
                />
              </div>
              <Button type="submit" className="sm:w-auto">
                <Search className="mr-2 h-4 w-4" />
                Run Audit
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

          {submittedData && (
            <div className="rounded-md border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-400">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Valid input (Phase 1 Foundation Check)</span>
              </div>
              <p className="mt-1 text-xs opacity-90">
                URL ready for server-side fetching in Phase 2:{" "}
                <code className="font-mono font-semibold">
                  {submittedData.url}
                </code>
                {submittedData.targetKeyword && (
                  <>
                    {" "}
                    | Keyword:{" "}
                    <code className="font-mono font-semibold">
                      {submittedData.targetKeyword}
                    </code>
                  </>
                )}
              </p>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}