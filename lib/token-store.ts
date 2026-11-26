// Tiny Upstash Redis REST client (Vercel KV / Upstash both speak it), no dependency.
// Silent no-op when unset: local dev and tests fall back to the env token.
const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const auth = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const on = Boolean(url && auth);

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

export const tokens = {
  get: (key: string) => call(`get/${encodeURIComponent(key)}`),
  // ttl in seconds; omit for "keep forever" (refresh tokens).
  set: (key: string, value: string, ttl?: number) =>
    call(`set/${encodeURIComponent(key)}${ttl ? `?EX=${ttl}` : ""}`, {
      method: "POST",
      body: value,
    }),
};
