# Content ideas board on /creators

## Intent

Viewers suggest topics they want Ravi to cover; other viewers vote them up or down. Ravi gets a ranked
backlog of content ideas for days he has none. Public board, so the ranking is visible to everyone.

## Goals

- Anyone can submit an idea (no login) from `/creators`.
- Approved ideas show on `/creators`, sorted by score (up minus down); one vote per person per
  idea, either up or down, changeable or removable.
- Ravi can mark an idea "covered", optionally with a link to the video/post. Covered ideas move to
  a separate "Already covered" list and can no longer be voted on.
- Ravi approves or deletes every idea before it is public.

## Non-goals

- Accounts, comments, editing ideas, categories.

## Anti-goals

- Spam or abusive text reaching the public page without Ravi's click.
- Storing raw visitor IPs (the `/privacy` page promises hashes only).
- A viewer approving their own idea.

## Constraints

- Storage: existing Upstash KV via `lib/token-store.ts` (REST, no new dependency). Feature shows a
  calm "Ideas board is unavailable right now" state when KV is off.
- No email notification. Ravi checks `/creators/review` for new ideas. (Web3Forms removed: its email
  was only a ping and its key is public, so it could be forged.)
- hCaptcha on the ideas form and on the `/creators/review` unlock, verified server-side with
  `HCAPTCHA_SECRET` (`lib/hcaptcha.ts`). After one unlock an HttpOnly cookie skips the review
  captcha for 12h. Without the secret the check is off (local dev). Spam is also contained by: manual approval (nothing
  public without Ravi's click), per-IP-hash rate limit, a hidden honeypot field (filled = silently
  accepted, not saved), and a cap of 100 pending ideas (new submits get 503 "Inbox full, try later"
  until Ravi clears the queue).
- Env: `IDEAS_ADMIN_KEY`, `HCAPTCHA_SECRET` (new), `NEXT_PUBLIC_HCAPTCHA_SITE_KEY` (now Ravi's own
  key; `/contact` hardcodes the Web3Forms key instead). Add to `.env.example`.
- Site copy is English, matching the rest of `/creators`.

## Approaches considered

1. Private inbox (Web3Forms email only). Cheapest, but no public ranking. Rejected by Ravi.
2. **Public board + votes + manual approval via password review page. Picked.**
3. Public board with Groq auto-moderation. Rejected: things slip through, depends on Groq quota.
4. Public board, no moderation. Rejected: spam risk on a portfolio.
5. Approve/delete links inside the email. Rejected: email goes out from the browser, so the
   submitter would see the secret links. Server-side email needs a paid plan or a new service.

## Design

### Data (KV keys)

- `ideas:<id>` hash: `text`, `name` (optional), `status` (`pending` | `approved` | `covered`),
  `at` (ms), `up`, `down` (counts), `url` (covered link, optional), `coveredAt` (ms).
- `ideas:pending` set of ids; `ideas:votes` sorted set (score = up - down) of approved ids;
  `ideas:covered` sorted set (score = coveredAt) of covered ids.
- `ideas:v:<id>` hash: voter hash → `1` or `-1` (voter hash = SHA-256 of IP, truncated, same
  scheme as `app/api/ip/route.ts`).
- `id`: random 10-char base64url.
- Extend `token-store.ts` with a generic `kv(...args)` command helper (Upstash REST accepts
  `/cmd/arg/arg` paths); keep `tokens` and `bump` as they are.

### API: `app/api/ideas/route.ts`

- `GET` → `{ open: Idea[], covered: Idea[] }`. `open`: approved, top 50 by score.
  `covered`: newest 20. `Idea = { id, text, name, up, down, url? }`. Short CDN cache (60s).
- `POST { text, name?, website }` (`website` = honeypot) → validate (text 10..280 chars, name
  0..40, trimmed, strip control chars), honeypot check, rate limit 3 per hour per IP hash via
  `bump()`, pending cap 100, save as pending. Returns `{ id }`. Errors: 400 invalid, 429 limit,
  503 no KV or queue full.
- `app/api/ideas/[id]/vote/route.ts` `POST { dir: 1 | -1 | 0 }` → only for approved ids (covered
  and pending get 409/404). Reads the voter's previous vote, stores the new one (`0` = remove),
  adjusts `up`/`down` and `ZINCRBY` by the difference. Same vote twice is a no-op. Returns
  `{ up, down, mine }`. Rate limit 30/min per IP hash.

### Admin: `/creators/review`

- Page with a password field; key kept in `sessionStorage`, sent as `Authorization: Bearer`.
- `app/api/ideas/admin/route.ts`: `GET` pending + approved + covered lists,
  `POST { id, action: "approve" | "delete" | "cover" | "reopen", url? }`.
  Constant-time compare with `IDEAS_ADMIN_KEY`; 401 otherwise; 404 when env unset.
- Approve: status → approved, move from `ideas:pending` to `ideas:votes` with score 0.
  Cover: status → covered, store `url` (must be `https://`, else 400), move from `ideas:votes` to
  `ideas:covered`. Reopen: covered → approved, back into `ideas:votes` with its old score.
  Delete: remove hash, set entries, voter hash. Works on any status.
- `noindex` metadata; not in sitemap or nav.

### UI on `/creators` (below the platform tabs)

- Heading "What should I cover next?" + short line.
- Form: idea textarea (counter to 280), optional name, hidden honeypot, submit button.
  On success: "Thanks, your idea is in review. It shows up here once approved."
- List: approved ideas by score. Each row: up and down buttons (`aria-pressed`, labelled
  "Upvote"/"Downvote", 44px targets), score shown as text. Clicking the active button removes the
  vote. Own votes remembered in `localStorage` to show state; server is the real guard.
- "Already covered" list below: idea text, "Covered" label + icon (not color only), and a
  "Watch" link when `url` is set. No vote buttons. Hidden when empty.
- States: loading skeleton, empty ("No ideas yet. Be the first."), error with retry,
  KV-off message. Keyboard reachable, visible focus, works at 200% zoom.

### Tests (vitest, like `tests/token-store-bump.test.ts`)

- POST validation, honeypot, rate limit, pending cap, pending ideas not in GET.
- Vote: up, switch to down, remove; counts and score stay consistent; dedupe per IP hash;
  vote on pending or covered id rejected.
- Admin 401 on wrong key; approve moves idea into `open`; cover moves it to `covered` with url;
  non-https url rejected; reopen restores score; delete removes it.

## Left to the builder

- Exact component split and styling (follow existing `Section`/primitives look).
- Whether vote and admin live in one route file or several.
- Privacy page: one added line about idea submissions and hashed votes.
