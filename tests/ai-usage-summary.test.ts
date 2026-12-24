import { describe, expect, it } from "vitest";
import { summarize } from "../scripts/lib/ai-usage.mjs";

const cost = {
  input: 4,
  output: 20,
  cache_read: 0.2,
  cache_write: 5,
  tiers: [
    {
      input: 8,
      output: 40,
      cache_read: 0.4,
      cache_write: 10,
      tier: { type: "context", size: 100_000 },
    },
  ],
};
const prices = {
  anthropic: { models: { "claude-x": { cost }, "claude-x-4-5": { cost } } },
  openrouter: { models: { "openrouter/free": { cost: { input: 0, output: 0 } } } },
};
const now = new Date("2026-12-24T15:00:00Z");
const row = (over: Record<string, unknown> = {}) => ({
  timestamp: "2026-12-24T01:00:00.000Z",
  model: "claude-x",
  tokens_input: 1_000,
  tokens_output: 0,
  tokens_cache_read: 0,
  tokens_cache_creation: 0,
  ...over,
});
const one = (over: Record<string, unknown>) => summarize([row(over)], prices, now).models[0];

describe("summarize", () => {
  it("does not count cache twice", () => {
    const m = one({
      tokens_input: 50_000,
      tokens_output: 1_000,
      tokens_cache_read: 40_000,
      tokens_cache_creation: 5_000,
    });
    expect(m.tokens).toBe(51_000);
    expect(m.cost).toBeCloseTo(0.073, 8);
  });

  it("uses the tier price above its context size", () => {
    expect(one({ tokens_input: 200_000 }).cost).toBeCloseTo(1.6, 8);
  });

  it("adds cache reads that were recorded outside input", () => {
    const m = one({ tokens_cache_read: 9_000 });
    expect(m.tokens).toBe(10_000);
    expect(m.cost).toBeCloseTo(0.0058, 8);
  });

  it("adds cache writes that were recorded outside input, without charging reads twice", () => {
    // 1_000 input = 100 fresh + 900 read; the 500 written tokens are on top.
    const m = one({ tokens_cache_read: 900, tokens_cache_creation: 500 });
    expect(m.tokens).toBe(1_500);
    expect(m.cost).toBeCloseTo((100 * 4 + 900 * 0.2 + 500 * 5) / 1e6, 8);
  });

  it("puts 17:00Z on the next WIB day", () => {
    const p = summarize(
      [
        row({ timestamp: "2026-12-23T17:00:00.000Z" }),
        row({ timestamp: "2026-12-23T16:59:59.000Z" }),
      ],
      prices,
      now,
    );
    expect(p.days.map((d) => d[0])).toEqual(["2026-12-23", "2026-12-24"]);
    expect(p.since).toBe("2026-12-23");
    expect(p.updatedAt).toBe("2026-12-24T15:00:00.000Z");
  });

  it("merges gateway prefixes, date suffixes and dots", () => {
    const { models } = summarize(
      [row({ model: "a/claude-x-4.5" }), row({ model: "claude-x-4-5-20251001" })],
      prices,
      now,
    );
    expect(models).toHaveLength(1);
    expect(models[0]).toMatchObject({ maker: "Anthropic", model: "claude-x-4-5", calls: 2 });
  });

  it("keeps tokens but no cost for a known maker without a price", () => {
    const p = summarize([row({ model: "gemma4:31b" })], prices, now);
    expect(p.models[0]).toEqual({
      maker: "Google",
      model: "gemma4:31b",
      tokens: 1_000,
      cost: null,
      calls: 1,
    });
    expect(p.days).toEqual([["2026-12-24", 1_000, 0]]);
  });

  it("hides private aliases", () => {
    const { models } = summarize(
      ["hermes", "daily", "openrouter/free"].map((model) => row({ model })),
      prices,
      now,
    );
    expect(models).toEqual([
      { maker: "other", model: "other", tokens: 3_000, cost: null, calls: 3 },
    ]);
  });

  it("sends only the allowed fields", () => {
    const p = summarize(
      [row({ api_key_name: "SECRET", account_label: "SECRET", provider: "SECRET" })],
      prices,
      now,
    );
    expect(JSON.stringify(p)).not.toContain("SECRET");
    expect(Object.keys(p).sort()).toEqual(["days", "models", "since", "updatedAt", "v"]);
  });

  it("treats null token columns as zero", () => {
    const m = one({ tokens_output: null, tokens_cache_read: null, tokens_cache_creation: null });
    expect(m.tokens).toBe(1_000);
    expect(m.cost).toBeCloseTo(0.004, 8);
  });
});
