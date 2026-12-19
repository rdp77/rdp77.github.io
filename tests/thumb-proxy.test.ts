// TikTok/Instagram cover URLs are signed and expire, but /api/tiktok and /api/instagram are
// cached for up to ~a day, so tiles went blank. The feed now points at /api/<src>/thumb/<id>,
// which looks up a fresh URL per id and streams the image under a long CDN cache.
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const reportError = vi.fn();
vi.mock("@/lib/report", () => ({ reportError }));

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = new Request("https://x.test");
const png = () =>
  new Response(new Uint8Array([1, 2, 3]), { headers: { "content-type": "image/png" } });

beforeEach(() => {
  vi.resetModules();
  reportError.mockClear();
});
afterEach(() => {
  delete process.env.TIKTOK_REFRESH_TOKEN;
  delete process.env.INSTAGRAM_ACCESS_TOKEN;
  vi.unstubAllGlobals();
});

describe("tiktok", () => {
  beforeEach(() => {
    process.env.TIKTOK_REFRESH_TOKEN = "rft";
  });

  it("feed points thumbs at the proxy", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      if (url.includes("/oauth/token/")) return Response.json({ access_token: "act" });
      if (url.includes("/user/info/")) return Response.json({ data: { user: {} } });
      return Response.json({
        data: {
          videos: [
            {
              id: "123",
              title: "t",
              cover_image_url: "https://cdn/x",
              share_url: "s",
              view_count: 1,
            },
          ],
        },
      });
    });
    const { getTiktok } = await import("@/lib/data/tiktok");
    expect((await getTiktok()).videos[0].thumb).toBe("/api/tiktok/thumb/123");
  });

  it("streams a freshly queried cover with a long cache", async () => {
    const bodies: string[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
      if (url.includes("/oauth/token/")) return Response.json({ access_token: "act" });
      if (url.includes("/video/query/")) {
        bodies.push(String(init.body));
        return Response.json({
          data: { videos: [{ id: "123", cover_image_url: "https://cdn/fresh" }] },
        });
      }
      if (url === "https://cdn/fresh") return png();
      return new Response(null, { status: 500 });
    });
    const { GET } = await import("@/app/api/tiktok/thumb/[id]/route");
    const r = await GET(req, ctx("123"));
    expect(r.status).toBe(200);
    expect(r.headers.get("content-type")).toBe("image/png");
    expect(r.headers.get("cache-control")).toContain("s-maxage=604800");
    expect(JSON.parse(bodies[0])).toEqual({ filters: { video_ids: ["123"] } });
  });

  it("rejects non-numeric ids without calling upstream", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    const { GET } = await import("@/app/api/tiktok/thumb/[id]/route");
    expect((await GET(req, ctx("../x"))).status).toBe(400);
    expect(f).not.toHaveBeenCalled();
  });

  it("does not cache an upstream failure", async () => {
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("/oauth/token/")
        ? Response.json({ access_token: "act" })
        : url.includes("/video/query/")
          ? Response.json({
              data: { videos: [{ id: "123", cover_image_url: "https://cdn/gone" }] },
            })
          : new Response(null, { status: 403 }),
    );
    const { GET } = await import("@/app/api/tiktok/thumb/[id]/route");
    const r = await GET(req, ctx("123"));
    expect(r.status).toBe(502);
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(reportError).toHaveBeenCalledTimes(1);
  });
});

describe("instagram", () => {
  beforeEach(() => {
    process.env.INSTAGRAM_ACCESS_TOKEN = "ig";
  });

  it("feed points thumbs at the proxy", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      const u = new URL(url);
      if (u.pathname === "/me") return Response.json({ media_count: 1 });
      if (u.pathname === "/me/media")
        return Response.json({
          data: [{ id: "9", media_type: "IMAGE", media_url: "https://cdn/x", permalink: "p" }],
        });
      return Response.json({});
    });
    const { getInstagram } = await import("@/lib/data/instagram");
    expect((await getInstagram()).posts[0].thumb).toBe("/api/instagram/thumb/9");
  });

  it("prefers thumbnail_url (reels) over media_url (the mp4)", async () => {
    const seen: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const u = new URL(url);
      if (u.pathname === "/9")
        return Response.json({ media_url: "https://cdn/v.mp4", thumbnail_url: "https://cdn/t" });
      seen.push(url);
      if (url === "https://cdn/t") return png();
      return Response.json({});
    });
    const { GET } = await import("@/app/api/instagram/thumb/[id]/route");
    const r = await GET(req, ctx("9"));
    expect(r.status).toBe(200);
    expect(seen).toContain("https://cdn/t");
  });
});
