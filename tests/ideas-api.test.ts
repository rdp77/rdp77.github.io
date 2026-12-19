import { beforeEach, describe, expect, it, vi } from "vitest";
import type { memoryKv } from "@/lib/memory-kv";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof memoryKv> | null }));
vi.mock("@/lib/token-store", async () => {
  const { memoryKv } = await import("@/lib/memory-kv");
  fake.current = memoryKv();
  return new Proxy(fake.current, { get: (t, k) => t[k as keyof typeof t] });
});

import { GET, POST } from "@/app/api/ideas/route";
import { POST as VOTE } from "@/app/api/ideas/[id]/vote/route";
import { moderate } from "@/lib/ideas";

const ip = (n = "1.2.3.4") => ({ "x-forwarded-for": n });
const post = (body: unknown, headers = ip()) =>
  POST(
    new Request("http://x/api/ideas", {
      method: "POST",
      headers,
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
const vote = (id: string, body: unknown, headers: Record<string, string> = ip()) =>
  VOTE(
    new Request(`http://x/api/ideas/${id}/vote`, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
    {
      params: Promise.resolve({ id }),
    },
  );
async function approvedId() {
  const { id } = await (await post({ text: "A good idea for a video" }, ip("9.9.9.9"))).json();
  await moderate(id, "approve");
  return id as string;
}

beforeEach(() => {
  fake.current?.reset();
  if (fake.current) fake.current.kvOn = true;
});

describe("POST /api/ideas", () => {
  it("saves a valid idea as pending", async () => {
    const res = await post({ text: "Explain Next.js caching", name: "Ana" });
    expect(res.status).toBe(200);
    expect((await res.json()).id).toMatch(/^[\w-]{10}$/);
  });

  it("honeypot: answers ok without saving", async () => {
    const res = await post({ text: "Buy cheap watches now", website: "spam.example" });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "ok" });
    expect(fake.current?.db.has("ideas:pending")).toBe(false);
  });

  it("rejects short text and malformed json", async () => {
    expect((await post({ text: "hi" })).status).toBe(400);
    expect((await post("{not json")).status).toBe(400);
    expect((await post({ text: 42 })).status).toBe(400);
  });

  it("4th submit in an hour is 429", async () => {
    for (let i = 0; i < 3; i++) expect((await post({ text: `Idea number ${i}` })).status).toBe(200);
    const res = await post({ text: "Idea number 4" });
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "limit" });
  });

  it("queue full is 503 full", async () => {
    for (let i = 0; i < 100; i++) await post({ text: `Idea number ${i}` }, ip(`10.0.0.${i}`));
    const res = await post({ text: "One idea too many" }, ip("8.8.8.8"));
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "full" });
  });
});

describe("GET /api/ideas", () => {
  it("lists approved only, cached 60s", async () => {
    await post({ text: "Still pending idea" });
    const id = await approvedId();
    const res = await GET();
    expect(res.headers.get("cache-control")).toContain("s-maxage=60");
    const body = await res.json();
    expect(body.open.map((i: { id: string }) => i.id)).toEqual([id]);
    expect(body.covered).toEqual([]);
  });

  it("KV off is 503 unavailable", async () => {
    if (fake.current) fake.current.kvOn = false;
    const res = await GET();
    expect(res.status).toBe(503);
    expect(await res.json()).toEqual({ error: "unavailable" });
    expect((await post({ text: "Explain Next.js caching" })).status).toBe(503);
  });
});

describe("KV failure", () => {
  it("GET is 503 no-store, not a cached empty board", async () => {
    await approvedId();
    if (fake.current) fake.current.state.fail = true;
    const res = await GET();
    expect(res.status).toBe(503);
    expect(res.headers.get("cache-control")).toBe("no-store");
  });

  it("submit and vote are 503 during an outage", async () => {
    const id = await approvedId();
    if (fake.current) fake.current.state.fail = true;
    expect((await post({ text: "Explain Next.js caching" })).status).toBe(503);
    expect((await vote(id, { dir: 1 })).status).toBe(503);
  });
});

describe("voter cookie", () => {
  const as = (cookie?: string, xff = "1.1.1.1") => ({
    "x-vercel-forwarded-for": "5.5.5.5",
    "x-forwarded-for": xff,
    ...(cookie ? { cookie: `iv=${cookie}` } : {}),
  });

  it("first vote sets a long-lived httpOnly voter cookie", async () => {
    const id = await approvedId();
    const res = await vote(id, { dir: 1 }, as());
    const set = res.headers.get("set-cookie") ?? "";
    expect(set).toMatch(/^iv=[\w-]{16};/);
    expect(set).toMatch(/HttpOnly/i);
    expect(set).toMatch(/SameSite=Lax/i);
    expect(set).toMatch(/Max-Age=31536000/);
  });

  it("same cookie counts once; a new cookie on the same IP is a new voter", async () => {
    const id = await approvedId();
    await vote(id, { dir: 1 }, as("aaaaaaaaaaaaaaaa"));
    expect(await (await vote(id, { dir: 1 }, as("aaaaaaaaaaaaaaaa"))).json()).toMatchObject({
      up: 1,
    });
    const res = await vote(id, { dir: 1 }, as("bbbbbbbbbbbbbbbb"));
    expect(await res.json()).toEqual({ up: 2, down: 0, mine: 1 });
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("6th voter from one IP is 429, even with a spoofed x-forwarded-for", async () => {
    const id = await approvedId();
    for (let i = 0; i < 5; i++)
      expect((await vote(id, { dir: 1 }, as(undefined, `9.0.0.${i}`))).status).toBe(200);
    const res = await vote(id, { dir: 1 }, as(undefined, "9.0.0.99"));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "iplimit" });
  });
});

describe("POST /api/ideas/:id/vote", () => {
  it("votes and returns counts", async () => {
    const id = await approvedId();
    const res = await vote(id, { dir: 1 });
    expect(await res.json()).toEqual({ up: 1, down: 0, mine: 1 });
  });

  it("bad dir is 400", async () => {
    const id = await approvedId();
    expect((await vote(id, { dir: 2 })).status).toBe(400);
  });

  it("deleted id is 404, covered is 409", async () => {
    const id = await approvedId();
    await moderate(id, "delete");
    expect((await vote(id, { dir: 1 })).status).toBe(404);
    const id2 = await approvedId();
    await moderate(id2, "cover");
    expect((await vote(id2, { dir: 1 })).status).toBe(409);
  });

  it("31st vote in a minute is 429", async () => {
    const id = await approvedId();
    const me = { ...ip(), cookie: "iv=cccccccccccccccc" };
    for (let i = 0; i < 30; i++) await vote(id, { dir: i % 2 ? 1 : -1 }, me);
    const res = await vote(id, { dir: 1 }, me);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ error: "limit" });
  });
});
