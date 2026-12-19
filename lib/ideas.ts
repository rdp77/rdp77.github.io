// Content ideas board: viewers submit, Ravi approves, everyone votes. All state lives in KV.
// Every function here throws when KV is down; routes turn that into a 503 (see unavailable()).
import { createHmac } from "node:crypto";
import { kv } from "@/lib/token-store";

export type Status = "pending" | "approved" | "covered";
export type Idea = {
  id: string;
  text: string;
  name: string;
  up: number;
  down: number;
  url?: string;
  status: Status;
};
type Dir = 1 | -1 | 0;

const PENDING = "ideas:pending";
const VOTES = "ideas:votes";
const COVERED = "ideas:covered";
const MAX_PENDING = 100;
const key = (id: string) => `ideas:${id}`;
const voters = (id: string) => `ideas:v:${id}`;
// Per idea: IP hash -> how many distinct voters from that IP currently hold a vote.
const perIp = (id: string) => `ideas:vi:${id}`;
const MAX_VOTERS_PER_IP = 5; // households / mobile CGNAT share an IP; deleting cookies tops out here

// biome-ignore lint/suspicious/noControlCharactersInRegex: stripping control chars is the point
const CTRL = /[\u0000-\u001f\u007f]/g;
export const clean = (s: string, max: number) =>
  s.replace(CTRL, "").replace(/\s+/g, " ").trim().slice(0, max);

// Keyed with the server-only KV token: voter hashes are kept for good, and a plain SHA-256 of
// an IPv4 address can be reversed by trying all 2^32 of them.
export async function ipHash(ip: string): Promise<string> {
  const secret = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
  return createHmac("sha256", `ideas:${secret}`).update(ip).digest("base64url").slice(0, 22);
}

export const unavailable = () =>
  Response.json(
    { error: "unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );

const newId = () =>
  Buffer.from(crypto.getRandomValues(new Uint8Array(8)))
    .toString("base64url")
    .slice(0, 10);

async function get(id: string): Promise<Idea | null> {
  const flat = (await kv("HGETALL", key(id))) as string[] | null;
  if (!flat?.length) return null;
  const o: Record<string, string> = {};
  for (let i = 0; i < flat.length; i += 2) o[flat[i]] = flat[i + 1];
  if (!o.status) return null;
  return {
    id,
    text: o.text ?? "",
    name: o.name ?? "",
    up: Number(o.up ?? 0),
    down: Number(o.down ?? 0),
    status: o.status as Status,
    ...(o.url ? { url: o.url } : {}),
  };
}

const many = async (ids: unknown) =>
  (await Promise.all(((ids as string[] | null) ?? []).map(get))).filter((i): i is Idea => !!i);

export async function submit(
  text: string,
  name: string,
): Promise<{ id: string } | { error: "invalid" | "full" }> {
  const t = clean(text, 281);
  const n = clean(name, 41);
  if (t.length < 10 || t.length > 280 || n.length > 40) return { error: "invalid" };
  if (Number(await kv("SCARD", PENDING)) >= MAX_PENDING) return { error: "full" };
  const id = newId();
  await kv(
    "HSET",
    key(id),
    "text",
    t,
    "name",
    n,
    "status",
    "pending",
    "at",
    Date.now(),
    "up",
    0,
    "down",
    0,
  );
  await kv("SADD", PENDING, id);
  return { id };
}

export async function listPublic(): Promise<{ open: Idea[]; covered: Idea[] }> {
  const [open, covered] = await Promise.all([
    many(await kv("ZREVRANGE", VOTES, 0, 49)),
    many(await kv("ZREVRANGE", COVERED, 0, 19)),
  ]);
  return { open, covered };
}

export async function listAdmin(): Promise<{ pending: Idea[]; approved: Idea[]; covered: Idea[] }> {
  const [pending, approved, covered] = await Promise.all([
    many(await kv("SMEMBERS", PENDING)),
    many(await kv("ZREVRANGE", VOTES, 0, -1)),
    many(await kv("ZREVRANGE", COVERED, 0, -1)),
  ]);
  return { pending, approved, covered };
}

async function counts(id: string, voter: string) {
  const i = await get(id);
  const mine = Number((await kv("HGET", voters(id), voter)) ?? 0) as Dir;
  return { up: i?.up ?? 0, down: i?.down ?? 0, mine };
}

// `voter` is one browser (hashed cookie id); `ip` caps how many voters one network can add.
export async function vote(
  id: string,
  voter: string,
  dir: Dir,
  ip: string = voter,
): Promise<{ up: number; down: number; mine: Dir } | { error: "notfound" | "closed" | "iplimit" }> {
  const status = await kv("HGET", key(id), "status");
  if (status === "covered") return { error: "closed" };
  if (status !== "approved") return { error: "notfound" };
  // Per-voter lock: a double click (or parallel requests) can't apply the same delta twice.
  const lock = `ideas:lock:${id}:${voter}`;
  if ((await kv("SET", lock, "1", "NX", "EX", 5)) !== "OK") return counts(id, voter);
  try {
    const prev = Number((await kv("HGET", voters(id), voter)) ?? 0);
    if (prev === 0 && dir !== 0) {
      if (Number(await kv("HINCRBY", perIp(id), ip, 1)) > MAX_VOTERS_PER_IP) {
        await kv("HINCRBY", perIp(id), ip, -1);
        return { error: "iplimit" };
      }
    } else if (prev !== 0 && dir === 0) await kv("HINCRBY", perIp(id), ip, -1);
    if (prev !== dir) {
      await (dir === 0 ? kv("HDEL", voters(id), voter) : kv("HSET", voters(id), voter, dir));
      const du = (dir === 1 ? 1 : 0) - (prev === 1 ? 1 : 0);
      const dd = (dir === -1 ? 1 : 0) - (prev === -1 ? 1 : 0);
      if (du) await kv("HINCRBY", key(id), "up", du);
      if (dd) await kv("HINCRBY", key(id), "down", dd);
      await kv("ZINCRBY", VOTES, du - dd, id);
    }
  } finally {
    await kv("DEL", lock);
  }
  return counts(id, voter);
}

const httpsUrl = (u: string) => {
  try {
    return new URL(u).protocol === "https:";
  } catch {
    return false;
  }
};

export async function moderate(
  id: string,
  action: "approve" | "delete" | "cover" | "reopen",
  url?: string,
): Promise<{ ok: true } | { error: "notfound" | "badurl" | "badstate" }> {
  const status = (await kv("HGET", key(id), "status")) as Status | null;
  if (!status) return { error: "notfound" };
  if (action === "delete") {
    await Promise.all([
      kv("DEL", key(id), voters(id), perIp(id)),
      kv("SREM", PENDING, id),
      kv("ZREM", VOTES, id),
      kv("ZREM", COVERED, id),
    ]);
  } else if (action === "approve") {
    if (status !== "pending") return { error: "badstate" };
    await kv("HSET", key(id), "status", "approved");
    await Promise.all([kv("SREM", PENDING, id), kv("ZADD", VOTES, 0, id)]);
  } else if (action === "cover") {
    if (url && !httpsUrl(url)) return { error: "badurl" };
    if (status !== "approved") return { error: "badstate" };
    const now = Date.now();
    await kv("HSET", key(id), "status", "covered", "coveredAt", now, ...(url ? ["url", url] : []));
    await Promise.all([kv("ZREM", VOTES, id), kv("ZADD", COVERED, now, id)]);
  } else {
    if (status !== "covered") return { error: "badstate" };
    const i = await get(id);
    await kv("HSET", key(id), "status", "approved");
    await kv("HDEL", key(id), "url");
    await Promise.all([
      kv("ZREM", COVERED, id),
      kv("ZADD", VOTES, (i?.up ?? 0) - (i?.down ?? 0), id),
    ]);
  }
  return { ok: true };
}

// Hashed client IP for rate limits and vote dedupe; the raw IP never reaches KV. Vercel's own
// header first: the leftmost x-forwarded-for is whatever the client sent.
export function requestHash(req: Request) {
  const h = req.headers;
  const ip =
    h.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown";
  return ipHash(ip);
}
