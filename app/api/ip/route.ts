import { connection } from "next/server";
import { bump } from "@/lib/token-store";

// ipwho.is is a free third-party quota: past 10 lookups/min from one IP, answer from Vercel's
// geo headers only. The counter key is a hash (no raw IP in KV) and expires after 60s.
const LOOKUP_MAX = 10;
const underLimit = async (ip: string) => {
  const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip));
  const key = `ip:rl:${Buffer.from(hash).toString("base64url").slice(0, 22)}`;
  return ((await bump(key, 60)) ?? 0) <= LOOKUP_MAX;
};

const dec = (v: string | null) => {
  if (!v) return null;
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
};

// Echoes the caller's own IP + geo (Vercel edge headers). The lookup result is not stored or logged.
export async function GET(req: Request) {
  await connection();
  const h = req.headers;
  const ip =
    h.get("x-vercel-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-forwarded-for")?.split(",")[0].trim() ||
    h.get("x-real-ip") ||
    null;
  const code = h.get("x-vercel-ip-country");
  let country: string | null = null;
  try {
    country = code ? (new Intl.DisplayNames("en", { type: "region" }).of(code) ?? code) : null;
  } catch {
    country = code;
  }
  let isp: string | null = null;
  let geo: { city?: string; region?: string } = {};
  if (ip && (await underLimit(ip))) {
    try {
      const r = await fetch(`https://ipwho.is/${ip}`, {
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      const j = await r.json();
      if (j.success) {
        isp = j.connection?.isp || j.connection?.org || null;
        geo = { city: j.city, region: j.region };
      }
    } catch {}
  }
  return Response.json(
    {
      isp,
      ip,
      version: ip ? (ip.includes(":") ? "IPv6" : "IPv4") : null,
      country,
      countryCode: code,
      region: geo.region || dec(h.get("x-vercel-ip-country-region")),
      city: dec(h.get("x-vercel-ip-city")) || geo.city || null,
      timezone: h.get("x-vercel-ip-timezone"),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
