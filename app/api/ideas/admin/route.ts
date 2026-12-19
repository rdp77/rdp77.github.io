import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { captchaOn, verifyCaptcha } from "@/lib/hcaptcha";
import { listAdmin, moderate, unavailable } from "@/lib/ideas";

const ACTIONS = ["approve", "delete", "cover", "reopen"] as const;
const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
const digest = (s: string) => createHash("sha256").update(s).digest();

// After one solved captcha + right key, this cookie skips the captcha for the rest of the session.
// Its value is an HMAC of the admin key, so it can't be forged without the key; the key is still
// required on every request.
const COOKIE = "ideas_admin";
const pass = (key: string) => createHmac("sha256", key).update("captcha-ok").digest("hex");
const hasPass = (req: Request, key: string) =>
  req.headers
    .get("cookie")
    ?.split(";")
    .some((c) => c.trim() === `${COOKIE}=${pass(key)}`) ?? false;

// { denied } = response to send; { cookie } = Set-Cookie to add when the captcha was just solved.
async function guard(req: Request): Promise<{ denied: Response } | { cookie?: string }> {
  const key = process.env.IDEAS_ADMIN_KEY;
  if (!key) return { denied: json({ error: "notfound" }, 404) };
  // Captcha before the key check, so guessing the key costs one solved captcha per try.
  const fresh = captchaOn() && !hasPass(req, key);
  if (fresh && !(await verifyCaptcha(req.headers.get("x-hcaptcha"), req)))
    return { denied: json({ error: "captcha" }, 403) };
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  if (!timingSafeEqual(digest(given), digest(key)))
    return { denied: json({ error: "unauthorized" }, 401) };
  if (!fresh) return {};
  return {
    cookie: `${COOKIE}=${pass(key)}; Path=/api/ideas/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=43200`,
  };
}

export async function GET(req: Request) {
  const g = await guard(req);
  if ("denied" in g) return g.denied;
  const res = await listAdmin().then(json, unavailable);
  if (g.cookie) res.headers.append("Set-Cookie", g.cookie);
  return res;
}

export async function POST(req: Request) {
  const g = await guard(req);
  if ("denied" in g) return g.denied;
  const { id, action, url } = ((await req.json().catch(() => null)) ?? {}) as Record<
    string,
    unknown
  >;
  if (
    typeof id !== "string" ||
    !ACTIONS.includes(action as (typeof ACTIONS)[number]) ||
    (url !== undefined && typeof url !== "string")
  )
    return json({ error: "invalid" }, 400);
  const r = await moderate(id, action as (typeof ACTIONS)[number], url as string | undefined).catch(
    () => null,
  );
  if (!r) return unavailable();
  if ("ok" in r) return json(r);
  return json(r, r.error === "notfound" ? 404 : 400);
}
