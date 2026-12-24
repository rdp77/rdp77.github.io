import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const report = vi.hoisted(() => vi.fn());
const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("@/lib/report", () => ({ reportError: report }));

import { buildUsage, getAiUsage, type Profile } from "@/lib/data/ai-usage";

const now = new Date("2026-12-24T18:00:00Z"); // 01:00 WIB on 25 Dec
const day = (date: string, tokens: number, cost: number, apps: Record<string, number> = {}) => ({
  date,
  totals: { tokens, cost },
  clients: Object.entries(apps).map(([client, n]) => ({
    client,
    tokens: { input: n - 1, output: 1 },
  })),
});
const profile = (over: Partial<Profile> = {}): Profile => ({
  updatedAt: "2026-12-24T15:00:00.000Z",
  contributions: [day("2026-12-20", 100, 2)],
  modelUsage: [{ model: "claude-x", tokens: 100, cost: 2 }],
  ...over,
});
const shown = (p: Profile) =>
  buildUsage(p, now)
    .weeks.flat()
    .filter((d) => d.tokenLevel >= 0);

beforeEach(() => {
  report.mockReset();
  cacheLife.mockReset();
});
afterEach(() => vi.unstubAllGlobals());

describe("buildUsage", () => {
  it("merges gateway prefixes, date suffixes and dots into one model", () => {
    const modelUsage = [
      { model: "claude-x-4.5", tokens: 10, cost: 1 },
      { model: "cc/claude-x-4-5-20251001", tokens: 5, cost: 0 },
    ];
    const { groups } = buildUsage(profile({ modelUsage }), now);
    expect(groups).toEqual([
      {
        name: "Anthropic",
        tokens: 15,
        cost: 1,
        models: [{ name: "claude-x-4-5", tokens: 15, cost: 1 }],
      },
    ]);
  });

  it("puts private aliases in rest without their names", () => {
    const modelUsage = [
      { model: "claude-x", tokens: 10, cost: 1 },
      { model: "hermes", tokens: 500, cost: 0 },
      { model: "front-end", tokens: 5, cost: 0 },
    ];
    const u = buildUsage(profile({ modelUsage }), now);
    expect(u.rest).toEqual({ name: "other", tokens: 505, cost: null });
    expect(JSON.stringify(u)).not.toMatch(/hermes|front-end/);
  });

  it("keeps five models, and groups plus rest add up to the total", () => {
    const modelUsage = Array.from({ length: 12 }, (_, i) => ({
      model: `${i % 2 ? "claude" : "gemini"}-m${i}`,
      tokens: 1200 - i * 100,
      cost: i === 11 ? 0 : 1,
    }));
    const u = buildUsage(profile({ modelUsage }), now);
    expect(u.groups.flatMap((g) => g.models)).toHaveLength(5);
    expect(u.rest).toEqual({ name: "other", tokens: 2800, cost: 6 });
    expect(u.groups.reduce((n, g) => n + g.tokens, 2800)).toBe(u.tokens);
    expect([u.tokens, u.cost]).toEqual([7800, 11]);
    expect(u.groups[0].name).toBe("Google");
  });

  it("shows no cost, rather than zero, for a model without a price", () => {
    const u = buildUsage(
      profile({ modelUsage: [{ model: "mimo-free", tokens: 5, cost: 0 }] }),
      now,
    );
    expect(u.groups[0].cost).toBeNull();
    expect(u.rest).toBeNull();
  });

  it("skips models without any tokens", () => {
    const modelUsage = [
      { model: "claude-x", tokens: 5, cost: 1 },
      { model: "gemini-x", tokens: 0, cost: 0 },
    ];
    expect(buildUsage(profile({ modelUsage }), now).groups).toHaveLength(1);
  });

  it("ends the grid on today in WIB and fills missing days with zero", () => {
    const days = shown(profile());
    expect(days.at(-1)?.date).toBe("2026-12-25");
    expect(days.slice(-5).every((d) => d.tokens === 0 && d.tokenLevel === 0)).toBe(true);
    expect(days.at(-6)).toMatchObject({ date: "2026-12-20", tokens: 100, cost: 2 });
    const { weeks, since } = buildUsage(profile(), now);
    expect(since).toBe("2026-12-20");
    expect(weeks).toHaveLength(53);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(new Date(weeks[0][0].date).getUTCDay()).toBe(0);
  });

  it("spreads levels by quartile, separately for tokens and cost", () => {
    const contributions = [
      day("2026-12-20", 1, 1000),
      day("2026-12-21", 10, 100),
      day("2026-12-22", 100, 10),
      day("2026-12-23", 1000, 1),
    ];
    const last = shown(profile({ contributions })).slice(-6, -2);
    expect(last.map((d) => d.tokenLevel)).toEqual([1, 2, 3, 4]);
    expect(last.map((d) => d.costLevel)).toEqual([4, 3, 2, 1]);
  });

  it("finds active days, the longest streak and the busiest day, in any order", () => {
    const contributions = [
      day("2026-12-03", 5, 0),
      day("2026-11-30", 10, 0),
      day("2026-12-01", 70, 0),
      day("2026-12-02", 0, 0),
      day("2026-12-04", 20, 0),
      day("2026-12-05", 30, 0),
    ];
    const u = buildUsage(profile({ contributions }), now);
    expect(u.activeDays).toBe(5);
    expect(u.longestStreak).toBe(3);
    expect(u.busiest).toEqual({ date: "2026-12-01", tokens: 70 });
  });

  it("shares tokens by app, with unlisted apps last and unnamed", () => {
    const contributions = [
      day("2026-12-01", 50, 0, { codex: 10, hermes: 40 }),
      day("2026-12-02", 50, 0, { claude: 45, codex: 5 }),
    ];
    const u = buildUsage(profile({ contributions }), now);
    expect(u.apps).toEqual([
      { name: "Claude Code", percent: 45 },
      { name: "Codex", percent: 15 },
      { name: "other", percent: 40 },
    ]);
    expect(JSON.stringify(u)).not.toContain("hermes");
  });

  it("has no app shares when the profile does not list apps", () => {
    const contributions = [{ date: "2026-12-01", totals: { tokens: 5, cost: 0 } }];
    expect(buildUsage(profile({ contributions }), now).apps).toEqual([]);
  });
});

describe("getAiUsage", () => {
  const stub = (res: () => Response) =>
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => res()),
    );

  it("reads the public Tokscale profile", async () => {
    stub(() => Response.json(profile()));
    expect(await getAiUsage()).toMatchObject({ sample: false, data: { tokens: 100, cost: 2 } });
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe("https://tokscale.ai/api/users/rdp77");
    expect(report).not.toHaveBeenCalled();
  });

  it.each([
    ["an outage", () => new Response("down", { status: 503 })],
    ["another format", () => Response.json({ user: {} })],
    ["an empty profile", () => Response.json(profile({ contributions: [], modelUsage: [] }))],
  ])("shows the sample briefly and reports %s", async (_, res) => {
    stub(res);
    const r = await getAiUsage();
    expect(r.sample).toBe(true);
    expect(r.data.tokens).toBeGreaterThan(0);
    expect(report).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenLastCalledWith("minutes");
  });
});
