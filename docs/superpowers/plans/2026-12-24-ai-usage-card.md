# Kartu Pemakaian AI Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Menampilkan pemakaian token AI dan estimasi biayanya di dashboard, dari catatan OmniRoute di laptop.

**Architecture:** Skrip Node di laptop meringkas `usage_history` per hari dan per model, menghitung biaya dari models.dev, lalu menulis satu JSON ke KV. Server component membaca JSON itu dan merender heatmap serta tabel, dengan tab Token/Biaya.

**Tech Stack:** Next.js 16.5.3, React, Radix Tabs, Vitest, Node 24 (`node:sqlite`), Upstash Redis REST, systemd user timer.

**Spec:** `docs/superpowers/specs/2026-12-24-ai-usage-card-design.md`

## Global Constraints

- Tanpa dependensi baru.
- SQLite dibuka read-only. Kolom yang boleh dibaca hanya `timestamp`, `model`, dan kolom `tokens_*`, dengan filter `success = 1`.
- Yang dikirim ke KV hanya field `Payload` di Task 1. Nama gateway, akun, dan API key tidak pernah ikut.
- Token = `tokens_input + tokens_output`. Hari memakai WIB (UTC+7).
- Biaya selalu berlabel "setara harga API" (EN: "at API prices"), dengan keterangan bahwa itu bukan tagihan sebenarnya.
- Semua teks ada di `lib/i18n/dict/en.ts` dan `id.ts`. Angka diformat dengan `intl[lang]`.
- Baca panduan terkait di `node_modules/next/dist/docs/` sebelum menulis kode Next.js.
- Cek tiap task: `node_modules/.bin/vitest run && node_modules/.bin/tsc --noEmit && node_modules/.bin/biome check`

## Review Focus

1. Cache lebih besar daripada input (terjadi di 3.292 baris): biaya tidak boleh negatif. (Task 1)
2. Alias pribadi seperti `daily` atau `hermes`: namanya tidak boleh tampil di situs. (Task 1)
3. Daftar harga atau KV gagal saat sinkronisasi: data lama tetap ada dan proses keluar dengan kode bukan nol. (Task 2)
4. JSON di KV rusak atau versinya lain: kartu memakai data contoh, halaman tidak error. (Task 3)
5. Laptop mati berhari-hari: hari yang kosong tampil sebagai nol dan waktu pembaruan tetap terlihat. (Task 3)

---

### Task 1: Hitungan ringkasan dan biaya

**Files:**
- Create: `scripts/lib/ai-usage.mjs`
- Test: `tests/ai-usage-summary.test.ts`

**Interfaces:**
- Produces:
  - `summarize(rows: Iterable<Row>, prices: ModelsDev, now: Date): Payload`
  - `Row = { timestamp: string; model: string; tokens_input, tokens_output, tokens_cache_read, tokens_cache_creation: number | null }`
  - `Payload = { v: 1; updatedAt: string; since: string; days: [date: string, tokens: number, cost: number][]; models: { maker: string; model: string; tokens: number; cost: number | null; calls: number }[] }`
  - `since` adalah hari WIB pertama (`YYYY-MM-DD`), `days` terurut naik, `models` terurut dari token terbesar.

**Aturan nama:** ambil bagian setelah `/` terakhir, jadikan huruf kecil, buang akhiran tanggal `-\d{8}`, dan khusus `claude-*` ganti `.` dengan `-`. Pembuat ditentukan dari awalan:

| Awalan | Pembuat | Provider di models.dev |
|---|---|---|
| `claude` | Anthropic | `anthropic` |
| `gpt` | OpenAI | `openai` |
| `gemini`, `gemma` | Google | `google` |
| `deepseek` | DeepSeek | `deepseek` |
| `glm` | Z.ai | `zai` |
| `minimax` | MiniMax | `minimax` |
| `mimo` | Xiaomi | `xiaomi` |
| `qwen` | Alibaba | `alibaba` |
| `kimi` | Moonshot AI | `moonshotai` |
| `grok` | xAI | `xai` |
| `hy3` | Tencent | - |
| `longcat` | Meituan | - |

Selain itu, `maker` dan `model` keduanya `"other"` dan biayanya `null`.

**Aturan biaya per panggilan:** cari harga di provider pembuatnya, lalu di `openrouter`, dengan nama yang dinormalkan sama dan `.` disamakan dengan `-`. Pakai tier `context` terbesar yang `size`-nya di bawah `tokens_input`; tanpa tier yang cocok, pakai harga dasar. Input baru = `input - cache_read - cache_creation`, atau `input` jika hasilnya negatif, karena baris itu mencatat cache di luar input. Harga cache yang tidak ada memakai harga input. Satuan harga adalah USD per 1 juta token.

- [ ] **Step 1: Tulis tes yang gagal** dengan harga buatan: `claude-x` input 4, output 20, cache_read 0.2, cache_write 5, serta tier `size: 100000` input 8, output 40, cache_read 0.4, cache_write 10.

```ts
const M = 1e6;

it("does not count cache twice", () => {
  // input 50_000 (40_000 read, 5_000 write), output 1_000
  // tokens 51_000; cost (5_000*4 + 1_000*20 + 40_000*0.2 + 5_000*5) / M = 0.073
});
it("uses the tier price above its context size", () => {
  // input 200_000 tanpa cache, output 0 -> 1.6
});
it("never goes negative when cache is recorded outside input", () => {
  // input 1_000, read 9_000, output 0 -> tokens 1_000, cost (1_000*4 + 9_000*0.2) / M = 0.0058
});
it("puts 17:00Z on the next WIB day", () => {
  // "2026-12-23T16:59:59Z" -> 2026-12-23; "2026-12-23T17:00:00Z" -> 2026-12-24
});
it("merges gateway prefixes, date suffixes and dots", () => {
  // "a/claude-x-4.5", "claude-x-4-5-20251001" -> satu baris "claude-x-4-5", calls 2
});
it("keeps tokens but no cost for a known maker without a price", () => {
  // "gemma4:31b" -> maker "Google", cost null, biaya harian 0
});
it("hides private aliases", () => {
  // "hermes", "daily", "openrouter/free" -> satu baris maker "other", model "other", cost null
});
it("sends only the allowed fields", () => {
  // baris diberi api_key_name, account_label, provider = "SECRET"
  // JSON.stringify(payload) tidak memuat "SECRET"
  // Object.keys(payload) = v, updatedAt, since, days, models
});
it("treats null token columns as zero", () => {
  // input 1_000, kolom lain null -> tokens 1_000, cost 0.004
});
```

Ganti tiap komentar dengan `expect` untuk nilai yang tertulis, dengan `toBeCloseTo` untuk biaya.

- [ ] **Step 2:** Jalankan `node_modules/.bin/vitest run tests/ai-usage-summary.test.ts`. Expected: FAIL karena modul belum ada.
- [ ] **Step 3:** Implementasikan `summarize` di `scripts/lib/ai-usage.mjs`, dengan tipe JSDoc sesuai Interfaces.
- [ ] **Step 4:** Jalankan cek task. Expected: semua PASS.
- [ ] **Step 5:** Commit spec, plan, modul, dan tes: `Add AI usage summary and cost math`

### Task 2: Skrip sinkronisasi

**Files:**
- Create: `scripts/ai-usage-sync.mjs`
- Modify: `.env.example` (komentar di atas `KV_REST_API_URL`: juga dipakai skrip ini di laptop)
- Test: `tests/ai-usage-sync.test.ts`

**Interfaces:**
- Consumes: `summarize` dari Task 1.
- Produces: `sync({ dbPath, kvUrl, kvToken, dryRun, now }): Promise<Payload>`, dan key KV `usage:ai` berisi `JSON.stringify(Payload)`.
- CLI: `node --env-file-if-exists=.env scripts/ai-usage-sync.mjs [--dry-run]`. `OMNIROUTE_DB` opsional, default `~/.omniroute/storage.sqlite`.

- [ ] **Step 1: Tulis tes yang gagal.** Buat SQLite sementara dengan `node:sqlite` dan stub `fetch`.

```ts
it("writes the summary to KV", async () => {
  // dua baris sukses dan satu gagal; calls total = 2
  // request terakhir: POST ke kvUrl, header Authorization `Bearer t`
  // body = ["SET", "usage:ai", JSON.stringify(payload)]
});
it("does not touch KV when the price list fails", async () => {
  // models.dev membalas 500 -> sync reject, tidak ada request ke kvUrl
});
it("does not touch KV when there is no usage", async () => {
  // tabel kosong -> sync reject, tidak ada request ke kvUrl
});
it("rejects when KV answers with an error", async () => {
  // KV 200 dengan { error: "WRONGPASS" } dan KV 500 -> keduanya reject
});
it("does not write or need KV settings in a dry run", async () => {
  // dryRun tanpa kvUrl -> resolve dengan payload, hanya models.dev yang dipanggil
});
```

- [ ] **Step 2:** Jalankan `node_modules/.bin/vitest run tests/ai-usage-sync.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementasikan. Buka database dengan `new DatabaseSync(dbPath, { readOnly: true })` dan baca barisnya dengan `iterate()`. Harga dari `https://models.dev/api.json`, tiap fetch dibatasi 30 detik. CLI hanya berjalan jika file dieksekusi langsung, dan saat gagal mencetak `err.message` lalu keluar dengan kode 1. Token KV tidak pernah dicetak.
- [ ] **Step 4:** Jalankan cek task. Expected: semua PASS.
- [ ] **Step 5:** Jalankan dengan `--dry-run` pada database asli. Expected: `since` 2026-07-24, total di atas 7,1 miliar token, biaya di kisaran $5.100 atau lebih, dan tidak ada nama alias, akun, atau gateway di output.
- [ ] **Step 6:** Commit: `Add AI usage sync script`

### Task 3: Pembaca data

**Files:**
- Create: `lib/data/ai-usage.ts`, `lib/data/samples/ai-usage.ts`
- Test: `tests/ai-usage-data.test.ts`

**Interfaces:**
- Consumes: `Payload` dari Task 1, `tokens.get` dari `lib/token-store.ts`, `HEATMAP_WEEKS` dan `MS_PER_DAY` dari `lib/constants.ts`.
- Produces:
  - `getAiUsage(): Promise<Widget<AiUsage>>`
  - `buildUsage(p: Payload, now: Date): AiUsage`
  - `Day = { date: string; tokens: number; cost: number; tokenLevel: number; costLevel: number }`; level -1 untuk slot setelah hari ini
  - `Line = { name: string; tokens: number; cost: number | null; calls: number }`
  - `AiUsage = { tokens: number; cost: number; calls: number; since: string; updatedAt: string; weeks: Day[][]; groups: (Line & { models: Line[] })[]; rest: Line | null }`

**Aturan:** kolom heatmap dimulai hari Minggu dan berakhir pada hari ini dalam WIB, sebanyak `HEATMAP_WEEKS + 1`. Level 0 untuk nol; level 1-4 mengikuti kuartil hari yang tidak nol, dihitung terpisah untuk token dan biaya. Sepuluh model dengan token terbesar selain `other` tampil di bawah pembuatnya. Total grup hanya menjumlahkan model yang tampil, dan semua sisanya masuk `rest`, sehingga jumlah grup dan `rest` sama dengan total. Biaya gabungan `null` hanya jika semua anggotanya `null`.

- [ ] **Step 1: Tulis tes yang gagal.**

```ts
it("keeps ten models and puts everything else in rest", () => {
  // 12 model bernama + "other": 10 tampil, rest = 2 model + other
  // jumlah tokens, cost, calls dari groups dan rest = total
});
it("ends the grid on today in WIB and fills missing days with zero", () => {
  // now = 2026-12-24T18:00:00Z -> hari terakhir 2026-12-25; data terakhir 2026-12-20
  // 2026-12-21 sampai 2026-12-25: tokens 0, tokenLevel 0
});
it("spreads levels by quartile", () => {
  // hari 1, 10, 100, 1000 token -> level 1, 2, 3, 4
});
it("falls back to the sample when KV is empty, broken or another version", async () => {
  // tokens.get -> null, "{", '{"v":2}' ; semuanya sample: true
});
it("reads the stored payload", async () => {
  // tokens.get("usage:ai") -> payload valid ; sample: false
});
```

Mock `next/cache` dan `@/lib/token-store` dengan `vi.mock`.

- [ ] **Step 2:** Jalankan `node_modules/.bin/vitest run tests/ai-usage-data.test.ts`. Expected: FAIL.
- [ ] **Step 3:** Implementasikan. `getAiUsage` memakai `"use cache"` dan `cacheLife("hours")`. JSON yang rusak dilaporkan dengan `reportError("ai-usage", err)`; KV kosong tidak dilaporkan. Data contoh adalah `Payload` buatan yang dilewatkan ke `buildUsage`.
- [ ] **Step 4:** Jalankan cek task. Expected: semua PASS.
- [ ] **Step 5:** Commit: `Read AI usage for the dashboard`

### Task 4: Kartu di dashboard

**Files:**
- Create: `components/dashboard/ai-usage.tsx` (server), `components/dashboard/ai-usage-tabs.tsx` (client)
- Modify: `components/dashboard/index.tsx` (setelah `<GithubCard />`), `lib/i18n/dict/en.ts`, `lib/i18n/dict/id.ts`
- Test: `tests/i18n-dict.test.ts` yang sudah ada

**Interfaces:**
- Consumes: `getAiUsage`, `Heatmap`, `Card`, `Bar`, `TabList`, `TabTrigger`.
- Produces: `AiUsageCard()`; `UsageTabs({ label, tabs }: { label: string; tabs: { id: string; name: string; panel: React.ReactNode }[] })`, dengan tab pertama aktif.

**Teks `home.aiUsage`:**

| Key | EN | ID |
|---|---|---|
| `title` | AI usage | Pemakaian AI |
| `view` | Show by | Tampilkan menurut |
| `tokens` | Tokens | Token |
| `cost` | Cost | Biaya |
| `calls` | Calls | Panggilan |
| `model` | Model | Model |
| `summary` | {tokens} tokens · ≈ {cost} at API prices · since {date} | {tokens} token · ≈ {cost} setara harga API · sejak {date} |
| `note` | Cost is an estimate from public API prices, not what I paid. Models without a public price are left out of it. | Biaya adalah estimasi dari harga API publik, bukan yang benar-benar saya bayar. Model tanpa harga publik tidak ikut dihitung. |
| `dayTokens` | {n} tokens · {date} | {n} token · {date} |
| `dayCost` | ≈ {n} · {date} | ≈ {n} · {date} |
| `heatTokens` | Tokens per day, last year | Token per hari, setahun terakhir |
| `heatCost` | Estimated cost per day, last year | Estimasi biaya per hari, setahun terakhir |
| `rest` | Other | Lainnya |
| `updated` | Updated {date} | Diperbarui {date} |

- [ ] **Step 1:** Tambahkan teks di `en.ts` saja, lalu jalankan `node_modules/.bin/vitest run tests/i18n-dict.test.ts`. Expected: FAIL karena key ID belum ada. Tambahkan `id.ts`. Expected: PASS.
- [ ] **Step 2:** Buat `UsageTabs` dengan `Tabs` dari `radix-ui`, mengikuti `components/dashboard/activity.tsx`.
- [ ] **Step 3:** Buat `AiUsageCard`: `Card` dengan `className="md:col-span-3"` dan label contoh seperti kartu GitHub, lalu ringkasan, tab Token dan Biaya, keterangan, dan waktu pembaruan dalam WIB. Tiap panel berisi `Heatmap` dan `<table>` dengan header kolom. Panjang bar relatif terhadap grup terbesar menurut mode aktif; `null` tampil "—" tanpa bar. Token dan panggilan memakai `notation: "compact"`; biaya memakai USD tanpa desimal, atau dua desimal jika di bawah $10. Kolom Panggilan memakai `max-sm:hidden`.
- [ ] **Step 4:** Pasang di `index.tsx`. Jalankan cek task dan `node_modules/.bin/next build`. Expected: semua PASS dan build selesai tanpa error prerender.
- [ ] **Step 5:** Cek di browser `/` dan `/id` pada 320px dan 1280px: label data contoh terlihat, tab bisa dipindah dengan mouse dan tombol panah, tidak ada scroll horizontal, tidak ada error konsol.
- [ ] **Step 6:** Commit: `Show AI usage on the dashboard`

### Task 5: Jadwal tiap jam

Butuh `KV_REST_API_URL` dan `KV_REST_API_TOKEN` di `.env` laptop, diisi oleh pemilik situs. Tanpa itu, kerjakan sampai Step 2 lalu berhenti dan laporkan.

**Files:**
- Create: `scripts/systemd/ai-usage-sync.service`, `scripts/systemd/ai-usage-sync.timer`
- Modify: `README.md` (cara memasang dan mengecek timer)

- [ ] **Step 1:** Tulis service `Type=oneshot` dengan `WorkingDirectory=%h/Projects/Website/rdp77.github.io`, yang menjalankan perintah CLI Task 2 dengan path absolut Node 24. Tulis timer `OnCalendar=hourly`, `Persistent=true`, `RandomizedDelaySec=300`, `WantedBy=timers.target`.
- [ ] **Step 2:** Jalankan `systemd-analyze --user verify scripts/systemd/ai-usage-sync.*`. Expected: tanpa error untuk kedua unit. Commit: `Add hourly AI usage sync timer`
- [ ] **Step 3:** Jalankan sinkronisasi sekali secara manual. Expected: exit 0.
- [ ] **Step 4:** Salin unit ke `~/.config/systemd/user/`, lalu `systemctl --user daemon-reload && systemctl --user enable --now ai-usage-sync.timer && systemctl --user start ai-usage-sync.service`. Expected: `systemctl --user show -p Result ai-usage-sync.service` berisi `Result=success`.
- [ ] **Step 5:** Buka dashboard lokal dengan KV aktif. Expected: label data contoh hilang dan totalnya sama dengan output `--dry-run` terbaru.
