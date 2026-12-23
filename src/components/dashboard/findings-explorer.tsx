"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, Search } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
  AuditCategory,
  AuditFinding,
  FindingSeverity,
} from "@/types/audit";

interface FindingsExplorerProps {
  findings: AuditFinding[];
}

const SEVERITY_BADGE_STYLES: Record<FindingSeverity, string> = {
  critical: "border-red-500/30 bg-red-500/15 text-red-700 dark:text-red-400",
  warning:
    "border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-400",
  notice: "border-blue-500/30 bg-blue-500/15 text-blue-700 dark:text-blue-400",
  pass: "border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
};

const SEVERITY_OPTIONS: Array<{ value: "all" | FindingSeverity; label: string }> = [
  { value: "all", label: "All Severities" },
  { value: "critical", label: "Critical" },
  { value: "warning", label: "Warning" },
  { value: "notice", label: "Notice" },
  { value: "pass", label: "Passed" },
];

const CATEGORY_OPTIONS: Array<{ value: "all" | AuditCategory; label: string }> = [
  { value: "all", label: "All Categories" },
  { value: "on_page", label: "On-Page SEO" },
  { value: "content", label: "Content" },
  { value: "technical", label: "Technical" },
  { value: "images", label: "Images" },
  { value: "links", label: "Links" },
];

export function FindingsExplorer({ findings }: FindingsExplorerProps) {
  const [severityFilter, setSeverityFilter] = useState<"all" | FindingSeverity>(
    "all"
  );
  const [categoryFilter, setCategoryFilter] = useState<"all" | AuditCategory>(
    "all"
  );
  const [query, setQuery] = useState("");
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () =>
      new Set(
        findings
          .filter((f) => f.severity === "critical" || f.severity === "warning")
          .map((f) => f.id)
      )
  );

  const filteredFindings = useMemo(() => {
    const q = query.trim().toLowerCase();
    return findings.filter((finding) => {
      if (severityFilter !== "all" && finding.severity !== severityFilter) {
        return false;
      }
      if (categoryFilter !== "all" && finding.category !== categoryFilter) {
        return false;
      }
      if (q) {
        const haystack =
          `${finding.title} ${finding.description} ${finding.evidence} ${finding.recommendation}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [findings, severityFilter, categoryFilter, query]);

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <Card>
      <CardHeader className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="text-base">
              Audit Findings &amp; Recommendations
            </CardTitle>
            <CardDescription>
              Showing {filteredFindings.length} of {findings.length} checks,
              sorted by priority
            </CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search findings..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {SEVERITY_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={severityFilter === opt.value ? "default" : "outline"}
                onClick={() => setSeverityFilter(opt.value)}
                className="h-7 px-2.5 text-xs"
              >
                {opt.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_OPTIONS.map((opt) => (
              <Button
                key={opt.value}
                type="button"
                size="sm"
                variant={categoryFilter === opt.value ? "secondary" : "ghost"}
                onClick={() => setCategoryFilter(opt.value)}
                className="h-7 px-2.5 text-xs"
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-2.5">
        {filteredFindings.length === 0 ? (
          <div className="rounded-md border border-dashed py-10 text-center text-sm text-muted-foreground">
            No findings match your current filters.
          </div>
        ) : (
          filteredFindings.map((finding) => {
            const isExpanded = expandedIds.has(finding.id);
            return (
              <div
                key={finding.id}
                className="overflow-hidden rounded-md border bg-card transition-colors"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(finding.id)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40"
                  aria-expanded={isExpanded}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-[10px] uppercase ${SEVERITY_BADGE_STYLES[finding.severity]}`}
                      >
                        {finding.severity}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] uppercase">
                        {finding.category.replace("_", " ")}
                      </Badge>
                      <span className="font-semibold text-sm text-foreground">
                        {finding.title}
                      </span>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {finding.description}
                    </p>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                </button>

                {isExpanded && (
                  <div className="grid gap-3 border-t bg-muted/20 px-4 py-3 text-xs sm:grid-cols-2">
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">Problem</p>
                      <p className="text-muted-foreground">{finding.description}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">Evidence</p>
                      <p className="break-words font-mono text-[11px] text-muted-foreground">
                        {finding.evidence}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">Impact</p>
                      <p className="text-muted-foreground">{finding.impact}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        Recommendation
                      </p>
                      <p className="text-muted-foreground">
                        {finding.recommendation}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}