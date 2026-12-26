import { afterEach, beforeEach, expect, it, vi } from "vitest";

const report = vi.hoisted(() => vi.fn());
const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("@/lib/report", () => ({ reportError: report }));

import { getWakatime } from "@/lib/data/wakatime";

beforeEach(() => {
  report.mockReset();
  cacheLife.mockReset();
  vi.stubEnv("WAKATIME_API_KEY", "test-key");
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("caches sample data only briefly when WakaTime is unreachable", async () => {
  const err = new TypeError("fetch failed");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(err));

  expect((await getWakatime()).sample).toBe(true);
  expect(report).toHaveBeenCalledWith("wakatime", err);
  expect(cacheLife.mock.calls).toEqual([["minutes"]]);
});

it("caches real stats for hours", async () => {
  const stats = { total_seconds: 3600, human_readable_total: "1 hr", modified_at: "" };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url.includes("/summaries")) return Response.json({ data: [] });
      if (url.includes("/stats/")) return Response.json({ data: stats });
      return Response.json({ data: { text: "9 hrs", grand_total: { text: "5 mins" } } });
    }),
  );

  const { data, sample } = await getWakatime();
  expect(sample).toBe(false);
  expect(data).toMatchObject({ total: "9 hrs", today: "5 mins", week: "1 hr" });
  expect(cacheLife.mock.calls).toEqual([["hours"]]);
});
