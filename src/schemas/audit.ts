import { z } from "zod";

export const auditRequestSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1, "Please enter a webpage URL.")
    .max(2048, "URL is too long (maximum 2048 characters).")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    }, "URL must be a valid http:// or https:// address.")
    .refine((value) => {
      try {
        const parsed = new URL(value);
        return !parsed.username && !parsed.password;
      } catch {
        return false;
      }
    }, "URL must not contain embedded credentials."),

  targetKeyword: z
    .string()
    .trim()
    .max(120, "Target keyword must be 120 characters or fewer.")
    .optional()
    .default(""),
});

export type AuditRequestInput = z.infer<typeof auditRequestSchema>;