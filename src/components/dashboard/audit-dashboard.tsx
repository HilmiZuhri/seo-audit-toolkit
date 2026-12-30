import Link from "next/link";
import {
  ExternalLink,
  Clock,
  FileCode2,
  ArrowRightLeft,
  BookmarkCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ScoreOverview } from "@/components/dashboard/score-overview";
import { ChartsSection } from "@/components/dashboard/charts-section";
import { MetricsOverview } from "@/components/dashboard/metrics-overview";
import { FindingsExplorer } from "@/components/dashboard/findings-explorer";
import type { AuditReportData } from "@/types/audit";

interface AuditDashboardProps {
  report: AuditReportData;
}

export function AuditDashboard({ report }: AuditDashboardProps) {
  return (
    <section aria-label="SEO Audit Report" className="space-y-6 pt-6">
      <div className="flex flex-col gap-3 rounded-lg border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-semibold tracking-tight">
              Audit Report
            </h2>
            <Badge variant="outline">HTTP {report.statusCode}</Badge>
            {report.targetKeyword && (
              <Badge variant="secondary">Keyword: {report.targetKeyword}</Badge>
            )}
            {report.id ? (
              <Link
                href={`/audit/${report.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-400"
              >
                <BookmarkCheck className="h-3 w-3" />
                Saved · Permalink
              </Link>
            ) : (
              <Link
                href="/sign-in"
                className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground"
              >
                Guest Audit · Sign in to save
              </Link>
            )}
          </div>
          <a
            href={report.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex max-w-full items-center gap-1.5 break-all font-mono text-xs text-muted-foreground hover:text-foreground"
          >
            <span>{report.finalUrl}</span>
            <ExternalLink className="h-3 w-3 shrink-0" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <FileCode2 className="h-3.5 w-3.5" />
            {(report.byteLength / 1024).toFixed(1)} KB
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {report.fetchDurationMs} ms
          </span>
          <span className="inline-flex items-center gap-1">
            <ArrowRightLeft className="h-3.5 w-3.5" />
            {report.redirectCount} redirects
          </span>
        </div>
      </div>

      <ScoreOverview
        score={report.score}
        countsBySeverity={report.analysis.countsBySeverity}
      />

      <ChartsSection
        categories={report.score.categories}
        countsBySeverity={report.analysis.countsBySeverity}
      />

      <MetricsOverview facts={report.analysis.facts} />

      <FindingsExplorer findings={report.analysis.findings} />
    </section>
  );
}