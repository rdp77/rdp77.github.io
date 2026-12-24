import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Payload } from "@/scripts/lib/ai-usage.mjs";

const kv = vi.hoisted(() => vi.fn<(...args: string[]) => Promise<unknown>>());
const store = vi.hoisted(() => ({ on: true }));
const report = vi.hoisted(() => vi.fn());
const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("@/lib/token-store", () => ({
  kv,
  get kvOn() {
    return store.on;
  },
}));
vi.mock("@/lib/report", () => ({ reportError: report }));

import { buildUsage, getAiUsage } from "@/lib/data/ai-usage";

const now = new Date("2026-12-24T18:00:00Z"); // 01:00 WIB on 25 Dec
const payload = (over: Partial<Payload> = {}): Payload => ({
  v: 1,
  updatedAt: "2026-12-24T15:00:00.000Z",
  since: "2026-12-20",
  days: [["2026-12-20", 100, 2]],
  models: [{ maker: "Anthropic", model: "claude-x", tokens: 100, cost: 2, calls: 3 }],
  ...over,
});
const shown = (p: Payload) =>
  buildUsage(p, now)
    .weeks.flat()
    .filter((d) => d.tokenLevel >= 0);

beforeEach(() => {
  kv.mockReset();
  report.mockReset();
  cacheLife.mockReset();
  store.on = true;
});

describe("buildUsage", () => {
  it("keeps ten models and puts everything else in rest", () => {
    const named = Array.from({ length: 12 }, (_, i) => ({
      maker: i % 2 ? "Anthropic" : "Google",
      model: `m${i}`,
      tokens: 1200 - i * 100,
      cost: i === 11 ? null : 1,
      calls: 1,
    }));
    const models = [
      { maker: "other", model: "other", tokens: 5000, cost: null, calls: 7 },
      ...named,
    ];
    const u = buildUsage(payload({ models }), now);
    expect(u.groups.flatMap((g) => g.models)).toHaveLength(10);
    expect(u.rest).toEqual({ name: "other", tokens: 5000 + 200 + 100, cost: 1, calls: 9 });
    const parts = [...u.groups, ...(u.rest ? [u.rest] : [])];
    const sum = (k: "tokens" | "cost" | "calls") => parts.reduce((n, p) => n + (p[k] ?? 0), 0);
    expect([sum("tokens"), sum("cost"), sum("calls")]).toEqual([u.tokens, u.cost, u.calls]);
    expect([u.tokens, u.cost, u.calls]).toEqual([12_800, 11, 19]);
    expect(u.groups[0].name).toBe("Google");
  });

  it("has no cost for a group whose models all lack one", () => {
    const models = [{ maker: "Google", model: "gemma4", tokens: 5, cost: null, calls: 1 }];
    const u = buildUsage(payload({ models }), now);
    expect(u.groups[0].cost).toBeNull();
    expect(u.rest).toBeNull();
  });

  it("ends the grid on today in WIB and fills missing days with zero", () => {
    const days = shown(payload());
    expect(days.at(-1)?.date).toBe("2026-12-25");
    expect(days.slice(-5).every((d) => d.tokens === 0 && d.tokenLevel === 0)).toBe(true);
    expect(days.at(-6)).toMatchObject({ date: "2026-12-20", tokens: 100, cost: 2 });
    const { weeks } = buildUsage(payload(), now);
    expect(weeks).toHaveLength(53);
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(new Date(weeks[0][0].date).getUTCDay()).toBe(0);
  });

  it("spreads levels by quartile, separately for tokens and cost", () => {
    const days: Payload["days"] = [
      ["2026-12-20", 1, 1000],
      ["2026-12-21", 10, 100],
      ["2026-12-22", 100, 10],
      ["2026-12-23", 1000, 1],
    ];
    const last = shown(payload({ days })).slice(-6, -2);
    expect(last.map((d) => d.tokenLevel)).toEqual([1, 2, 3, 4]);
    expect(last.map((d) => d.costLevel)).toEqual([4, 3, 2, 1]);
  });
});

describe("getAiUsage", () => {
  it("falls back to the sample without a report when KV is empty", async () => {
    kv.mockResolvedValue(null);
    const r = await getAiUsage();
    expect(r.sample).toBe(true);
    expect(r.data.tokens).toBeGreaterThan(0);
    expect(report).not.toHaveBeenCalled();
  });

  it.each(["{", '{"v":2}', '{"v":1}', "null"])("falls back and reports on %s", async (stored) => {
    kv.mockResolvedValue(stored);
    expect((await getAiUsage()).sample).toBe(true);
    expect(report).toHaveBeenCalledOnce();
  });

  it("reports a KV outage and retries soon instead of keeping the sample for hours", async () => {
    kv.mockRejectedValue(new Error("timeout"));
    expect((await getAiUsage()).sample).toBe(true);
    expect(report).toHaveBeenCalledOnce();
    expect(cacheLife).toHaveBeenLastCalledWith("minutes");
  });

  it("uses the sample without a report when KV is not configured", async () => {
    store.on = false;
    expect((await getAiUsage()).sample).toBe(true);
    expect(kv).not.toHaveBeenCalled();
    expect(report).not.toHaveBeenCalled();
  });

  it("reads the stored payload", async () => {
    kv.mockResolvedValue(JSON.stringify(payload()));
    const r = await getAiUsage();
    expect(kv).toHaveBeenCalledWith("GET", "usage:ai");
    expect(cacheLife).toHaveBeenLastCalledWith("hours");
    expect(r).toMatchObject({ sample: false, data: { tokens: 100, cost: 2, calls: 3 } });
  });
});
