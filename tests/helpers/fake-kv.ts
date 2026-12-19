// In-memory stand-in for the Upstash commands lib/ideas.ts uses. Each call yields a tick so
// parallel callers interleave like real network round-trips.
type Val = string | Set<string> | Map<string, string>;

export function fakeKv() {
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
