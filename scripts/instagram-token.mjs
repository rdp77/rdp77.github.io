// node scripts/instagram-token.mjs           -> full login, prints INSTAGRAM_ACCESS_TOKEN (60d)
// node scripts/instagram-token.mjs --refresh -> extends the current token 60d, prints it
//
// Instagram has no refresh token: a long-lived token renews itself via
// /refresh_access_token, but only while it is still valid (>=24h old, not expired).
// Once it expires or gets invalidated (password change), full login is the only way.
//
// Needs INSTAGRAM_APP_ID + INSTAGRAM_APP_SECRET in .env (App Dashboard > Instagram >
// API setup with Instagram login). The redirect URI must be listed in the app's valid
// OAuth URIs; Instagram only accepts https, so paste the URL you land on back here.
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const env = Object.fromEntries(
  readFileSync(".env", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [
      l.slice(0, l.indexOf("=")).trim(),
      l
        .slice(l.indexOf("=") + 1)
        .trim()
        .replace(/^["']|["']$/g, ""),
    ]),
);

const refreshOnly = process.argv.includes("--refresh");
const secret = env.INSTAGRAM_APP_SECRET;
const id = env.INSTAGRAM_APP_ID;

if (refreshOnly) {
  const token = env.INSTAGRAM_ACCESS_TOKEN;
  if (!token) {
    console.error("INSTAGRAM_ACCESS_TOKEN missing in .env");
    process.exit(1);
  }
  const r = await fetch(
    "https://graph.instagram.com/refresh_access_token?" +
      new URLSearchParams({ grant_type: "ig_refresh_token", access_token: token }),
  );
  const j = await r.json();
  if (!j.access_token) {
    console.error(j);
    process.exit(1);
  }
  console.log(`\nexpires_in: ${j.expires_in}s (${Math.round(j.expires_in / 86400)}d)`);
  console.log(`INSTAGRAM_ACCESS_TOKEN=${j.access_token}`);
  process.exit(0);
}

if (!id || !secret) {
  console.error("INSTAGRAM_APP_ID / INSTAGRAM_APP_SECRET missing in .env");
  process.exit(1);
}

const redirect =
  env.INSTAGRAM_REDIRECT_URI ?? `${env.NEXT_PUBLIC_SITE_URL ?? "https://rdp77.github.io"}/creators`;
console.log("redirect_uri:", redirect);
const state = Math.random().toString(36).slice(2);
const url =
  "https://www.instagram.com/oauth/authorize?" +
  new URLSearchParams({
    client_id: id,
    redirect_uri: redirect,
    response_type: "code",
    scope: "instagram_business_basic",
    state,
  });
console.log("1. Open this URL in your browser and approve:\n\n" + url + "\n");

const rl = createInterface({ input: process.stdin, output: process.stdout });
const back = new URL(
  (await rl.question("2. Paste the full URL you were redirected to:\n> ")).trim(),
);
rl.close();
const code = back.searchParams.get("code");
if (!code || back.searchParams.get("state") !== state) {
  console.error("No code or state mismatch:", back.search);
  process.exit(1);
}

// code -> short-lived token (1h)
const short = await fetch("https://api.instagram.com/oauth/access_token", {
  method: "POST",
  body: new URLSearchParams({
    client_id: id,
    client_secret: secret,
    grant_type: "authorization_code",
    redirect_uri: redirect,
    code,
  }),
});
const sj = await short.json();
const shortToken = sj.data?.[0]?.access_token;
if (!shortToken) {
  console.error(sj);
  process.exit(1);
}

// short-lived -> long-lived (60d)
const long = await fetch(
  "https://graph.instagram.com/access_token?" +
    new URLSearchParams({
      grant_type: "ig_exchange_token",
      client_secret: secret,
      access_token: shortToken,
    }),
);
const lj = await long.json();
if (!lj.access_token) {
  console.error(lj);
  process.exit(1);
}
console.log(`\nexpires_in: ${lj.expires_in}s (${Math.round(lj.expires_in / 86400)}d)`);
console.log(`INSTAGRAM_ACCESS_TOKEN=${lj.access_token}`);
