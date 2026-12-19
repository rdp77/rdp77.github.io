import { beforeEach, describe, expect, it, vi } from "vitest";
import type { memoryKv } from "@/lib/memory-kv";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof memoryKv> | null }));
vi.mock("@/lib/token-store", async () => {
  const { memoryKv } = await import("@/lib/memory-kv");
  fake.current = memoryKv();
  return fake.current;
});

import { createHash } from "node:crypto";
import { clean, ipHash, listAdmin, listPublic, moderate, submit, vote } from "@/lib/ideas";

beforeEach(() => fake.current?.reset());

async function approved(text = "An idea worth a video") {
  const r = (await submit(text, "")) as { id: string };
  await moderate(r.id, "approve");
  return r.id;
}

describe("ideas", () => {
  it("submit validates length", async () => {
    expect(await submit("short", "")).toEqual({ error: "invalid" });
    expect(await submit("x".repeat(281), "")).toEqual({ error: "invalid" });
    expect(await submit("x".repeat(280), "")).toHaveProperty("id");
  });

  it("text round-trips with / ? % emoji", async () => {
    const t = "How do /api?x=%20 routes work 🚀";
    const { id } = (await submit(t, "Ana")) as { id: string };
    await moderate(id, "approve");
    expect((await listPublic()).open[0]).toMatchObject({ id, text: t, name: "Ana" });
  });

  it("pending ideas are not public", async () => {
    await submit("A pending idea text", "");
    expect((await listPublic()).open).toEqual([]);
    expect((await listAdmin()).pending).toHaveLength(1);
  });

  it("pending cap 100", async () => {
    for (let i = 0; i < 100; i++) expect(await submit(`Idea number ${i}`, "")).toHaveProperty("id");
    expect(await submit("One idea too many", "")).toEqual({ error: "full" });
  });

  it("vote up, switch to down, remove", async () => {
    const id = await approved();
    expect(await vote(id, "h", 1)).toEqual({ up: 1, down: 0, mine: 1 });
    expect(await vote(id, "h", 1)).toEqual({ up: 1, down: 0, mine: 1 });
    expect(await vote(id, "h", -1)).toEqual({ up: 0, down: 1, mine: -1 });
    expect(await vote(id, "h", 0)).toEqual({ up: 0, down: 0, mine: 0 });
  });

  it("voters behind one IP vote separately, up to 5 per idea", async () => {
    const id = await approved();
    for (let i = 0; i < 5; i++)
      expect(await vote(id, `v${i}`, 1, "ip")).toHaveProperty("up", i + 1);
    expect(await vote(id, "v5", 1, "ip")).toEqual({ error: "iplimit" });
    // Switching direction is not a new voter; removing a vote frees the slot.
    expect(await vote(id, "v0", -1, "ip")).toMatchObject({ up: 4, down: 1 });
    expect(await vote(id, "v0", 0, "ip")).toMatchObject({ up: 4, down: 0 });
    expect(await vote(id, "v5", 1, "ip")).toMatchObject({ up: 5, mine: 1 });
    expect(await vote(id, "other", 1, "ip2")).toMatchObject({ up: 6 });
  });

  it("concurrent same vote counts once", async () => {
    const id = await approved();
    await Promise.all([vote(id, "h", 1), vote(id, "h", 1)]);
    expect((await listPublic()).open[0].up).toBe(1);
  });

  it("vote on pending is notfound, on covered is closed", async () => {
    const { id } = (await submit("A pending idea text", "")) as { id: string };
    expect(await vote(id, "h", 1)).toEqual({ error: "notfound" });
    await moderate(id, "approve");
    await moderate(id, "cover");
    expect(await vote(id, "h", 1)).toEqual({ error: "closed" });
    expect(await vote("nope", "h", 1)).toEqual({ error: "notfound" });
  });

  it("open sorted by up minus down", async () => {
    const a = await approved("First idea text");
    const b = await approved("Second idea text");
    await vote(a, "x", -1);
    await vote(b, "x", 1);
    expect((await listPublic()).open.map((i) => i.id)).toEqual([b, a]);
  });

  it("cover requires https, moves to covered; reopen restores score", async () => {
    const id = await approved();
    await vote(id, "a", 1);
    await vote(id, "b", 1);
    expect(await moderate(id, "cover", "http://x")).toEqual({ error: "badurl" });
    expect(await moderate(id, "cover", "https://youtu.be/a")).toEqual({ ok: true });
    let pub = await listPublic();
    expect(pub.open).toEqual([]);
    expect(pub.covered[0]).toMatchObject({ id, url: "https://youtu.be/a", up: 2 });
    expect(await moderate(id, "reopen")).toEqual({ ok: true });
    pub = await listPublic();
    expect(pub.covered).toEqual([]);
    expect(pub.open[0]).toMatchObject({ id, up: 2 });
    expect(await vote(id, "a", 0)).toEqual({ up: 1, down: 0, mine: 0 });
  });

  it("approve on an already approved idea is badstate", async () => {
    const id = await approved();
    expect(await moderate(id, "approve")).toEqual({ error: "badstate" });
    expect(await moderate("missing", "approve")).toEqual({ error: "notfound" });
  });

  it("delete removes idea and votes from every list", async () => {
    const id = await approved();
    await vote(id, "h", 1);
    expect(await moderate(id, "delete")).toEqual({ ok: true });
    expect(await listPublic()).toEqual({ open: [], covered: [] });
    expect(await listAdmin()).toEqual({ pending: [], approved: [], covered: [] });
    expect(await vote(id, "h", 1)).toEqual({ error: "notfound" });
  });

  it("ipHash is keyed, not a plain SHA-256 that can be reversed by enumeration", async () => {
    process.env.KV_REST_API_TOKEN = "server-secret";
    const plain = createHash("sha256").update("1.2.3.4").digest("base64url").slice(0, 22);
    const h = await ipHash("1.2.3.4");
    expect(h).toHaveLength(22);
    expect(h).not.toBe(plain);
    expect(await ipHash("1.2.3.4")).toBe(h);
    delete process.env.KV_REST_API_TOKEN;
  });

  it("clean strips control chars and trims", () => {
    expect(clean("  hi\u0000\u0007 there ", 40)).toBe("hi there");
    expect(clean("abcdef", 3)).toBe("abcdef".slice(0, 3));
  });
});
