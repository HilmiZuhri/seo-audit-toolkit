"use client";

import { useState } from "react";
import { AuditUrlForm } from "@/components/forms/audit-url-form";
import { AuditDashboard } from "@/components/dashboard/audit-dashboard";
import type { AuditReportData } from "@/types/audit";

function AuditLoadingSkeleton() {
  return (
    <div className="space-y-4 pt-6" aria-live="polite" aria-busy="true">
      <div className="h-20 animate-pulse rounded-lg border bg-muted/50" />
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-48 animate-pulse rounded-lg border bg-muted/50 lg:col-span-5" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-7">
          <div className="h-22 animate-pulse rounded-lg border bg-muted/50" />
          <div className="h-22 animate-pulse rounded-lg border bg-muted/50" />
          <div className="h-22 animate-pulse rounded-lg border bg-muted/50" />
          <div className="h-22 animate-pulse rounded-lg border bg-muted/50" />
        </div>
      </div>
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-72 animate-pulse rounded-lg border bg-muted/50 lg:col-span-7" />
        <div className="h-72 animate-pulse rounded-lg border bg-muted/50 lg:col-span-5" />
      </div>
    </div>
  );
}

export function AuditWorkspace() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<AuditReportData | null>(null);

  function handleStart() {
    setIsLoading(true);
    setError(null);
    setReport(null);
  }

  function handleSuccess(data: AuditReportData) {
    setIsLoading(false);
    setReport(data);
  }

  function handleError(message: string) {
    setIsLoading(false);
    setError(message);
  }

  return (
    <div className="space-y-6">
      <div className="mx-auto max-w-3xl text-left">
        <AuditUrlForm
          isLoading={isLoading}
          error={error}
          onStart={handleStart}
          onSuccess={handleSuccess}
          onError={handleError}
        />
      </div>

      {isLoading && <AuditLoadingSkeleton />}
      {!isLoading && report && <AuditDashboard report={report} />}
    </div>
  );
}