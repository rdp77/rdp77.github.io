// Local dev without KV: the board runs on an in-memory store with sample ideas, so the UI can be
// seen and clicked. Production without KV must still fail loudly (503), never show fake data.
import { afterEach, describe, expect, it, vi } from "vitest";

const env = process.env as Record<string, string | undefined>;
const NODE_ENV = env.NODE_ENV;
afterEach(() => {
  env.NODE_ENV = NODE_ENV;
  vi.resetModules();
});
const fresh = async (mode: string) => {
  delete env.KV_REST_API_URL;
  delete env.KV_REST_API_TOKEN;
  env.NODE_ENV = mode;
  vi.resetModules();
  return import("@/lib/ideas");
};

describe("ideas without KV", () => {
  it("development: sample ideas, and votes and submits work", async () => {
    const { listPublic, listAdmin, submit, vote } = await fresh("development");
    const { open, covered } = await listPublic();
    expect(open.length).toBeGreaterThan(2);
    expect(covered.length).toBeGreaterThan(0);
    expect(covered[0].url).toMatch(/^https:\/\//);
    expect((await listAdmin()).pending.length).toBeGreaterThan(0);
    const before = open[0].up;
    expect(await vote(open[0].id, "me", 1)).toMatchObject({ up: before + 1, mine: 1 });
    expect(await submit("A brand new idea from dev", "")).toHaveProperty("id");
  });

  it("production: throws instead of faking data", async () => {
    const { listPublic } = await fresh("production");
    await expect(listPublic()).rejects.toThrow();
  });
});
