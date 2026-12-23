import { afterEach, expect, it, vi } from "vitest";
import { submitContact, validateContact } from "@/lib/contact";
import { dicts } from "@/lib/i18n/dict";
import { ideaSchema } from "@/lib/validation";

afterEach(() => vi.unstubAllGlobals());

it("returns codes, not prose", async () => {
  expect(await validateContact(() => "", true)).toEqual({
    name: "name",
    email: "email",
    subject: "subject",
    message: "message",
    captcha: "captcha",
  });
});

it("every idea error has text in both languages", () => {
  for (const input of [
    { text: "short", name: "" },
    { text: "x".repeat(281), name: "" },
    { text: "long enough text", name: "x".repeat(41) },
  ]) {
    const r = ideaSchema.safeParse(input);
    const code = r.error?.issues[0].message as keyof (typeof dicts)["en"]["validation"];
    expect(dicts.en.validation[code], code).toBeTruthy();
    expect(dicts.id.validation[code], code).toBeTruthy();
  }
});

it("maps a rate limit and an outage", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => Response.json({ success: false }, { status: 429 })),
  );
  await expect(submitContact(new FormData(), "k")).rejects.toThrow(/^tooMany$/);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
  await expect(submitContact(new FormData(), "k")).rejects.toThrow(/^send$/);
});
