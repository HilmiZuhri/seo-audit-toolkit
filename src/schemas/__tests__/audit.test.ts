import { describe, expect, it } from "vitest";
import { auditRequestSchema } from "@/schemas/audit";

describe("auditRequestSchema", () => {
  it("accepts valid http and https URLs with optional keyword", () => {
    const res = auditRequestSchema.safeParse({
      url: "https://example.com/seo-guide",
      targetKeyword: "seo guide",
    });
    expect(res.success).toBe(true);
  });

  it("rejects non-http protocols like ftp", () => {
    const res = auditRequestSchema.safeParse({
      url: "ftp://example.com/file.html",
    });
    expect(res.success).toBe(false);
  });

  it("rejects URLs with embedded credentials", () => {
    const res = auditRequestSchema.safeParse({
      url: "https://admin:secret@example.com",
    });
    expect(res.success).toBe(false);
  });

  it("rejects empty URL", () => {
    const res = auditRequestSchema.safeParse({ url: "   " });
    expect(res.success).toBe(false);
  });
});