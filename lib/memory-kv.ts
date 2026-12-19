// In-memory stand-in for the Upstash commands lib/ideas.ts uses. Backs tests and local dev
// without KV. Each call yields a tick so parallel callers interleave like real round-trips.
type Val = string | Set<string> | Map<string, string>;

export function memoryKv() {
  const db = new Map<string, Val>();
  const counters = new Map<string, number>();
  const hash = (k: string) => {
    const h = db.get(k);
    if (h instanceof Map) return h;
    const fresh = new Map<string, string>();
    db.set(k, fresh);
    return fresh;
  };
  const set = (k: string) => {
    const s = db.get(k);
    if (s instanceof Set) return s;
    const fresh = new Set<string>();
    db.set(k, fresh);
    return fresh;
  };
  // Sorted sets kept as Map member -> score string, under a "z:" prefix so types never collide.
  const zset = (k: string) => hash(`z:${k}`);
  const zsorted = (k: string) =>
    [...zset(k).entries()].sort((a, b) => Number(b[1]) - Number(a[1])).map(([m]) => m);

  // Set to simulate an Upstash outage: every command throws, like the real kv().
  const state = { fail: false };
  async function kv(...raw: (string | number)[]): Promise<unknown> {
    await new Promise((r) => setTimeout(r, 0));
    if (state.fail || !api.kvOn) throw new Error("kv unavailable");
    const [cmd, ...a] = raw.map(String);
    switch (cmd.toUpperCase()) {
      case "SET": {
        const nx = a.includes("NX");
        if (nx && db.has(a[0])) return null;
        db.set(a[0], a[1]);
        return "OK";
      }
      case "DEL":
        return a.reduce((n, k) => n + (db.delete(k) ? 1 : 0) + (db.delete(`z:${k}`) ? 1 : 0), 0);
      case "EXISTS":
        return db.has(a[0]) ? 1 : 0;
      case "HSET": {
        const h = hash(a[0]);
        for (let i = 1; i < a.length; i += 2) h.set(a[i], a[i + 1]);
        return 1;
      }
      case "HGET":
        return (db.get(a[0]) as Map<string, string> | undefined)?.get(a[1]) ?? null;
      case "HGETALL": {
        const h = db.get(a[0]);
        return h instanceof Map ? [...h.entries()].flat() : [];
      }
      case "HDEL":
        return (db.get(a[0]) as Map<string, string> | undefined)?.delete(a[1]) ? 1 : 0;
      case "HINCRBY": {
        const h = hash(a[0]);
        const n = Number(h.get(a[1]) ?? 0) + Number(a[2]);
        h.set(a[1], String(n));
        return n;
      }
      case "SADD":
        return a.slice(1).filter((m) => !set(a[0]).has(m) && set(a[0]).add(m)).length;
      case "SREM":
        return (db.get(a[0]) as Set<string> | undefined)?.delete(a[1]) ? 1 : 0;
      case "SCARD":
        return (db.get(a[0]) as Set<string> | undefined)?.size ?? 0;
      case "SMEMBERS":
        return [...((db.get(a[0]) as Set<string> | undefined) ?? [])];
      case "SISMEMBER":
        return (db.get(a[0]) as Set<string> | undefined)?.has(a[1]) ? 1 : 0;
      case "ZADD":
        zset(a[0]).set(a[2], a[1]);
        return 1;
      case "ZINCRBY": {
        const z = zset(a[0]);
        const n = Number(z.get(a[2]) ?? 0) + Number(a[1]);
        z.set(a[2], String(n));
        return String(n);
      }
      case "ZREM":
        return zset(a[0]).delete(a[1]) ? 1 : 0;
      case "ZSCORE":
        return zset(a[0]).get(a[1]) ?? null;
      case "ZREVRANGE":
        return zsorted(a[0]).slice(Number(a[1]), a[2] === "-1" ? undefined : Number(a[2]) + 1);
      default:
        throw new Error(`fake kv: unsupported ${cmd}`);
    }
  }

  const api = {
    hash,
    set,
    kvOn: true,
    kv,
    bump: async (key: string) => {
      const n = (counters.get(key) ?? 0) + 1;
      counters.set(key, n);
      return n;
    },
    tokens: { get: async () => null, set: async () => null },
    state,
    reset: () => {
      state.fail = false;
      db.clear();
      counters.clear();
    },
    db,
  };
  return api;
}

// Sample board for `next dev` without KV env, so the ideas UI has something to show.
const SAMPLE: [string, string, string, number, number, string?][] = [
  ["How I structure a Next.js portfolio with live data from six APIs", "Ana", "approved", 12, 1],
  ["Biome vs ESLint + Prettier after a month of real use", "", "approved", 7, 0],
  ["A day in my life as a developer and content creator", "Budi", "approved", 4, 2],
  ["Self-hosting vs Vercel for side projects", "", "approved", 1, 3],
  ["Building an AI chat on a free Groq tier", "", "covered", 9, 0, "https://youtube.com"],
  ["What do you use for screen recording?", "Citra", "pending", 0, 0],
];

export function sampleKv() {
  const store = memoryKv();
  SAMPLE.forEach(([text, name, status, up, down, url], i) => {
    const id = `sample${i}`;
    const h = store.hash(`ideas:${id}`);
    for (const [k, v] of Object.entries({ text, name, status, up, down, at: i, url: url ?? "" }))
      if (v !== "") h.set(k, String(v));
    if (status === "pending") store.set("ideas:pending").add(id);
    else if (status === "covered") store.hash("z:ideas:covered").set(id, String(i));
    else store.hash("z:ideas:votes").set(id, String(up - down));
  });
  return store;
}
