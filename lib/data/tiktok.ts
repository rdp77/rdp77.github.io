import { cacheLife } from "next/cache";
import { tokens } from "@/lib/token-store";

type TtVideo = { id: string; title: string; thumb: string; url: string; views: number };
type TtStats = { videos: number; followers: number; following: number; likes: number };
export type Tt = { videos: TtVideo[]; avatar?: string | null; stats?: TtStats | null };

const API = "https://open.tiktokapis.com/v2";

// Access tokens last 24h; the refresh token rotates on every refresh (the old one dies),
// so the new one must be persisted. KV first, env as the seed.
async function accessToken() {
  const stored = await tokens.get("tiktok:refresh");
  const refreshOnce = async (refresh: string) => {
    const r = await fetch(`${API}/oauth/token/`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_key: process.env.TIKTOK_CLIENT_KEY ?? "",
        client_secret: process.env.TIKTOK_CLIENT_SECRET ?? "",
        grant_type: "refresh_token",
        refresh_token: refresh,
      }),
    });
    const j = await r.json();
    if (!j.access_token) throw new Error(`tiktok token: ${j.error_description ?? r.status}`);
    if (j.refresh_token && j.refresh_token !== refresh) {
      await tokens.set("tiktok:refresh", j.refresh_token);
    }
    return j.access_token as string;
  };
  // A concurrent request may have rotated the token between our read and refresh, which
  // kills the one we hold; re-read KV and try once more.
  return refreshOnce(stored ?? process.env.TIKTOK_REFRESH_TOKEN ?? "").catch(async () => {
    const latest = await tokens.get("tiktok:refresh");
    if (!latest || latest === stored) throw new Error("tiktok token: refresh failed");
    return refreshOnce(latest);
  });
}

// Share one access token across the feed and every thumbnail lookup, so a burst of cover
// requests doesn't each burn a refresh-token rotation. Expires well inside the 24h lifetime.
async function sharedToken() {
  "use cache";
  cacheLife({ revalidate: 6 * 3600, expire: 20 * 3600 });
  return accessToken();
}

// Fresh signed cover URL for one of the user's videos (/v2/video/query/ refreshes the TTL).
export async function tiktokCover(id: string): Promise<string | null> {
  if (!process.env.TIKTOK_REFRESH_TOKEN) return null;
  const r = await fetch(`${API}/video/query/?fields=id,cover_image_url`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await sharedToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ filters: { video_ids: [id] } }),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`tiktok query ${r.status}`);
  const j = await r.json();
  return (j.data?.videos?.[0]?.cover_image_url as string | undefined) ?? null;
}

// Stats need the user.info.stats scope; without it fall back to the avatar alone.
async function userInfo(token: string) {
  const get = (fields: string) =>
    fetch(`${API}/user/info/?fields=${fields}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((j) => j.data?.user);
  const u =
    (await get("avatar_url,follower_count,following_count,likes_count,video_count")) ??
    (await get("avatar_url"));
  return {
    avatar: (u?.avatar_url as string) ?? null,
    stats:
      u?.follower_count != null
        ? {
            videos: u.video_count,
            followers: u.follower_count,
            following: u.following_count,
            likes: u.likes_count,
          }
        : null,
  };
}

export async function getTiktok(): Promise<Tt> {
  "use cache";
  cacheLife("hours");
  if (!process.env.TIKTOK_REFRESH_TOKEN) return { videos: [] };
  const token = await sharedToken();
  const user = await userInfo(token).catch(() => ({ avatar: null, stats: null }));
  const r = await fetch(`${API}/video/list/?fields=id,title,share_url,view_count`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ max_count: 12 }),
  });
  if (!r.ok) throw new Error(`tiktok list ${r.status}`);
  const j = await r.json();
  return {
    ...user,
    videos: (j.data?.videos ?? []).map(
      (v: { id: string; title: string; share_url: string; view_count: number }) => ({
        id: v.id,
        title: v.title,
        // cover_image_url is signed and expires within hours; serve it via the id proxy.
        thumb: `/api/tiktok/thumb/${v.id}`,
        url: v.share_url,
        views: v.view_count,
      }),
    ),
  };
}
