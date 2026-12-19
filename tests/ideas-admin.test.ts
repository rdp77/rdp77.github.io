import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { memoryKv } from "@/lib/memory-kv";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof memoryKv> | null }));
vi.mock("@/lib/token-store", async () => {
  const { memoryKv } = await import("@/lib/memory-kv");
  fake.current = memoryKv();
  return fake.current;
});

import { GET, POST } from "@/app/api/ideas/admin/route";
import { listPublic, submit } from "@/lib/ideas";

const auth = (key = "s3cret") => ({ authorization: `Bearer ${key}` });
const get = (headers: Record<string, string> = auth()) =>
  GET(new Request("http://x/api/ideas/admin", { headers }));
const act = (body: unknown, headers: Record<string, string> = auth()) =>
  POST(
    new Request("http://x/api/ideas/admin", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
const pendingId = async () => ((await submit("An idea worth a video", "")) as { id: string }).id;

beforeEach(() => {
  fake.current?.reset();
  process.env.IDEAS_ADMIN_KEY = "s3cret";
});
afterEach(() => {
  delete process.env.IDEAS_ADMIN_KEY;
});

describe("admin API", () => {
  it("is 404 when IDEAS_ADMIN_KEY is unset, even with an empty bearer", async () => {
    delete process.env.IDEAS_ADMIN_KEY;
    expect((await get({ authorization: "Bearer " })).status).toBe(404);
    expect((await act({ id: "x", action: "delete" }, { authorization: "Bearer " })).status).toBe(
      404,
    );
  });

  it("KV outage is 503, not empty lists", async () => {
    if (fake.current) fake.current.state.fail = true;
    expect((await get()).status).toBe(503);
    expect((await act({ id: "x", action: "approve" })).status).toBe(503);
  });

  it("wrong or missing key is 401", async () => {
    expect((await get(auth("nope"))).status).toBe(401);
    expect((await get({})).status).toBe(401);
  });

  it("lists pending ideas, not cached", async () => {
    const id = await pendingId();
    const res = await get();
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect((await res.json()).pending.map((i: { id: string }) => i.id)).toEqual([id]);
  });

  it("approve makes the idea public", async () => {
    const id = await pendingId();
    expect(await (await act({ id, action: "approve" })).json()).toEqual({ ok: true });
    expect((await listPublic()).open[0].id).toBe(id);
  });

  it("cover with http url is 400 badurl", async () => {
    const id = await pendingId();
    await act({ id, action: "approve" });
    const res = await act({ id, action: "cover", url: "http://youtu.be/a" });
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "badurl" });
  });

  it("delete removes it from admin lists; unknown id is 404; bad action is 400", async () => {
    const id = await pendingId();
    await act({ id, action: "delete" });
    expect((await (await get()).json()).pending).toEqual([]);
    expect((await act({ id, action: "delete" })).status).toBe(404);
    expect((await act({ id, action: "nuke" })).status).toBe(400);
  });
});
