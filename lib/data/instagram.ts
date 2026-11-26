import { cacheLife } from "next/cache";
import { tokens } from "@/lib/token-store";

type IgPost = { id: string; thumb: string; url: string; caption: string };
export type Ig = {
  posts: IgPost[];
  avatar: string | null;
  stats: { posts: number; followers: number; following: number } | null;
};

const API = "https://graph.instagram.com";

// Instagram has no refresh token: the long-lived token IS the credential and renewing it
// mints a new value (another 60d). Vercel env is read-only, so the new value goes to KV.
// Cached daily, so it runs far more often than the 60d expiry; a failure (e.g. token too
// new, <24h) must not break the feed. vercel.json cron hits /api/instagram daily.
// Returns the newest token to use: the refreshed one when KV is on, else the input.
async function keepAlive(token: string) {
  "use cache";
  cacheLife("days");
  try {
    const r = await fetch(
      `${API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${token}`,
      {
        signal: AbortSignal.timeout(8000),
      },
    );
    const j = await r.json().catch(() => null);
    if (j?.access_token) {
      await tokens.set("instagram:token", j.access_token, j.expires_in ?? 5_184_000);
      return j.access_token as string;
    }
  } catch {}
  return token;
}

// Instagram API with Instagram Login: long-lived token (60d), KV first, env as the seed.
export async function getInstagram(): Promise<Ig> {
  "use cache";
  cacheLife("hours");
  const seed = (await tokens.get("instagram:token")) ?? process.env.INSTAGRAM_ACCESS_TOKEN;
  if (!seed) return { posts: [], avatar: null, stats: null };
  const token = await keepAlive(seed);
  const q = (p: string, fields: string) =>
    fetch(`${API}/${p}?fields=${fields}&access_token=${token}`, {
      signal: AbortSignal.timeout(8000),
    }).then(async (r) => {
      const j = await r.json().catch(() => null);
      // Graph puts the real cause ("Session has expired", code 190...) in the body; keep it
      // in the message so the Sentry issue is actionable.
      if (!r.ok) throw new Error(`instagram ${p} ${r.status}: ${j?.error?.message ?? "no body"}`);
      return j;
    });
  const [me, media] = await Promise.all([
    q("me", "profile_picture_url,followers_count,follows_count,media_count"),
    q("me/media", "id,media_type,media_url,thumbnail_url,permalink,caption&limit=12"),
  ]);
  return {
    avatar: me.profile_picture_url ?? null,
    stats: { posts: me.media_count, followers: me.followers_count, following: me.follows_count },
    posts: (media.data ?? []).map(
      (p: {
        id: string;
        media_url: string;
        thumbnail_url?: string;
        permalink: string;
        caption?: string;
      }) => ({
        id: p.id,
        thumb: p.thumbnail_url ?? p.media_url,
        url: p.permalink,
        caption: p.caption ?? "",
      }),
    ),
  };
}
