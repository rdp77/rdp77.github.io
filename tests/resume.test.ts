import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getResume, getResumeEmbed } from "@/lib/data/resume";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const { reportError } = vi.hoisted(() => ({ reportError: vi.fn() }));
vi.mock("@/lib/report", () => ({ reportError }));

const redirect = (location?: string) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(null, { status: 302, headers: location ? { location } : {} })),
  );

describe("getResumeEmbed", () => {
  beforeEach(() => reportError.mockClear());
  afterEach(() => vi.unstubAllGlobals());

  it("turns the shortlink's Drive target into an embeddable preview", async () => {
    redirect("https://drive.google.com/file/d/abc_-123/view?usp=sharing");
    expect(await getResumeEmbed("https://short.test/a")).toBe(
      "https://drive.google.com/file/d/abc_-123/preview",
    );
    expect(reportError).not.toHaveBeenCalled();
  });

  it.each([
    ["another host", "https://evil.test/file/d/abc/view"],
    ["a lookalike host", "https://drive.google.com.evil.test/file/d/abc/view"],
    ["a Drive folder", "https://drive.google.com/drive/folders/abc"],
    ["no Location", undefined],
  ])("returns null and reports for %s", async (_name, location) => {
    redirect(location);
    expect(await getResumeEmbed("https://short.test/a")).toBeNull();
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it("returns null and reports when the request fails", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await getResumeEmbed("https://short.test/a")).toBeNull();
    expect(reportError).toHaveBeenCalledTimes(1);
  });
});

describe("getResume", () => {
  const drive = (id: string) => `https://drive.google.com/file/d/${id}/view`;
  // A shortlink that is not set up answers 200 without a redirect.
  const links = (map: Record<string, string | null | Error>) => {
    const fetch = vi.fn(async (url: string) => {
      const to = map[url.split("/").pop() ?? ""];
      if (to instanceof Error) throw to;
      return new Response(null, to ? { status: 302, headers: { location: to } } : { status: 200 });
    });
    vi.stubGlobal("fetch", fetch);
    return fetch;
  };
  beforeEach(() => reportError.mockClear());
  afterEach(() => vi.unstubAllGlobals());

  it("uses the Indonesian file when its shortlink is ready", async () => {
    links({ "ravi-ats-id": drive("idfile"), "ravi-ats": drive("enfile") });
    expect(await getResume("ats", "id")).toEqual({
      embed: "https://drive.google.com/file/d/idfile/preview",
      source: "https://link.wreative.com/ravi-ats-id",
      fallback: false,
    });
    expect(reportError).not.toHaveBeenCalled();
  });

  const english = {
    embed: "https://drive.google.com/file/d/enfile/preview",
    source: "https://link.wreative.com/ravi-ats",
    fallback: true,
  };

  it("falls back to English, silently, while the shortlink is not set up", async () => {
    links({ "ravi-ats-id": null, "ravi-ats": drive("enfile") });
    expect(await getResume("ats", "id")).toEqual(english);
    expect(reportError).not.toHaveBeenCalled();
  });

  it("falls back to English and reports a network failure", async () => {
    links({ "ravi-ats-id": new Error("down"), "ravi-ats": drive("enfile") });
    expect(await getResume("ats", "id")).toEqual(english);
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it("reports once when neither resolves", async () => {
    links({ "ravi-ats-id": null, "ravi-ats": null });
    expect(await getResume("ats", "id")).toEqual({ ...english, embed: null });
    expect(reportError).toHaveBeenCalledTimes(1);
  });

  it("never asks for the Indonesian file on the English page", async () => {
    const fetch = links({ ravi: drive("enfile") });
    expect((await getResume("designed", "en")).fallback).toBe(false);
    expect(fetch.mock.calls.map(([url]) => url)).toEqual(["https://link.wreative.com/ravi"]);
  });
});
