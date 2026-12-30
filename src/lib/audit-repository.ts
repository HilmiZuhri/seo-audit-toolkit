import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { SCORE_DISCLAIMER, sortFindingsBySeverity } from "@/lib/scoring";
import type {
  AuditFactsBundle,
  AuditFinding,
  AuditHistoryItem,
  AuditReportData,
  CategoryScore,
  ScoreGrade,
} from "@/types/audit";

export async function saveAuditReport(
  report: AuditReportData,
  userId: string
): Promise<AuditReportData> {
  const created = await prisma.audit.create({
    data: {
      userId,
      requestedUrl: report.requestedUrl,
      finalUrl: report.finalUrl,
      targetKeyword: report.targetKeyword,
      statusCode: report.statusCode,
      redirectCount: report.redirectCount,
      fetchDurationMs: report.fetchDurationMs,
      byteLength: report.byteLength,
      overallScore: report.score.overallScore,
      grade: report.score.grade,
      criticalCount: report.analysis.countsBySeverity.critical,
      warningCount: report.analysis.countsBySeverity.warning,
      noticeCount: report.analysis.countsBySeverity.notice,
      passCount: report.analysis.countsBySeverity.pass,
      categoryScores: report.score.categories as unknown as Prisma.InputJsonValue,
      facts: report.analysis.facts as unknown as Prisma.InputJsonValue,
      findings: {
        create: report.analysis.findings.map((finding) => ({
          ruleId: finding.id,
          category: finding.category,
          type: finding.type,
          severity: finding.severity,
          title: finding.title,
          description: finding.description,
          evidence: finding.evidence,
          impact: finding.impact,
          recommendation: finding.recommendation,
        })),
      },
    },
    select: {
      id: true,
      createdAt: true,
    },
  });

  return {
    ...report,
    id: created.id,
    auditedAt: created.createdAt.toISOString(),
  };
}

export async function getAuditByIdForUser(
  id: string,
  userId: string
): Promise<AuditReportData | null> {
  const record = await prisma.audit.findFirst({
    where: { id, userId },
    include: { findings: true },
  });

  if (!record) return null;

  const mappedFindings: AuditFinding[] = record.findings.map((f) => ({
    id: f.ruleId,
    category: f.category,
    type: f.type,
    severity: f.severity,
    title: f.title,
    description: f.description,
    evidence: f.evidence,
    impact: f.impact,
    recommendation: f.recommendation,
  }));

  const sortedFindings = sortFindingsBySeverity(mappedFindings);

  return {
    id: record.id,
    requestedUrl: record.requestedUrl,
    finalUrl: record.finalUrl,
    targetKeyword: record.targetKeyword,
    statusCode: record.statusCode,
    redirectCount: record.redirectCount,
    fetchDurationMs: record.fetchDurationMs,
    byteLength: record.byteLength,
    auditedAt: record.createdAt.toISOString(),
    score: {
      overallScore: record.overallScore,
      grade: record.grade as ScoreGrade,
      disclaimer: SCORE_DISCLAIMER,
      categories: record.categoryScores as unknown as CategoryScore[],
    },
    analysis: {
      facts: record.facts as unknown as AuditFactsBundle,
      findings: sortedFindings,
      countsBySeverity: {
        critical: record.criticalCount,
        warning: record.warningCount,
        notice: record.noticeCount,
        pass: record.passCount,
      },
    },
  };
}

export async function listAuditsByUser(
  userId: string,
  limit = 50
): Promise<AuditHistoryItem[]> {
  const rows = await prisma.audit.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      finalUrl: true,
      targetKeyword: true,
      overallScore: true,
      grade: true,
      criticalCount: true,
      warningCount: true,
      noticeCount: true,
      passCount: true,
      createdAt: true,
    },
  });

  return rows.map((row) => ({
    id: row.id,
    finalUrl: row.finalUrl,
    targetKeyword: row.targetKeyword,
    overallScore: row.overallScore,
    grade: row.grade as ScoreGrade,
    criticalCount: row.criticalCount,
    warningCount: row.warningCount,
    noticeCount: row.noticeCount,
    passCount: row.passCount,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function deleteAuditByIdForUser(
  id: string,
  userId: string
): Promise<boolean> {
  // deleteMany enforces both id and userId atomically in a single SQL query
  const result = await prisma.audit.deleteMany({
    where: { id, userId },
  });
  return result.count > 0;
}