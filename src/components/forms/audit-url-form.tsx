"use client";

import { useState } from "react";
import {
  Globe,
  Search,
  Sparkles,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import type {
  AuditApiError,
  AuditApiSuccess,
  AuditReportData,
} from "@/types/audit";

interface AuditUrlFormProps {
  isLoading: boolean;
  error: string | null;
  onStart: () => void;
  onSuccess: (report: AuditReportData) => void;
  onError: (message: string) => void;
}

export function AuditUrlForm({
  isLoading,
  error,
  onStart,
  onSuccess,
  onError,
}: AuditUrlFormProps) {
  const [url, setUrl] = useState("");
  const [targetKeyword, setTargetKeyword] = useState("");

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

    const validationError = validateBasicUrl(url);
    if (validationError) {
      onError(validationError);
      return;
    }

    onStart();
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
        | AuditApiSuccess
        | AuditApiError;

      if (!response.ok || !payload.success) {
        const message = !payload.success
          ? payload.error.message
          : "Failed to audit the target webpage.";
        onError(message);
        return;
      }

      onSuccess(payload.data);
    } catch {
      onError("Network error while contacting the audit server.");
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
                    Auditing...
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
        </form>
      </CardContent>
    </Card>
  );
}