import { cacheLife } from "next/cache";
import { tokens } from "@/lib/token-store";

type IgPost = { id: string; thumb: string; url: string; caption: string; views?: number };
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
async function currentToken() {
  const seed = (await tokens.get("instagram:token")) ?? process.env.INSTAGRAM_ACCESS_TOKEN;
  return seed ? keepAlive(seed) : null;
}

// Fresh signed image URL for one of the user's posts. Reels/videos expose the still as
// thumbnail_url (media_url is the mp4); carousels give their first image as media_url.
export async function instagramCover(id: string): Promise<string | null> {
  const token = await currentToken();
  if (!token) return null;
  const r = await fetch(`${API}/${id}?fields=media_url,thumbnail_url&access_token=${token}`, {
    signal: AbortSignal.timeout(8000),
  });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`instagram ${id} ${r.status}: ${j?.error?.message ?? "no body"}`);
  return (j?.thumbnail_url ?? j?.media_url ?? null) as string | null;
}

export async function getInstagram(): Promise<Ig> {
  "use cache";
  cacheLife("hours");
  const token = await currentToken();
  if (!token) return { posts: [], avatar: null, stats: null };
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
  // Views live on the per-media insights edge; field expansion pulls them in the same
  // call (one request per post was Sentry PERSONAL-WEB-W, N+1). If Graph rejects the
  // expansion for any post, refetch without it: the tile simply omits views.
  const fields = "id,media_product_type,permalink,caption";
  const [me, media] = await Promise.all([
    q("me", "profile_picture_url,followers_count,follows_count,media_count"),
    q("me/media", `${fields},insights.metric(views)&limit=12`).catch(() =>
      q("me/media", `${fields}&limit=12`),
    ),
  ]);
  type RawPost = {
    id: string;
    media_product_type?: string;
    permalink: string;
    caption?: string;
    insights?: { data?: { values?: { value?: number }[] }[] };
  };
  const raw = (media.data ?? []) as RawPost[];
  // Reels only, as before.
  const views = raw.map((p) =>
    p.media_product_type === "REELS" ? p.insights?.data?.[0]?.values?.[0]?.value : undefined,
  );
  return {
    avatar: me.profile_picture_url ?? null,
    stats: { posts: me.media_count, followers: me.followers_count, following: me.follows_count },
    posts: raw.map((p, i) => ({
      id: p.id,
      // Signed fbcdn URLs expire; serve the image via the id proxy instead.
      thumb: `/api/instagram/thumb/${p.id}`,
      url: p.permalink,
      caption: p.caption ?? "",
      views: views[i],
    })),
  };
}
