import { createHash, timingSafeEqual } from "node:crypto";
import { listAdmin, moderate, unavailable } from "@/lib/ideas";

const ACTIONS = ["approve", "delete", "cover", "reopen"] as const;
const noStore = { "Cache-Control": "no-store" };
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: noStore });
const digest = (s: string) => createHash("sha256").update(s).digest();

// null = allowed; otherwise the response to send. Unset key hides the endpoint entirely.
function guard(req: Request): Response | null {
  const key = process.env.IDEAS_ADMIN_KEY;
  if (!key) return json({ error: "notfound" }, 404);
  const given = req.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return timingSafeEqual(digest(given), digest(key)) ? null : json({ error: "unauthorized" }, 401);
}

export async function GET(req: Request) {
  return guard(req) ?? listAdmin().then(json, unavailable);
}

export async function POST(req: Request) {
  const denied = guard(req);
  if (denied) return denied;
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
