# rdp77.github.io

Personal portfolio of Moh Ravi Dwi Putra (rdp77), built as a developer dashboard: live coding time, GitHub activity, Spotify, wallet, analytics and service status, plus a terminal mode with an AI chat that answers questions about him.

Live: https://rdp77.github.io

## Quick start

```bash
pnpm install
cp .env.example .env   # every key is optional, see below
pnpm dev               # http://localhost:3000
```

Developed on Node 24 with pnpm 12 (pinned in `packageManager`).

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Dev server (Turbopack) |
| `pnpm build` / `pnpm start` | Production build and server |
| `pnpm exec vitest run` | Unit tests (`tests/`) |
| `pnpm check` | Biome lint + format, writes fixes |
| `pnpm lint` / `pnpm format:check` | Biome lint or format check only |
| `pnpm knip` | Find unused files, exports and deps |

## AI usage sync

The AI usage card reads totals from KV. They come from the local OmniRoute database, so the sync runs on the
laptop that hosts it. Put `KV_REST_API_URL` and `KV_REST_API_TOKEN`, with the same values as on Vercel, in
`~/.config/ai-usage-sync.env` (`chmod 600`). Keep them out of the repo's `.env`: `pnpm dev` reads that file and
would then write ideas, votes and rotated tokens to production.

```bash
node scripts/ai-usage-sync.mjs --dry-run   # print the totals, send nothing
cp scripts/systemd/ai-usage-sync.* ~/.config/systemd/user/
systemctl --user daemon-reload
systemctl --user enable --now ai-usage-sync.timer
systemctl --user start ai-usage-sync.service   # first sync now
journalctl --user -u ai-usage-sync.service     # check the result
```

The service file has the repo path and the fnm default Node in it; edit both if yours differ.

## Stack

- Next.js 16 (App Router, Cache Components, `"use cache"`), React 19, TypeScript
- Tailwind CSS 4, Radix UI, Motion, lucide-react
- Biome (lint + format), Vitest, Knip
- Sentry (errors), Vercel Analytics, Upstash Redis / Vercel KV (shared cache, rate limits, rotating tokens)

## Structure

```
app/              routes (/, /projects, /creators, /about, /contact, /privacy, /terms)
app/api/          chat, ip, spotify, youtube, tiktok, instagram (+ thumbnail proxies)
components/       sections, dashboard widgets, terminal mode, ui primitives
lib/data/         one file per live source, each cached with "use cache"
lib/profile.ts    profile, story, skills, experience (single source for pages and AI chat)
lib/projects/     project lists
scripts/          one-off OAuth helpers that print refresh tokens, and the AI usage sync
tests/            Vitest suites
```

Add a dashboard widget: write `lib/data/<x>.ts` and `components/dashboard/<x>.tsx`, then list it in `components/dashboard/index.tsx`.

## Environment

The site runs with an empty `.env`. A widget without its key shows sample data with a "sample" label. Full list with comments: `.env.example`.

| Feature | Keys |
| --- | --- |
| GitHub stats + contribution heatmap | `GITHUB_TOKEN` (without it: 60 req/h limit, no heatmap) |
| Coding time | `WAKATIME_API_KEY` (OAuth token) |
| Wallet | `ETHERSCAN_API_KEY`, `NEXT_PUBLIC_ETH_ADDRESS` |
| YouTube | `YOUTUBE_API_KEY` |
| Site analytics | `VERCEL_TOKEN`, `VERCEL_PROJECT_ID`, `VERCEL_TEAM_ID` |
| Spotify now playing | `SPOTIFY_CLIENT_ID`, `SPOTIFY_CLIENT_SECRET`, `SPOTIFY_REFRESH_TOKEN` |
| TikTok feed | `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET`, `TIKTOK_REFRESH_TOKEN` |
| Instagram feed | `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` |
| AI chat (terminal) | `OMNIROUTE_API_KEY` (primary) and/or `GROQ_API_KEY` (fallback) |
| Contact form | `NEXT_PUBLIC_WEB3FORMS_KEY`, `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` |
| Shared cache + token rotation | `KV_REST_API_URL`, `KV_REST_API_TOKEN` |

Get refresh tokens once with the helper scripts (each reads `.env`, see the header comment for redirect URI setup):

```bash
node scripts/spotify-token.mjs
node scripts/tiktok-token.mjs
node scripts/instagram-token.mjs            # full login
node scripts/instagram-token.mjs --refresh  # extend current token 60 days
```

Without KV, rotated TikTok and Instagram tokens are lost on redeploy and need a manual re-auth.

## AI chat

`app/api/chat/route.ts` answers from `lib/profile.ts` and `lib/projects/`, plus live data only when the question mentions it.

- Providers: OmniRoute `daily` (10s timeout), then Groq `gpt-oss-120b`, `gpt-oss-20b`, `qwen3.8-27b`. A model that is rate-limited or down is skipped until its cooldown ends.
- Guardrails: injection pre-filter, input sanitizing, output leak filter, off-topic decline in the visitor's language.
- Limits: 8 questions per IP per minute; answers cached 10 minutes (1 minute when live data is used).

## Deploy

Deployed on Vercel. Add the keys you use to Production and Preview environments. `images.unoptimized` is on because the Vercel image optimization quota ran out, so put pre-sized images in `public/`.

## Docs

- `PRODUCT.md`: audience, purpose, positioning
- `DESIGN.md`: design system and visual rules
- `AGENTS.md`: notes for coding agents (this Next.js version differs from older docs; read `node_modules/next/dist/docs/`)
