import { describe, expect, it } from "vitest";
import {
  calculateAuditScore,
  DEFAULT_SCORING_CONFIG,
  sortFindingsBySeverity,
} from "@/lib/scoring";
import type { AuditFinding } from "@/types/audit";

function makeFinding(
  overrides: Partial<AuditFinding> & Pick<AuditFinding, "id" | "category" | "severity">
): AuditFinding {
  return {
    type: "test",
    title: "Test finding",
    description: "Desc",
    evidence: "Evidence",
    impact: "Impact",
    recommendation: "Fix",
    ...overrides,
  };
}

describe("calculateAuditScore", () => {
  it("returns 100 and Excellent grade when all findings pass", () => {
    const findings: AuditFinding[] = [
      makeFinding({ id: "f1", category: "on_page", severity: "pass" }),
      makeFinding({ id: "f2", category: "content", severity: "pass" }),
      makeFinding({ id: "f3", category: "technical", severity: "pass" }),
      makeFinding({ id: "f4", category: "images", severity: "pass" }),
      makeFinding({ id: "f5", category: "links", severity: "pass" }),
    ];

    const result = calculateAuditScore(findings);
    expect(result.overallScore).toBe(100);
    expect(result.grade).toBe("Excellent");
  });

  it("applies severity penalties and finding overrides accurately", () => {
    const findings: AuditFinding[] = [
      makeFinding({ id: "tech-robots-noindex", category: "technical", severity: "critical" }), // override 45 -> 55
      makeFinding({ id: "title-too-short", category: "on_page", severity: "warning" }), // 12 -> 88
    ];

    const result = calculateAuditScore(findings);
    const techCat = result.categories.find((c) => c.category === "technical");
    const onPageCat = result.categories.find((c) => c.category === "on_page");

    expect(techCat?.score).toBe(55);
    expect(onPageCat?.score).toBe(88);
    expect(result.overallScore).toBeLessThan(100);
  });

  it("clamps category scores at 0 when penalties exceed 100", () => {
    const findings: AuditFinding[] = [
      makeFinding({ id: "c1", category: "on_page", severity: "critical" }),
      makeFinding({ id: "c2", category: "on_page", severity: "critical" }),
      makeFinding({ id: "c3", category: "on_page", severity: "critical" }),
      makeFinding({ id: "c4", category: "on_page", severity: "critical" }),
      makeFinding({ id: "c5", category: "on_page", severity: "critical" }),
    ];

    const result = calculateAuditScore(findings);
    const onPageCat = result.categories.find((c) => c.category === "on_page");
    expect(onPageCat?.score).toBe(0);
  });

  it("supports custom scoring configuration", () => {
    const customConfig = {
      ...DEFAULT_SCORING_CONFIG,
      severityPenalties: {
        critical: 50,
        warning: 20,
        notice: 5,
        pass: 0,
      },
    };

    const findings: AuditFinding[] = [
      makeFinding({ id: "w1", category: "links", severity: "warning" }),
    ];

    const result = calculateAuditScore(findings, customConfig);
    const linksCat = result.categories.find((c) => c.category === "links");
    expect(linksCat?.score).toBe(80);
  });
});

describe("sortFindingsBySeverity", () => {
  it("orders critical -> warning -> notice -> pass", () => {
    const findings: AuditFinding[] = [
      makeFinding({ id: "1", category: "on_page", severity: "pass" }),
      makeFinding({ id: "2", category: "on_page", severity: "notice" }),
      makeFinding({ id: "3", category: "on_page", severity: "critical" }),
      makeFinding({ id: "4", category: "on_page", severity: "warning" }),
    ];

    const sorted = sortFindingsBySeverity(findings);
    expect(sorted.map((f) => f.severity)).toEqual([
      "critical",
      "warning",
      "notice",
      "pass",
    ]);
  });
});