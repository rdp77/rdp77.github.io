// bump() is the shared rate-limit counter. If the EXPIRE after the first INCR is lost (timeout,
// KV hiccup), the key must not live forever: otherwise that IP stays rate-limited permanently.
import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
  delete process.env.KV_REST_API_URL;
  delete process.env.KV_REST_API_TOKEN;
});

describe("bump", () => {
  it("re-arms the TTL on later hits when the first EXPIRE failed", async () => {
    process.env.KV_REST_API_URL = "https://kv.test";
    process.env.KV_REST_API_TOKEN = "t";
    let n = 0;
    let ttlSet = false;
    let firstExpire = true;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const [, op, , , mode] = new URL(url).pathname.split("/");
        if (op === "incr") return Response.json({ result: ++n });
        if (op === "expire") {
          if (firstExpire) {
            firstExpire = false;
            return new Response("timeout", { status: 504 });
          }
          if (mode === "NX" && !ttlSet) ttlSet = true;
          return Response.json({ result: 1 });
        }
        return Response.json({ result: null });
      }),
    );
    const { bump } = await import("@/lib/token-store");
    expect(await bump("chat:rl:1.2.3.4", 60)).toBe(1);
    expect(await bump("chat:rl:1.2.3.4", 60)).toBe(2);
    expect(ttlSet).toBe(true);
  });
});
