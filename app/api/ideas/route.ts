import { listPublic, requestHash, submit } from "@/lib/ideas";
import { bump, kvOn } from "@/lib/token-store";

const SUBMIT_MAX = 3; // per IP hash per hour
const unavailable = () => Response.json({ error: "unavailable" }, { status: 503 });

export async function GET() {
  if (!kvOn) return unavailable();
  return Response.json(await listPublic(), {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" },
  });
}

export async function POST(req: Request) {
  if (!kvOn) return unavailable();
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const { text, name = "", website } = body ?? {};
  if (typeof text !== "string" || typeof name !== "string")
    return Response.json({ error: "invalid" }, { status: 400 });
  // Honeypot: bots fill every field. Look successful, save nothing.
  if (website) return Response.json({ id: "ok" });
  if (((await bump(`ideas:rl:s:${await requestHash(req)}`, 3600)) ?? 0) > SUBMIT_MAX)
    return Response.json({ error: "limit" }, { status: 429 });
  const r = await submit(text, name);
  if ("id" in r) return Response.json(r);
  return Response.json(r, { status: r.error === "invalid" ? 400 : 503 });
}
