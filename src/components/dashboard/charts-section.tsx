"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  PieChart,
  Pie,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { CategoryScore, FindingSeverity } from "@/types/audit";

interface ChartsSectionProps {
  categories: CategoryScore[];
  countsBySeverity: Record<FindingSeverity, number>;
}

const SEVERITY_COLORS: Record<FindingSeverity, string> = {
  critical: "#ef4444",
  warning: "#f59e0b",
  notice: "#3b82f6",
  pass: "#10b981",
};

function getBarColor(score: number): string {
  if (score >= 90) return "#10b981";
  if (score >= 75) return "#3b82f6";
  if (score >= 50) return "#f59e0b";
  return "#ef4444";
}

export function ChartsSection({
  categories,
  countsBySeverity,
}: ChartsSectionProps) {
  const categoryData = categories.map((cat) => ({
    name: cat.label,
    score: cat.score,
    weightLabel: `${Math.round(cat.weight * 100)}%`,
  }));

  const distributionData = (
    [
      { key: "critical", name: "Critical", value: countsBySeverity.critical },
      { key: "warning", name: "Warning", value: countsBySeverity.warning },
      { key: "notice", name: "Notice", value: countsBySeverity.notice },
      { key: "pass", name: "Passed", value: countsBySeverity.pass },
    ] as const
  ).filter((item) => item.value > 0);

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <Card className="lg:col-span-7">
        <CardHeader>
          <CardTitle className="text-base">Category Score Breakdown</CardTitle>
          <CardDescription>
            Heuristic score (0–100) for each SEO audit category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={categoryData}
                margin={{ top: 8, right: 16, left: -16, bottom: 8 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="rgba(148, 163, 184, 0.25)"
                />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: "currentColor" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: "rgba(148, 163, 184, 0.1)" }}
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                  formatter={(value) => [`${value ?? 0} / 100`, "Score"]}
                />
                <Bar dataKey="score" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {categoryData.map((entry) => (
                    <Cell key={entry.name} fill={getBarColor(entry.score)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            {categoryData.map((cat) => (
              <span key={cat.name}>
                {cat.name}:{" "}
                <strong className="text-foreground">{cat.weightLabel}</strong>{" "}
                weight
              </span>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="lg:col-span-5">
        <CardHeader>
          <CardTitle className="text-base">Findings Distribution</CardTitle>
          <CardDescription>
            Breakdown of audit checks by severity level
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-52 w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <PieChart>
                <Pie
                  data={distributionData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {distributionData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={SEVERITY_COLORS[entry.key]}
                      stroke="none"
                    />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid var(--border)",
                    backgroundColor: "var(--popover)",
                    color: "var(--popover-foreground)",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
            {distributionData.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between rounded-md border px-2.5 py-1.5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: SEVERITY_COLORS[item.key] }}
                  />
                  <span>{item.name}</span>
                </div>
                <span className="font-semibold">{item.value}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}