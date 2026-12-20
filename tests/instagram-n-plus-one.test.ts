// Repro for Sentry PERSONAL-WEB-W (N+1 API Call, GET /api/instagram): one
// /{id}/insights request per reel. Views must come from the me/media call itself
// via field expansion (insights.metric(views)), with a plain fallback if Graph rejects it.
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

const reel = (id: string, value: number) => ({
  id,
  media_product_type: "REELS",
  permalink: `p${id}`,
  insights: { data: [{ name: "views", values: [{ value }] }] },
});

describe("getInstagram", () => {
  beforeEach(() => {
    vi.resetModules();
    process.env.INSTAGRAM_ACCESS_TOKEN = "ig";
  });

  it("reads reel views from me/media, no per-post insights calls", async () => {
    const paths: string[] = [];
    vi.stubGlobal("fetch", async (url: string) => {
      const u = new URL(url);
      paths.push(u.pathname);
      if (u.pathname === "/me") return Response.json({ media_count: 3 });
      if (u.pathname === "/me/media")
        return Response.json({
          data: [
            reel("1", 10),
            reel("2", 20),
            { id: "3", media_product_type: "FEED", permalink: "p3" },
          ],
        });
      return Response.json({});
    });
    const { getInstagram } = await import("@/lib/data/instagram");
    const { posts } = await getInstagram();
    expect(posts.map((p) => p.views)).toEqual([10, 20, undefined]);
    expect(paths.filter((p) => p.endsWith("/insights"))).toEqual([]);
  });

  it("falls back to the feed without views when Graph rejects the expansion", async () => {
    vi.stubGlobal("fetch", async (url: string) => {
      const u = new URL(url);
      if (u.pathname === "/me") return Response.json({ media_count: 1 });
      if (u.pathname === "/me/media")
        return u.searchParams.get("fields")?.includes("insights")
          ? Response.json({ error: { message: "bad metric" } }, { status: 400 })
          : Response.json({ data: [{ id: "1", media_product_type: "REELS", permalink: "p1" }] });
      return Response.json({});
    });
    const { getInstagram } = await import("@/lib/data/instagram");
    const { posts } = await getInstagram();
    expect(posts).toHaveLength(1);
    expect(posts[0].views).toBeUndefined();
  });
});
