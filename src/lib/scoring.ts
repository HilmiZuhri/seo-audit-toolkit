import type {
  AuditCategory,
  AuditFinding,
  AuditScoreResult,
  CategoryScore,
  FindingSeverity,
  ScoreGrade,
} from "@/types/audit";

export interface ScoringConfig {
  categoryLabels: Record<AuditCategory, string>;
  categoryWeights: Record<AuditCategory, number>;
  severityPenalties: Record<FindingSeverity, number>;
  findingPenaltyOverrides: Record<string, number>;
  gradeThresholds: {
    excellent: number;
    good: number;
    needsImprovement: number;
  };
}

export const DEFAULT_SCORING_CONFIG: ScoringConfig = {
  categoryLabels: {
    on_page: "On-Page SEO",
    content: "Content",
    technical: "Technical SEO",
    images: "Images",
    links: "Links",
  },
  categoryWeights: {
    on_page: 0.3,
    content: 0.25,
    technical: 0.2,
    images: 0.15,
    links: 0.1,
  },
  severityPenalties: {
    critical: 25,
    warning: 12,
    notice: 4,
    pass: 0,
  },
  // Specific high-impact rules can override generic severity penalties
  findingPenaltyOverrides: {
    "tech-robots-noindex": 45,
    "images-none": 2,
  },
  gradeThresholds: {
    excellent: 90,
    good: 75,
    needsImprovement: 50,
  },
};

export const SCORE_DISCLAIMER =
  "Heuristic audit score calculated from deterministic on-page, content, and technical checks. This is not an official Google ranking score.";

const SEVERITY_PRIORITY: Record<FindingSeverity, number> = {
  critical: 0,
  warning: 1,
  notice: 2,
  pass: 3,
};

const CATEGORY_ORDER: AuditCategory[] = [
  "on_page",
  "content",
  "technical",
  "images",
  "links",
];

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function getGrade(
  score: number,
  thresholds: ScoringConfig["gradeThresholds"]
): ScoreGrade {
  if (score >= thresholds.excellent) return "Excellent";
  if (score >= thresholds.good) return "Good";
  if (score >= thresholds.needsImprovement) return "Needs Improvement";
  return "Poor";
}

export function sortFindingsBySeverity(
  findings: AuditFinding[]
): AuditFinding[] {
  return [...findings].sort(
    (a, b) => SEVERITY_PRIORITY[a.severity] - SEVERITY_PRIORITY[b.severity]
  );
}

export function calculateAuditScore(
  findings: AuditFinding[],
  config: ScoringConfig = DEFAULT_SCORING_CONFIG
): AuditScoreResult {
  const categories: CategoryScore[] = CATEGORY_ORDER.map((category) => {
    const categoryFindings = findings.filter((f) => f.category === category);

    const counts: Record<FindingSeverity, number> = {
      critical: 0,
      warning: 0,
      notice: 0,
      pass: 0,
    };

    let penaltyTotal = 0;

    for (const finding of categoryFindings) {
      counts[finding.severity] += 1;
      const override = config.findingPenaltyOverrides[finding.id];
      const penalty =
        override !== undefined
          ? override
          : config.severityPenalties[finding.severity];
      penaltyTotal += penalty;
    }

    const score = clampScore(100 - penaltyTotal);

    return {
      category,
      label: config.categoryLabels[category],
      score,
      weight: config.categoryWeights[category],
      counts,
    };
  });

  const weightSum = categories.reduce((sum, item) => sum + item.weight, 0);
  const weightedTotal = categories.reduce(
    (sum, item) => sum + item.score * item.weight,
    0
  );

  const overallScore =
    weightSum > 0 ? clampScore(weightedTotal / weightSum) : 0;

  return {
    overallScore,
    grade: getGrade(overallScore, config.gradeThresholds),
    disclaimer: SCORE_DISCLAIMER,
    categories,
  };
}