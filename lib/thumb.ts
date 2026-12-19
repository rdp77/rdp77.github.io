import { reportError } from "@/lib/report";

// A video/post cover never changes, so once fetched the bytes can sit on the CDN for long.
const LONG = "public, max-age=86400, s-maxage=604800, stale-while-revalidate=2592000";

// TikTok and Instagram hand out signed CDN URLs that expire (TikTok ~hours, Instagram ~days),
// while the feed JSON is cached for up to a day. So the feed links here by id instead, and
// this resolves a fresh signed URL per request and streams the image under our own cache.
export async function proxyThumb(
  scope: string,
  id: string,
  lookup: (id: string) => Promise<string | null>,
): Promise<Response> {
  if (!/^\d{1,32}$/.test(id)) return new Response(null, { status: 400 });
  try {
    const src = await lookup(id);
    if (!src) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
    const img = await fetch(src, { signal: AbortSignal.timeout(8000) });
    const type = img.headers.get("content-type") ?? "";
    if (!img.ok || !type.startsWith("image/")) {
      throw new Error(`${scope} thumb ${id}: ${img.status} ${type}`);
    }
    return new Response(img.body, { headers: { "Content-Type": type, "Cache-Control": LONG } });
  } catch (err) {
    reportError(scope, err);
    return new Response(null, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
