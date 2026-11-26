// Token rotation against the KV store (lib/token-store.ts over Upstash REST).
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
vi.mock("@/lib/report", () => ({ reportError: vi.fn() }));

// Minimal in-memory Upstash REST stand-in: `/get/<key>`, `/set/<key>?EX=<ttl>`.
function kvFetch(store: Record<string, string>) {
  return async (url: string, init: RequestInit = {}) => {
    const u = new URL(url);
    const key = decodeURIComponent(u.pathname.replace(/^\/(get|set)\//, ""));
    if (u.pathname.startsWith("/get/")) {
      return Response.json({ result: store[key] ?? null });
    }
    store[key] = String(init.body);
    return Response.json({ result: "OK" });
  };
}

describe("rotating tokens", () => {
  let store: Record<string, string>;

  beforeEach(() => {
    vi.resetModules();
    store = {};
    process.env.KV_REST_API_URL = "https://kv.test";
    process.env.KV_REST_API_TOKEN = "t";
  });

  afterEach(() => {
    delete process.env.KV_REST_API_URL;
    delete process.env.KV_REST_API_TOKEN;
    delete process.env.TIKTOK_REFRESH_TOKEN;
    delete process.env.INSTAGRAM_ACCESS_TOKEN;
  });

  it("tiktok persists the rotated refresh token and reuses it next call", async () => {
    process.env.TIKTOK_REFRESH_TOKEN = "rft.seed";
    const seen: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      const u = String(url);
      if (u.includes("/oauth/token/")) {
        const sent = new URLSearchParams(String(init.body)).get("refresh_token")!;
        seen.push(sent);
        // rotate on every use, like TikTok
        return Response.json({
          access_token: `act.${seen.length}`,
          refresh_token: `rft.${seen.length}`,
        });
      }
      if (u.includes("/video/list/")) return Response.json({ data: { videos: [] } });
      if (u.includes("/user/info/")) return Response.json({ data: { user: {} } });
      return kvFetch(store)(u, init);
    });

    const { getTiktok } = await import("@/lib/data/tiktok");
    await getTiktok();
    vi.resetModules();
    const again = await import("@/lib/data/tiktok");
    await again.getTiktok();

    expect(seen).toEqual(["rft.seed", "rft.1"]);
    expect(store["tiktok:refresh"]).toBe("rft.2");
  });

  it("instagram refreshes into KV and uses the refreshed token", async () => {
    process.env.INSTAGRAM_ACCESS_TOKEN = "ig.seed";
    const used: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      const u = new URL(String(url));
      if (u.pathname === "/refresh_access_token") {
        return Response.json({ access_token: "ig.refreshed", expires_in: 5184000 });
      }
      if (u.pathname === "/me" || u.pathname === "/me/media") {
        used.push(u.searchParams.get("access_token")!);
        return Response.json(u.pathname === "/me" ? { media_count: 0 } : { data: [] });
      }
      return kvFetch(store)(String(url), init);
    });

    const { getInstagram } = await import("@/lib/data/instagram");
    await getInstagram();

    expect(store["instagram:token"]).toBe("ig.refreshed");
    expect(used).toEqual(["ig.refreshed", "ig.refreshed"]);
  });
});
