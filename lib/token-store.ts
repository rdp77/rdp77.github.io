import { sampleKv } from "@/lib/memory-kv";

// Tiny Upstash Redis REST client (Vercel KV / Upstash both speak it), no dependency.
// Silent no-op when unset: local dev and tests fall back to the env token.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const auth = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const on = Boolean(url && auth);
/** False without KV settings, where kv() throws in production. */
export const kvOn = on;

async function call(path: string, init: RequestInit = {}): Promise<string | null> {
  if (!on) return null;
  try {
    const r = await fetch(`${url}/${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${auth}`, ...init.headers },
      cache: "no-store",
      signal: AbortSignal.timeout(3000),
    });
    if (!r.ok) return null;
    return ((await r.json())?.result ?? null) as string | null;
  } catch {
    return null;
  }
}

// Any Redis command as a JSON array body: values with "/", "?" or "%" survive intact.
// Unlike call(), throws when KV is off or failing, so callers can tell "down" from "empty".
let local: ReturnType<typeof sampleKv> | null = null;
export async function kv(...args: (string | number)[]): Promise<unknown> {
  if (!on) {
    // `next dev` without KV: in-memory sample data, reset on server restart. Never in production.
    if (process.env.NODE_ENV !== "development") throw new Error("KV not configured");
    local ??= sampleKv();
    return local.kv(...args);
  }
  const r = await fetch(`${url}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${auth}` },
    body: JSON.stringify(args.map(String)),
    cache: "no-store",
    signal: AbortSignal.timeout(3000),
  });
  const j = (await r.json().catch(() => null)) as { result?: unknown; error?: string } | null;
  if (!r.ok || !j || j.error) throw new Error(`KV ${args[0]} failed: ${j?.error ?? r.status}`);
  return j.result ?? null;
}

// Shared fixed-window counter (rate limiting across instances); null when KV is off or down.
export async function bump(key: string, ttl: number): Promise<number | null> {
  const k = encodeURIComponent(key);
  const n = Number(await call(`incr/${k}`));
  // NX on every hit: a lost first EXPIRE heals on the next one instead of locking the key forever.
  if (n > 0) await call(`expire/${k}/${ttl}/NX`);
  return n > 0 ? n : null;
}

export const tokens = {
  get: (key: string) => call(`get/${encodeURIComponent(key)}`),
  // ttl in seconds; omit for "keep forever" (refresh tokens).
  set: (key: string, value: string, ttl?: number) =>
    call(`set/${encodeURIComponent(key)}${ttl ? `?EX=${ttl}` : ""}`, {
      method: "POST",
      body: value,
    }),
};
