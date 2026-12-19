import { ipHash, requestHash, unavailable, vote } from "@/lib/ideas";
import { bump } from "@/lib/token-store";

const VOTE_MAX = 30; // per IP hash per minute
const COOKIE = "iv";
const YEAR = 60 * 60 * 24 * 365;

// Random per-browser voter id. Not tied to anything else; only its keyed hash reaches KV.
function voterId(req: Request): { id: string; fresh: boolean } {
  const m = req.headers.get("cookie")?.match(/(?:^|;\s*)iv=([\w-]{16})(?:;|$)/);
  if (m) return { id: m[1], fresh: false };
  const id = Buffer.from(crypto.getRandomValues(new Uint8Array(12))).toString("base64url");
  return { id, fresh: true };
}
type Ctx = { params: Promise<{ id: string }> };

export function POST(req: Request, ctx: Ctx) {
  return cast(req, ctx).catch(unavailable);
}

async function cast(req: Request, { params }: Ctx) {
  const { id } = await params;
  const { dir } = ((await req.json().catch(() => null)) ?? {}) as { dir?: unknown };
  if (dir !== 1 && dir !== -1 && dir !== 0)
    return Response.json({ error: "invalid" }, { status: 400 });
  const ip = await requestHash(req);
  if (((await bump(`ideas:rl:v:${ip}`, 60)) ?? 0) > VOTE_MAX)
    return Response.json({ error: "limit" }, { status: 429 });
  const v = voterId(req);
  const r = await vote(id, await ipHash(`voter:${v.id}`), dir, ip);
  if ("error" in r) {
    const status = r.error === "iplimit" ? 429 : r.error === "closed" ? 409 : 404;
    return Response.json(r, { status });
  }
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (v.fresh)
    headers.set(
      "Set-Cookie",
      `${COOKIE}=${v.id}; Path=/api/ideas; Max-Age=${YEAR}; HttpOnly; SameSite=Lax${
        process.env.NODE_ENV === "production" ? "; Secure" : ""
      }`,
    );
  return Response.json(r, { headers });
}
