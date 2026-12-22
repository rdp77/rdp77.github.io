export type ContactErrors = Partial<
  Record<"name" | "email" | "subject" | "message" | "captcha", string>
>;

// Zod is loaded on demand so it stays out of the page bundle. Call early to have it ready on submit.
export const loadValidation = () => import("@/lib/validation");

const FAIL = "Could not send your message. Check your connection and try again.";

export async function validateContact(
  get: (k: string) => string,
  needsCaptcha: boolean,
): Promise<ContactErrors> {
  const { contactSchema, fieldErrors } = await loadValidation().catch(() => {
    throw new Error(FAIL);
  });
  const r = contactSchema(needsCaptcha).safeParse({
    name: get("name"),
    email: get("email"),
    subject: get("subject"),
    message: get("message"),
    "h-captcha-response": get("h-captcha-response"),
  });
  return r.success ? {} : fieldErrors(r.error);
}

export async function submitContact(fd: FormData, accessKey: string): Promise<void> {
  fd.append("access_key", accessKey);
  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    body: fd,
    signal: AbortSignal.timeout(15000),
  }).catch(() => {
    throw new Error(FAIL);
  });
  const json = (await res.json().catch(() => null)) as {
    success: boolean;
    message?: string;
  } | null;
  if (!json?.success)
    throw new Error(res.status === 429 ? "Too many attempts. Wait a minute and retry." : FAIL);
}
