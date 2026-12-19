// Server-side hCaptcha check (https://docs.hcaptcha.com/, POST /siteverify).
// Without HCAPTCHA_SECRET the check is off, so local dev works without keys.
export const captchaOn = () => !!process.env.HCAPTCHA_SECRET;

export async function verifyCaptcha(token: unknown, req: Request): Promise<boolean> {
  const secret = process.env.HCAPTCHA_SECRET;
  if (!secret) return true;
  if (typeof token !== "string" || !token) return false;
  const body = new URLSearchParams({ secret, response: token });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (ip) body.set("remoteip", ip);
  const res = await fetch("https://api.hcaptcha.com/siteverify", {
    method: "POST",
    body,
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const data = (await res?.json().catch(() => null)) as { success?: boolean } | null;
  return data?.success === true;
}
