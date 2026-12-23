"use client";

import { Info, AlertOctagon, AlertTriangle, Bell, CheckCircle2 } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { AuditScoreResult, FindingSeverity } from "@/types/audit";

interface ScoreOverviewProps {
  score: AuditScoreResult;
  countsBySeverity: Record<FindingSeverity, number>;
}

function getScoreColor(score: number): string {
  if (score >= 90) return "#10b981"; // emerald-500
  if (score >= 75) return "#3b82f6"; // blue-500
  if (score >= 50) return "#f59e0b"; // amber-500
  return "#ef4444"; // red-500
}

function getScoreTextClass(score: number): string {
  if (score >= 90) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 75) return "text-blue-600 dark:text-blue-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

export function ScoreOverview({ score, countsBySeverity }: ScoreOverviewProps) {
  const gaugeColor = getScoreColor(score.overallScore);
  const gaugeData = [
    { name: "Score", value: score.overallScore },
    { name: "Remaining", value: Math.max(0, 100 - score.overallScore) },
  ];

  const summaryCards = [
    {
      label: "Critical",
      count: countsBySeverity.critical,
      icon: AlertOctagon,
      style: "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20",
      hint: "High-impact issues",
    },
    {
      label: "Warnings",
      count: countsBySeverity.warning,
      icon: AlertTriangle,
      style:
        "text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20",
      hint: "Recommended fixes",
    },
    {
      label: "Notices",
      count: countsBySeverity.notice,
      icon: Bell,
      style: "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20",
      hint: "Optimization hints",
    },
    {
      label: "Passed",
      count: countsBySeverity.pass,
      icon: CheckCircle2,
      style:
        "text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
      hint: "Checks passed",
    },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-5">
        <CardContent className="flex h-full flex-col justify-between gap-4 pt-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="relative h-32 w-32 shrink-0 min-w-0">
              <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                <PieChart>
                  <Pie
                    data={gaugeData}
                    dataKey="value"
                    cx="50%"
                    cy="50%"
                    startAngle={90}
                    endAngle={-270}
                    innerRadius={44}
                    outerRadius={58}
                    stroke="none"
                    isAnimationActive={true}
                  >
                    <Cell fill={gaugeColor} />
                    <Cell fill="rgba(148, 163, 184, 0.2)" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className={`text-3xl font-bold leading-none ${getScoreTextClass(
                    score.overallScore
                  )}`}
                >
                  {score.overallScore}
                </span>
                <span className="mt-1 text-[11px] text-muted-foreground">
                  / 100
                </span>
              </div>
            </div>

            <div className="space-y-2 text-center sm:text-left">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Overall Heuristic Score
              </p>
              <div className="flex items-center justify-center gap-2 sm:justify-start">
                <Badge variant="secondary" className="text-xs font-semibold">
                  {score.grade}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                Weighted score across On-Page SEO, Content, Technical SEO,
                Images, and Links.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-md border bg-muted/40 px-3 py-2 text-[11px] text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{score.disclaimer}</span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-2 gap-4 lg:col-span-7">
        {summaryCards.map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label} className="justify-center">
              <CardContent className="flex items-center gap-4 pt-6">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${item.style}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-2xl font-bold leading-none">
                    {item.count}
                  </p>
                  <p className="mt-1 text-sm font-medium">{item.label}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {item.hint}
                  </p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}