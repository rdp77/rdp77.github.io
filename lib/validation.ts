// Form schemas shared by browser and server. Messages are codes; the text is in lib/i18n/dict.
// No server-only imports here: this file ships to the client.
import { z } from "zod";
import type { Dict } from "@/lib/i18n/dict";

// The CSP doesn't allow eval, which Zod otherwise probes for.
z.config({ jitless: true });

export type ValidationCode = keyof Dict["validation"];
// Checks the code exists, so a typo fails the build.
const code = (c: ValidationCode) => c;

export const ideaSchema = z.object({
  text: z.string().trim().min(10, code("ideaText")).max(280, code("ideaText")),
  name: z.string().trim().max(40, code("ideaName")).default(""),
});

export const adminKeySchema = z.object({
  key: z.string().trim().min(1, code("adminKey")),
});

export function contactSchema(needsCaptcha: boolean) {
  return z.object({
    name: z.string().trim().min(2, code("name")).max(100, code("name")),
    email: z
      .string()
      .trim()
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, code("email")),
    subject: z.string().trim().min(3, code("subject")),
    message: z.string().trim().min(10, code("message")).max(5000, code("message")),
    "h-captcha-response": needsCaptcha ? z.string().min(1, code("captcha")) : z.string().optional(),
  });
}

// First code per field, keyed by field name. The captcha field is reported as "captcha".
export function fieldErrors(error: z.ZodError): Record<string, ValidationCode> {
  const out: Record<string, ValidationCode> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    const key = field === "h-captcha-response" ? "captcha" : field;
    out[key] ??= issue.message as ValidationCode;
  }
  return out;
}
