# Content Ideas Board Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Public board on `/creators` where viewers submit content ideas and vote up/down; Ravi approves, covers or deletes them on a password page.

**Architecture:** All KV logic in one module `lib/ideas.ts` (pure async functions over a `kv()` command helper). Thin route handlers under `app/api/ideas/`. One client component for the public board, one client page for review. Tests mock `@/lib/token-store` with an in-memory fake.

**Tech Stack:** Next.js 16 route handlers, Upstash REST (existing `lib/token-store.ts`), React 19 client components, Tailwind, vitest, Biome.

**Spec:** `docs/superpowers/specs/2026-12-19-content-ideas-board-design.md`

Branch: work directly on `v3` (no worktree, Ravi's call).

## Global Constraints

- No new dependencies. No captcha.
- Env, exactly two new: `IDEAS_ADMIN_KEY` (server), `NEXT_PUBLIC_WEB3FORMS_IDEAS_KEY` (browser). Add both to `.env.example`.
- Text 10..280 chars, name 0..40 chars, both trimmed, control chars stripped.
- Rate limits via `bump()`: submit 3 / 3600 s, vote 30 / 60 s, keyed by IP hash (SHA-256, base64url, 22 chars, same as `app/api/ip/route.ts`). Never store raw IPs.
- Pending cap 100. Public `open` = top 50 by score; `covered` = newest 20. GET cached 60 s (`Cache-Control: public, s-maxage=60`).
- Covered `url` must start with `https://`.
- Site copy English. No em dash in copy. WCAG AA contrast, visible focus, 44px targets, state never by color alone.
- Before writing route handlers, read `node_modules/next/dist/docs/app/api-reference/file-conventions/route.md` (dynamic `params` is a Promise in this version).
- Run tests: `pnpm exec vitest run`; types: `pnpm exec tsc --noEmit`; lint: `pnpm exec biome check`.

## Review Focus

1. Concurrent votes from the same IP (double click): count must not go double. Test: two parallel `vote(id, h, 1)` give `up === 1`.
2. Idea text containing `/`, `?`, `%`, emoji: must round-trip intact (that's why `kv()` posts a JSON array, not a path). Test in Task 1.
3. Admin key missing in env: admin API returns 404, never accepts an empty bearer. Test in Task 3.
4. Vote on an id that was deleted while the page was open: 404, UI reverts the optimistic state. Test in Task 2 (route); UI reverts on non-OK.
5. KV off (local dev without env): GET returns 503 `{ error: "unavailable" }`, board shows the calm unavailable message, page does not crash. Test in Task 2.

---

### Task 1: KV helper + ideas domain module

**Files:**
- Modify: `lib/token-store.ts` (add `kv`)
- Create: `lib/ideas.ts`
- Create: `tests/helpers/fake-kv.ts`
- Test: `tests/ideas.test.ts`

**Interfaces:**
- Produces in `lib/token-store.ts`:
  - `kv(...args: (string | number)[]): Promise<unknown>` — POST to `${url}` with JSON body `args`, returns `result`, `null` when off or failed. Also export `kvOn: boolean`.
- Produces in `lib/ideas.ts`:
  - `type Idea = { id: string; text: string; name: string; up: number; down: number; url?: string; status: "pending" | "approved" | "covered" }`
  - `clean(text: string, max: number): string`
  - `ipHash(ip: string): Promise<string>`
  - `submit(text: string, name: string): Promise<{ id: string } | { error: "invalid" | "full" }>`
  - `listPublic(): Promise<{ open: Idea[]; covered: Idea[] }>`
  - `vote(id: string, voter: string, dir: 1 | -1 | 0): Promise<{ up: number; down: number; mine: 1 | -1 | 0 } | { error: "notfound" | "closed" }>`
  - `listAdmin(): Promise<{ pending: Idea[]; approved: Idea[]; covered: Idea[] }>`
  - `moderate(id: string, action: "approve" | "delete" | "cover" | "reopen", url?: string): Promise<{ ok: true } | { error: "notfound" | "badurl" | "badstate" }>`
- Keys exactly as spec: `ideas:<id>` hash, `ideas:pending` set, `ideas:votes` zset, `ideas:covered` zset, `ideas:v:<id>` hash.

- [ ] **Step 1: Write `tests/helpers/fake-kv.ts`**: in-memory map implementing the commands `lib/ideas.ts` uses (`SET(NX EX) HSET HGET HGETALL HDEL HINCRBY DEL SADD SREM SCARD SMEMBERS SISMEMBER ZADD ZINCRBY ZREM ZSCORE ZREVRANGE EXISTS`), plus `bump` (in-memory counter). Export `fakeKv()` returning `{ kv, bump, kvOn: true, tokens, reset }` for `vi.mock("@/lib/token-store", ...)`.

- [ ] **Step 2: Write failing tests in `tests/ideas.test.ts`**

```ts
it("submit validates length", async () => {
  expect(await submit("short", "")).toEqual({ error: "invalid" });
  expect(await submit("x".repeat(281), "")).toEqual({ error: "invalid" });
});
it("text round-trips with / ? % emoji", async () => {
  const t = "How do /api?x=%20 routes work 🚀";
  const { id } = (await submit(t, "Ana")) as { id: string };
  await moderate(id, "approve");
  expect((await listPublic()).open[0]).toMatchObject({ id, text: t, name: "Ana" });
});
it("pending ideas are not public", async () => {
  await submit("A pending idea text", "");
  expect((await listPublic()).open).toEqual([]);
});
it("pending cap 100", async () => { /* 100 submits ok, 101st → { error: "full" } */ });
it("vote up, switch to down, remove", async () => {
  // approved id: vote(id,"h",1) → {up:1,down:0,mine:1}; vote(id,"h",-1) → {up:0,down:1,mine:-1};
  // vote(id,"h",0) → {up:0,down:0,mine:0}; same vote twice → unchanged
});
it("concurrent same vote counts once", async () => {
  await Promise.all([vote(id, "h", 1), vote(id, "h", 1)]);
  expect((await listPublic()).open[0].up).toBe(1);
});
it("vote on pending → notfound, on covered → closed", ...);
it("open sorted by up minus down", ...);
it("cover requires https, moves to covered; reopen restores score", async () => {
  expect(await moderate(id, "cover", "http://x")).toEqual({ error: "badurl" });
  // cover with "https://youtu.be/a" → covered[0].url; reopen → back in open with same score
});
it("delete removes idea and votes from every list", ...);
it("clean strips control chars and trims", () => {
  expect(clean("  hi\u0000\u0007 there ", 40)).toBe("hi there");
});
```

- [ ] **Step 3: Run** `pnpm exec vitest run tests/ideas.test.ts` → FAIL (module missing).

- [ ] **Step 4: Implement `kv` in `lib/token-store.ts` and `lib/ideas.ts`.** Id = `crypto.randomUUID()`-free 10-char base64url from `crypto.getRandomValues`. Vote: take a short per-voter lock `SET ideas:lock:<id>:<voter> 1 NX EX 5` (lock busy → return current counts unchanged, so a double click counts once), then `HGET ideas:v:<id> <voter>` for previous, write new (`HDEL` when 0), `HINCRBY ideas:<id> up|down` by the deltas, `ZINCRBY ideas:votes` by score delta, `DEL` the lock. Fake KV must support `SET ... NX EX`. `listPublic` reads `ZREVRANGE ideas:votes 0 49` and `ZREVRANGE ideas:covered 0 19`, then `HGETALL` each (parallel).

- [ ] **Step 5: Run** `pnpm exec vitest run tests/ideas.test.ts` → PASS; `tests/token-store-bump.test.ts` still PASS.

- [ ] **Step 6: Commit** `git add lib/token-store.ts lib/ideas.ts tests/helpers/fake-kv.ts tests/ideas.test.ts && git commit -m "Add ideas KV module"`

### Task 2: Public API routes

**Files:**
- Create: `app/api/ideas/route.ts` (GET, POST)
- Create: `app/api/ideas/[id]/vote/route.ts` (POST)
- Test: `tests/ideas-api.test.ts`

**Interfaces:**
- Consumes: Task 1 `submit`, `listPublic`, `vote`, `ipHash`, `clean`; `bump`, `kvOn`.
- Produces (HTTP):
  - `GET /api/ideas` → 200 `{ open, covered }` (Idea without `status`), header `Cache-Control: public, s-maxage=60`; 503 `{ error: "unavailable" }` when `!kvOn`.
  - `POST /api/ideas` body `{ text, name?, website? }` → 200 `{ id }`; honeypot filled → 200 `{ id: "ok" }` without saving; 400 `{ error: "invalid" }`; 429 `{ error: "limit" }`; 503 `{ error: "full" | "unavailable" }`.
  - `POST /api/ideas/:id/vote` body `{ dir }` → 200 `{ up, down, mine }`; 400 bad dir; 404 notfound; 409 closed; 429 limit.
- IP from `x-forwarded-for` first entry, fallback `"unknown"`. Rate keys `ideas:rl:s:<hash>`, `ideas:rl:v:<hash>`.

- [ ] **Step 1: Failing tests** (mock `@/lib/token-store` with `fakeKv()`): honeypot not saved; 4th submit in an hour → 429; GET has no pending; 31st vote/min → 429; vote on deleted id → 404; `dir: 2` → 400; with `kvOn: false` GET → 503.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/ideas-api.test.ts` → FAIL.
- [ ] **Step 3: Implement both route files** (malformed JSON → 400).
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add ideas public API"`

### Task 3: Admin API

**Files:**
- Create: `app/api/ideas/admin/route.ts`
- Test: `tests/ideas-admin.test.ts`

**Interfaces:**
- Consumes: `listAdmin`, `moderate`.
- Produces: `GET` → 200 `{ pending, approved, covered }`; `POST { id, action, url? }` → 200 `{ ok: true }` / 400 `{ error: "badurl" | "badstate" | "invalid" }` / 404 notfound. Auth `Authorization: Bearer <IDEAS_ADMIN_KEY>` compared with `crypto.timingSafeEqual` on SHA-256 digests; wrong → 401; env unset or empty → 404 for every request. Response `Cache-Control: no-store`.

- [ ] **Step 1: Failing tests**: no env → 404 even with `Bearer ` empty; wrong key → 401; approve then public GET includes it; cover with `http://` → 400; delete → gone from admin lists.
- [ ] **Step 2: Run** `pnpm exec vitest run tests/ideas-admin.test.ts` → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `git commit -m "Add ideas admin API"`

### Task 4: Public board UI on /creators

**Files:**
- Create: `components/sections/ideas.tsx` (`export function Ideas()`, client)
- Modify: `components/sections/creators.tsx` (render `<Ideas />` after `</Tabs.Root>`)
- Modify: `.env.example` (`NEXT_PUBLIC_WEB3FORMS_IDEAS_KEY=`, `IDEAS_ADMIN_KEY=`)

**Interfaces:**
- Consumes: Task 2 HTTP API.
- Copy (exact): heading `What should I cover next?` (h2); line `Suggest a topic for a video or post. Ideas show up here after I review them.`; success `Thanks, your idea is in review. It shows up here once approved.`; empty `No ideas yet. Be the first.`; unavailable `Ideas board is unavailable right now.`; error `Could not load ideas.` + `Try again` button; 429 `Too many ideas from you. Try again in an hour.`; full `Inbox full, try again later.`; covered list heading `Already covered`, link text `Watch`.
- localStorage key `ideas:votes` = `Record<id, 1 | -1>`.

- [ ] **Step 1: Build form**: labelled textarea (live counter `n/280`), optional name input, honeypot input `name="website"` hidden with `className="hidden"` + `tabIndex={-1}` + `autoComplete="off"` + `aria-hidden`, submit with loading state; client-side length check mirrors server. On 200 and when `NEXT_PUBLIC_WEB3FORMS_IDEAS_KEY` is set, fire-and-forget POST to `https://api.web3forms.com/submit` with `access_key`, `subject: "New content idea"`, `idea`, `name`, `review: <origin>/creators/review`; errors ignored.
- [ ] **Step 2: Build list**: loading skeleton, empty, error+retry, unavailable states. Each open row: text, name (if any), up/down buttons (lucide `ChevronUp`/`ChevronDown`, `aria-label` `Upvote`/`Downvote`, `aria-pressed`, `min-h-11 min-w-11`, `focus-visible` ring), score number. Optimistic update, revert + message on non-OK. Covered list with `Check` icon + `Covered` text and `Watch` link (`rel="noopener"`, `target="_blank"`), hidden when empty.
- [ ] **Step 3: Verify** `pnpm exec tsc --noEmit` and `pnpm exec biome check` clean; `pnpm dev`, open `/creators` with KV env: submit an idea, approve it via curl to the admin API, vote up/down/remove, keyboard only, 200% zoom, mobile width 360px no horizontal scroll.
- [ ] **Step 4: Commit** `git commit -m "Add ideas board to /creators"`

### Task 5: Review page + privacy line

**Files:**
- Create: `app/creators/review/page.tsx` (server: `metadata = { robots: { index: false, follow: false } }`, renders `<Review />`)
- Create: `components/ideas-review.tsx` (`export function Review()`, client)
- Modify: `app/privacy/page.tsx` (one line near the IP paragraph)

**Interfaces:**
- Consumes: Task 3 admin API.
- sessionStorage key `ideas:admin`.
- Privacy copy (exact): `Content ideas you submit (text and optional name) are stored until I cover or delete them. Votes are stored against a hashed version of your IP, never the IP itself.`

- [ ] **Step 1: Build page**: password field + `Unlock` button; on 401 show `Wrong key.` and clear storage. Three lists (Pending, Open, Covered) with per-row buttons: Pending → `Approve`, `Delete`; Open → `Mark covered` (reveals URL input + `Save`), `Delete`; Covered → `Reopen`, `Delete`. `Delete` asks `confirm("Delete this idea?")`. Show server error text (`URL must start with https://`) inline. Not linked from nav or sitemap.
- [ ] **Step 2: Add privacy line.**
- [ ] **Step 3: Verify** tsc + biome clean; full vitest run all green; `pnpm dev`: unlock with `IDEAS_ADMIN_KEY`, approve, cover with link, reopen, delete; check `/creators/review` HTML has `noindex`.
- [ ] **Step 4: Commit** `git commit -m "Add ideas review page and privacy note"`, then `graphify update .`
