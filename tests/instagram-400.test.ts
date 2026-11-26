// Repro for Sentry PERSONAL-WEB-Q ("Error: instagram me/media 400", GET /api/instagram).
// Cause: q() throws only `instagram <path> <status>`, discarding Graph's error body
// (e.g. OAuthException "Error validating access token: Session has expired"). Sentry can't
// tell an expired token from a bad field, so the issue stays unactionable.
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ cacheLife: () => {} }));
const reportError = vi.fn();
vi.mock("@/lib/report", () => ({ reportError }));

const graphError = {
  error: {
    type: "OAuthException",
    code: 190,
    message: "Error validating access token: Session has expired",
  },
};

describe("GET /api/instagram when Graph returns 400", () => {
  beforeEach(() => {
    vi.resetModules();
    reportError.mockClear();
    process.env.INSTAGRAM_ACCESS_TOKEN = "expired";
    vi.stubGlobal("fetch", async (url: string) =>
      url.includes("refresh_access_token")
        ? new Response("{}", { status: 400 })
        : new Response(JSON.stringify(graphError), { status: 400 }),
    );
  });

  it("serves the empty fallback", async () => {
    const { GET } = await import("@/app/api/instagram/route");
    expect(await (await GET()).json()).toEqual({ posts: [], avatar: null, stats: null });
  });

  it("reports the Graph error message to Sentry", async () => {
    const { GET } = await import("@/app/api/instagram/route");
    await GET();
    expect(reportError).toHaveBeenCalledTimes(1);
    expect(String(reportError.mock.calls[0][1])).toContain("Session has expired"); // fails today
  });
});
