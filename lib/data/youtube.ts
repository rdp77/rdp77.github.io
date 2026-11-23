import { cacheLife } from "next/cache";

type YtVideo = {
  id: string;
  title: string;
  thumb: string;
  views: number;
  likes: number | null;
  published: string;
};

const CHANNEL_ID = "UCgy1w-3_8D1VMfarucu2lrA";
export type Yt = {
  videos: YtVideo[];
  shorts: YtVideo[];
  lives: YtVideo[];
  avatar: string | null;
};

type ApiVideo = {
  id: string;
  snippet: { title: string; publishedAt: string };
  statistics: { viewCount?: string; likeCount?: string };
  liveStreamingDetails?: object;
};
type ApiItem = { contentDetails: { videoId: string } };

const API = "https://www.googleapis.com/youtube/v3";

// Official Data API v3 (~5 quota units/call).
async function viaApi(key: string): Promise<Yt> {
  const get = async (path: string) => {
    const r = await fetch(`${API}/${path}&key=${key}`, { signal: AbortSignal.timeout(8000) });
    // An auto playlist with no items (e.g. no Shorts yet) 404s; treat as empty.
    if (r.status === 404 && path.startsWith("playlistItems")) return { items: [] };
    if (!r.ok) throw new Error(`youtube api ${r.status}`);
    return r.json();
  };
  // Undocumented auto playlists: UULF = long-form uploads, UUSH = Shorts, UULV = live streams.
  const list = (prefix: string) =>
    get(
      `playlistItems?part=contentDetails&maxResults=30&playlistId=${prefix}${CHANNEL_ID.slice(2)}`,
    );
  const [lf, sh, lv, ch] = await Promise.all([
    list("UULF"),
    list("UUSH"),
    list("UULV"),
    get(`channels?part=snippet&id=${CHANNEL_ID}`),
  ]);
  const idsOf = (pl: { items?: ApiItem[] }) =>
    (pl.items ?? []).map((i) => i.contentDetails.videoId);
  const all = [...idsOf(lf), ...idsOf(sh), ...idsOf(lv)];
  const vids = all.length
    ? await get(`videos?part=snippet,statistics,liveStreamingDetails&id=${all.join(",")}`)
    : { items: [] };
  const byId = new Map<string, ApiVideo>((vids.items ?? []).map((v: ApiVideo) => [v.id, v]));
  // hqdefault is 4:3; a Short's frame sits in the middle, so a 9:16 crop fits it exactly.
  const pick = (ids: string[], thumb: string, live = false) =>
    ids
      .flatMap((id) => {
        const v = byId.get(id);
        // liveStreamingDetails exists only on live, past-live, and upcoming streams.
        if (!v || (!live && v.liveStreamingDetails)) return [];
        return [
          {
            id: v.id,
            title: v.snippet.title,
            thumb: `https://i.ytimg.com/vi/${v.id}/${thumb}.jpg`,
            views: Number(v.statistics.viewCount ?? 0),
            likes: v.statistics.likeCount ? Number(v.statistics.likeCount) : null,
            published: v.snippet.publishedAt,
          },
        ];
      })
      .slice(0, 12);
  const avatar = ch.items?.[0]?.snippet?.thumbnails?.medium?.url ?? null;
  return {
    videos: pick(idsOf(lf), "mqdefault"),
    shorts: pick(idsOf(sh), "hqdefault"),
    lives: pick(idsOf(lv), "mqdefault", true),
    avatar,
  };
}

// Throws on failure so "use cache" never stores an empty result for hours.
export async function getYoutube(): Promise<Yt> {
  "use cache";
  cacheLife("hours");
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY not set");
  return viaApi(key);
}
