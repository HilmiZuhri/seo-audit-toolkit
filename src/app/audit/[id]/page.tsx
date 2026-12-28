import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAuditById } from "@/lib/audit-repository";
import { AuditDashboard } from "@/components/dashboard/audit-dashboard";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

interface AuditDetailPageProps {
  params: Promise<{ id: string }>;
}

export default async function AuditDetailPage({
  params,
}: AuditDetailPageProps) {
  const { id } = await params;
  const report = await getAuditById(id);

  if (!report) {
    notFound();
  }

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="flex items-center justify-between">
        <Link href="/history">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="mr-1.5 h-4 w-4" />
            Back to History
          </Button>
        </Link>
        <p className="text-xs text-muted-foreground">
          Saved on{" "}
          {new Intl.DateTimeFormat("en-US", {
            dateStyle: "medium",
            timeStyle: "short",
          }).format(new Date(report.auditedAt))}
        </p>
      </div>

      <AuditDashboard report={report} />
    </div>
  );
}