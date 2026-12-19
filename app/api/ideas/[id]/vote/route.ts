import { requestHash, unavailable, vote } from "@/lib/ideas";
import { bump } from "@/lib/token-store";

const VOTE_MAX = 30; // per IP hash per minute
type Ctx = { params: Promise<{ id: string }> };

export function POST(req: Request, ctx: Ctx) {
  return cast(req, ctx).catch(unavailable);
}

async function cast(req: Request, { params }: Ctx) {
  const { id } = await params;
  const { dir } = ((await req.json().catch(() => null)) ?? {}) as { dir?: unknown };
  if (dir !== 1 && dir !== -1 && dir !== 0)
    return Response.json({ error: "invalid" }, { status: 400 });
  const who = await requestHash(req);
  if (((await bump(`ideas:rl:v:${who}`, 60)) ?? 0) > VOTE_MAX)
    return Response.json({ error: "limit" }, { status: 429 });
  const r = await vote(id, who, dir);
  if ("error" in r) return Response.json(r, { status: r.error === "closed" ? 409 : 404 });
  return Response.json(r, { headers: { "Cache-Control": "no-store" } });
}
