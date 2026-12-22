import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getResumeEmbed } from "@/lib/data/resume";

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
