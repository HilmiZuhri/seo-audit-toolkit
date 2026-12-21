import { describe, expect, it } from "vitest";
import { parseHtml } from "@/lib/parser";
import { runAuditAnalyzers } from "@/analyzers";

describe("runAuditAnalyzers", () => {
  it("flags critical issues when title, H1, HTTPS, and indexability fail", () => {
    const badHtml = `
      <html>
        <head>
          <meta name="robots" content="noindex, nofollow" />
        </head>
        <body>
          <h3>Skipped straight to H3</h3>
          <p>Short text.</p>
        </body>
      </html>
    `;

    const parsed = parseHtml(badHtml, "http://example.com/Test_Page?id=1");
    const result = runAuditAnalyzers(parsed, "");

    const ids = new Set(result.findings.map((f) => f.id));
    expect(ids.has("title-missing")).toBe(true);
    expect(ids.has("headings-missing-h1")).toBe(true);
    expect(ids.has("url-not-https")).toBe(true);
    expect(ids.has("tech-robots-noindex")).toBe(true);
    expect(result.countsBySeverity.critical).toBe(4);
  });

  it("evaluates keyword placement only when targetKeyword is provided", () => {
    const html = `
      <html lang="en">
        <head><title>Complete Guide to TypeScript Testing</title></head>
        <body>
          <h1>TypeScript Testing Basics</h1>
          <p>Learn TypeScript testing with practical examples.</p>
        </body>
      </html>
    `;

    const parsed = parseHtml(html, "https://example.com/typescript-testing");

    const withoutKeyword = runAuditAnalyzers(parsed, "");
    expect(withoutKeyword.facts.keywords.provided).toBe(false);

    const withKeyword = runAuditAnalyzers(parsed, "TypeScript Testing");
    expect(withKeyword.facts.keywords.provided).toBe(true);
    expect(withKeyword.facts.keywords.inTitle).toBe(true);
    expect(withKeyword.facts.keywords.inH1).toBe(true);
    expect(withKeyword.facts.keywords.inBody).toBe(true);
  });
});