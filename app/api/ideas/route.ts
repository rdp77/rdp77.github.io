import { verifyCaptcha } from "@/lib/hcaptcha";
import { listPublic, requestHash, submit, unavailable } from "@/lib/ideas";
import { bump } from "@/lib/token-store";
import { ideaSchema } from "@/lib/validation";

const SUBMIT_MAX = 3; // per IP hash per hour

export async function GET() {
  // Only a successful read is cached; an outage must not be served as an empty board.
  const board = await listPublic().catch(() => null);
  if (!board) return unavailable();
  return Response.json(board, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" },
  });
}

export function POST(req: Request) {
  return create(req).catch(unavailable);
}

async function create(req: Request) {
  const body = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  // Honeypot: bots fill every field. Look successful, save nothing.
  if (body.website) return Response.json({ id: "ok" });
  const parsed = ideaSchema.safeParse(body);
  if (!parsed.success) return Response.json({ error: "invalid" }, { status: 400 });
  const { text, name } = parsed.data;
  if (!(await verifyCaptcha(body["h-captcha-response"], req)))
    return Response.json({ error: "captcha" }, { status: 403 });
  if (((await bump(`ideas:rl:s:${await requestHash(req)}`, 3600)) ?? 0) > SUBMIT_MAX)
    return Response.json({ error: "limit" }, { status: 429 });
  const r = await submit(text, name);
  if ("id" in r) return Response.json(r);
  return Response.json(r, { status: r.error === "invalid" ? 400 : 503 });
}
