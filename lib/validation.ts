// Form schemas shared by browser and server. No server-only imports here: this file ships to the client.
import { z } from "zod";

export const IDEA_TEXT_MSG = "Ideas need 10 to 280 characters.";

export const ideaSchema = z.object({
  text: z.string().trim().min(10, IDEA_TEXT_MSG).max(280, IDEA_TEXT_MSG),
  name: z.string().trim().max(40, "Name must be 40 characters or fewer.").default(""),
});

export const adminKeySchema = z.object({
  key: z.string().trim().min(1, "Enter the admin key."),
});

export function contactSchema(needsCaptcha: boolean) {
  return z.object({
    name: z.string().trim().min(2, "Please enter your name.").max(100, "Please enter your name."),
    email: z
      .string()
      .trim()
      .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Enter a valid email."),
    subject: z.string().trim().min(3, "Please add a subject."),
    message: z
      .string()
      .trim()
      .min(10, "Message must be 10 to 5000 characters.")
      .max(5000, "Message must be 10 to 5000 characters."),
    "h-captcha-response": needsCaptcha
      ? z.string().min(1, "Please complete the verification.")
      : z.string().optional(),
  });
}

// First message per field, keyed by field name. The captcha field is reported as "captcha".
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "");
    const key = field === "h-captcha-response" ? "captcha" : field;
    out[key] ??= issue.message;
  }
  return out;
}
