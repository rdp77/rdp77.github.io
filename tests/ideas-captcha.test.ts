import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { memoryKv } from "@/lib/memory-kv";

const fake = vi.hoisted(() => ({ current: null as ReturnType<typeof memoryKv> | null }));
vi.mock("@/lib/token-store", async () => {
  const { memoryKv } = await import("@/lib/memory-kv");
  fake.current = memoryKv();
  return new Proxy(fake.current, { get: (t, k) => t[k as keyof typeof t] });
});

import { GET as ADMIN } from "@/app/api/ideas/admin/route";
import { POST } from "@/app/api/ideas/route";

const SITEVERIFY = "https://api.hcaptcha.com/siteverify";
const post = (body: unknown) =>
  POST(
    new Request("http://x/api/ideas", {
      method: "POST",
      headers: { "x-forwarded-for": "5.5.5.5" },
      body: JSON.stringify(body),
    }),
  );
const admin = (headers: Record<string, string>) =>
  ADMIN(new Request("http://x/api/ideas/admin", { headers }));
const text = "A good idea for a video";
const siteverify = (success: boolean) => {
  const f = vi.fn(async (_url: string, _init?: RequestInit) => Response.json({ success }));
  vi.stubGlobal("fetch", f);
  return f;
};

beforeEach(() => {
  vi.stubEnv("HCAPTCHA_SECRET", "hc-secret");
  vi.stubEnv("IDEAS_ADMIN_KEY", "s3cret");
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("ideas form captcha", () => {
  it("403 without a token, and hCaptcha is not called", async () => {
    const f = siteverify(true);
    expect((await post({ text })).status).toBe(403);
    expect(f).not.toHaveBeenCalled();
  });

  it("403 when hCaptcha rejects the token", async () => {
    siteverify(false);
    expect((await post({ text, "h-captcha-response": "bad" })).status).toBe(403);
  });

  it("saves the idea when hCaptcha accepts the token", async () => {
    const f = siteverify(true);
    expect((await post({ text, "h-captcha-response": "good" })).status).toBe(200);
    expect(f.mock.calls[0]?.[0]).toBe(SITEVERIFY);
    expect(String(f.mock.calls[0]?.[1]?.body)).toContain("secret=hc-secret");
  });

  it("honeypot still answers before the captcha", async () => {
    const f = siteverify(false);
    expect((await post({ text, website: "x" })).status).toBe(200);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("review unlock captcha", () => {
  const auth = { authorization: "Bearer s3cret" };

  it("right key without a captcha is 403", async () => {
    siteverify(true);
    expect((await admin(auth)).status).toBe(403);
  });

  it("wrong key with a solved captcha is 401", async () => {
    siteverify(true);
    expect((await admin({ authorization: "Bearer nope", "x-hcaptcha": "good" })).status).toBe(401);
  });

  it("solved captcha + right key unlocks and sets a cookie that skips the next captcha", async () => {
    siteverify(true);
    const first = await admin({ ...auth, "x-hcaptcha": "good" });
    expect(first.status).toBe(200);
    const cookie = first.headers.get("set-cookie")?.split(";")[0] ?? "";
    expect(cookie).toMatch(/^ideas_admin=[0-9a-f]{64}$/);

    const f = siteverify(false);
    expect((await admin({ ...auth, cookie })).status).toBe(200);
    expect(f).not.toHaveBeenCalled();
  });

  it("a forged cookie does not skip the captcha", async () => {
    siteverify(false);
    expect((await admin({ ...auth, cookie: "ideas_admin=1" })).status).toBe(403);
  });
});
