import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowUpRight, History, Plus } from "lucide-react";
import { listAuditsByUser } from "@/lib/audit-repository";
import { getServerSession } from "@/lib/session";
import { DeleteAuditButton } from "@/components/history/delete-audit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

function getScoreTextClass(score: number): string {
  if (score >= 90) return "text-emerald-600 dark:text-emerald-400";
  if (score >= 75) return "text-blue-600 dark:text-blue-400";
  if (score >= 50) return "text-amber-600 dark:text-amber-400";
  return "text-red-600 dark:text-red-400";
}

function formatDate(isoString: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(isoString));
}

export default async function HistoryPage() {
  const session = await getServerSession();
  if (!session?.user?.id) {
    redirect("/sign-in?callbackUrl=/history");
  }

  const audits = await listAuditsByUser(session.user.id, 50);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-10 space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" />
            <h1 className="text-2xl font-bold tracking-tight">Audit History</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Saved audits for {session.user.email}.
          </p>
        </div>

        <Link href="/">
          <Button size="sm">
            <Plus className="mr-1.5 h-4 w-4" />
            New Audit
          </Button>
        </Link>
      </div>

      {audits.length === 0 ? (
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-base">No saved audits yet</CardTitle>
            <CardDescription>
              Run your first webpage audit while signed in to save its score and
              findings here.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex justify-center pb-6">
            <Link href="/">
              <Button>Start First Audit</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {audits.map((item) => (
            <Card key={item.id} className="transition-colors hover:bg-muted/20">
              <CardContent className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/audit/${item.id}`}
                      className="inline-flex items-center gap-1 break-all font-mono text-sm font-medium hover:underline"
                    >
                      <span>{item.finalUrl}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </Link>
                    {item.targetKeyword && (
                      <Badge variant="secondary" className="text-[10px]">
                        {item.targetKeyword}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(item.createdAt)}</span>
                    <span>·</span>
                    <span className="text-red-600 dark:text-red-400">
                      {item.criticalCount} critical
                    </span>
                    <span className="text-amber-600 dark:text-amber-400">
                      {item.warningCount} warning
                    </span>
                    <span className="text-blue-600 dark:text-blue-400">
                      {item.noticeCount} notice
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400">
                      {item.passCount} pass
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <div className="text-right">
                    <p
                      className={`text-2xl font-bold leading-none ${getScoreTextClass(
                        item.overallScore
                      )}`}
                    >
                      {item.overallScore}
                    </p>
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      {item.grade}
                    </p>
                  </div>

                  <Link href={`/audit/${item.id}`}>
                    <Button variant="outline" size="sm">
                      View Report
                    </Button>
                  </Link>

                  <DeleteAuditButton auditId={item.id} />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}