import type { AuditCategory, AuditFinding, FindingSeverity } from "@/types/audit";

export interface CreateFindingInput {
  id: string;
  category: AuditCategory;
  type: string;
  severity: FindingSeverity;
  title: string;
  description: string;
  evidence: string;
  impact: string;
  recommendation: string;
}

export function createFinding(input: CreateFindingInput): AuditFinding {
  return { ...input };
}

export function normalizeSpace(text: string): string {
  return text.replace(/\s+/g, " ").trim().toLowerCase();
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function containsKeyword(
  text: string | null | undefined,
  keyword: string
): boolean {
  if (!text || !keyword.trim()) return false;

  const normalizedText = normalizeSpace(text);
  const normalizedKeyword = normalizeSpace(keyword);
  if (!normalizedKeyword) return false;

  // Use word boundaries for alphanumeric keywords so "go" doesn't match "going"
  if (/^[a-z0-9\s-]+$/i.test(normalizedKeyword)) {
    const pattern = new RegExp(`\\b${escapeRegExp(normalizedKeyword)}\\b`, "i");
    return pattern.test(normalizedText);
  }

  return normalizedText.includes(normalizedKeyword);
}

export function countKeywordOccurrences(
  text: string,
  keyword: string
): number {
  const normalizedText = normalizeSpace(text);
  const normalizedKeyword = normalizeSpace(keyword);
  if (!normalizedText || !normalizedKeyword) return 0;

  const escaped = escapeRegExp(normalizedKeyword);
  const pattern = /^[a-z0-9\s-]+$/i.test(normalizedKeyword)
    ? new RegExp(`\\b${escaped}\\b`, "gi")
    : new RegExp(escaped, "gi");

  const matches = normalizedText.match(pattern);
  return matches ? matches.length : 0;
}

export function extractWords(text: string): string[] {
  const cleaned = text.toLowerCase().replace(/[^\p{L}\p{N}\s'-]/gu, " ");
  return cleaned
    .split(/\s+/)
    .map((w) => w.replace(/^['-]+|['-]+$/g, ""))
    .filter((w) => w.length > 0);
}