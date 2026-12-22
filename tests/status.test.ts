import { describe, it, expect, vi } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));

const PRIMARY = "ai.wreative.id";
const FALLBACK = "api.groq.com";
// Hosts in `down` refuse the connection; hosts in `broken` answer 502; the rest answer 401.
const aiModel = async ({ down = [], broken = [] }: { down?: string[]; broken?: string[] }) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const { host } = new URL(url);
      if (down.includes(host)) throw new TypeError("fetch failed");
      return new Response("{}", { status: broken.includes(host) ? 502 : 401 });
    }),
  );
  const { getStatus } = await import("@/lib/data/status");
  return (await getStatus()).find((s) => s.name === "AI Model")!;
};

describe("AI Model status", () => {
  it("lists the primary before the fallback and is healthy when both answer", async () => {
    const ai = await aiModel({});
    expect(ai.health).toBe("healthy");
    expect(ai.providers?.map((p) => [p.name, p.role, p.health])).toEqual([
      ["Provider 1", "Primary", "healthy"],
      ["Provider 2", "Fallback", "healthy"],
    ]);
    expect(JSON.stringify(ai)).not.toMatch(/wreative|groq/i);
  });

  it.each([{ down: [PRIMARY] }, { broken: [PRIMARY] }])(
    "is degraded, not offline, when only the primary fails: %o",
    async (failure) => {
      const ai = await aiModel(failure);
      expect(ai.health).toBe("degraded");
      expect(ai.providers?.map((p) => p.health)).toEqual(["offline", "healthy"]);
    },
  );

  it("stays healthy when only the fallback is down", async () => {
    expect((await aiModel({ down: [FALLBACK] })).health).toBe("healthy");
  });

  it("is offline when both are down", async () => {
    expect((await aiModel({ down: [PRIMARY, FALLBACK] })).health).toBe("offline");
  });
});
