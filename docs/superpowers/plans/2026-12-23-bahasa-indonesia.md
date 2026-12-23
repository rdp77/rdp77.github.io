# Bahasa Indonesia Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Situs tersedia dalam Inggris (default, URL tetap) dan Indonesia (`/id/...`), dengan switcher di navbar.

**Architecture:** Semua halaman pindah ke `app/[lang]`. Rewrite di `next.config.ts` memetakan URL tanpa prefix ke `/en/...`, sehingga tidak perlu `proxy.ts`. Server Component membaca bahasa lewat `next/root-params`. Client Component menerima teks lewat provider kecil (teks global) atau props (teks halaman).

**Tech Stack:** Next.js 16.5.3 (App Router, `cacheComponents`), React 19, TypeScript, Zod 4, Vitest 5, Biome. Tidak ada dependency baru.

**Spec:** `docs/superpowers/specs/2026-12-23-bahasa-indonesia-design.md`

## Global Constraints

- Baca dokumen terkait di `node_modules/next/dist/docs/` sebelum memakai API Next.
- URL Inggris tidak berubah. `/en` dan `/en/...` dialihkan permanen ke URL tanpa prefix.
- Tidak ada redirect berdasarkan bahasa browser, cookie, atau localStorage untuk bahasa.
- Teks Inggris tidak berubah, kecuali bagian AI chat dan tanggal di Privacy (Task 8).
- Tetap Inggris: nama orang, perusahaan, sekolah, produk, proyek, sertifikat, teknologi, jabatan, data dari luar, `/creators/review`, `/llms.txt`, manifest, dan gambar OG.
- Nada Indonesia: "aku" dan "kamu", kalimat pendek. Privacy dan Terms memakai "saya" dan "Anda". Tidak ada fakta baru dan tidak ada karakter em dash dalam teks baru.
- Format: `en-US` untuk Inggris, `id-ID` untuk Indonesia. Format lain yang sekarang dipakai versi Inggris tetap (`en-GB` di analytics, jam lokal, dan aktivitas WakaTime).
- Nilai kamus hanya string, array, atau objek, karena fungsi tidak bisa dikirim dari server ke client. Variabel ditulis `{nama}` dan diisi `fill()`.
- Halaman yang sekarang statis tetap statis di output `next build`.
- Baseline Biome: tiga error format di `components/dashboard/ip.tsx`, `components/ideas-review.tsx`, dan `components/sections/ideas.tsx`. Tidak boleh ada error baru, dan perapian file itu tidak ikut commit fitur.
- Kerjakan langsung di branch `v3` (keputusan pemilik). Jangan push. Akhiri pesan commit dengan `Co-Authored-By: Claude Code <noreply@anthropic.com>`.

Pemeriksaan standar, disebut **CHECK**, yang harus lolos sebelum setiap commit:

```bash
node_modules/.bin/vitest run && node_modules/.bin/tsc --noEmit && node_modules/.bin/biome check
```

Expected: semua test lolos, `tsc` tanpa output, dan Biome paling banyak melaporkan tiga error baseline.

## Review Focus

1. URL yang tidak ada (`/nope`, `/id/nope`, `/api/nope`) harus tetap berstatus 404, bukan 200. Dicek di Task 2.
2. `/ideas` atau `/identity` tidak boleh dibaca sebagai bahasa Indonesia. Test di Task 1.
3. Shortlink `-id` yang belum siap tidak boleh membuat halaman kosong atau membanjiri Sentry. Test di Task 5.
4. Teks WakaTime yang tidak dikenal, misalnya kategori baru, harus tampil apa adanya. Test di Task 6.
5. Data API gagal di `/id` harus menampilkan pesan Indonesia, bukan teks Inggris dari server. Test di Task 7.

## File Structure

| File | Tanggung jawab |
|---|---|
| `lib/i18n/config.ts` | Tipe `Lang`, helper path, rewrite, dan redirect. Aman untuk client |
| `lib/i18n/format.ts` | `fill`, locale Intl, serta terjemahan durasi, tanggal, dan kategori |
| `lib/i18n/dict/en.ts`, `id.ts` | Teks antarmuka. `en.ts` menentukan tipe `Dict` |
| `lib/i18n/content-id.ts` | Terjemahan isi `lib/profile.ts` dan `lib/projects/*` |
| `lib/i18n/content.ts` | Memilih konten sesuai bahasa |
| `lib/i18n/server.ts` | `getLang()` dan `getDict()` dari root params |
| `components/i18n-provider.tsx` | Context untuk teks global di client |
| `components/lang-switcher.tsx` | Link `EN / ID` |
| `app/[lang]/**` | Semua halaman, layout, template, error, dan 404 |

---

### Task 1: Helper bahasa dan path

**Files:**
- Create: `lib/i18n/config.ts`, `lib/i18n/format.ts`
- Test: `tests/i18n-config.test.ts`

**Interfaces:**
- Produces:
  - `langs = ["en", "id"] as const`, `type Lang`, `defaultLang: Lang`
  - `isLang(v: string | undefined): v is Lang`
  - `stripLang(path: string): string`
  - `langPath(lang: Lang, path: string): string`
  - `pathLang(path: string): Lang`
  - `PUBLIC_PATH: string`, sumber regex untuk path yang di-rewrite
  - `langRewrites`, `langRedirects`, array untuk `next.config.ts`
  - `fill(text: string, vars: Record<string, string | number>): string`
  - `intl: Record<Lang, "en-US" | "id-ID">`

- [ ] **Step 1: Tulis test yang gagal**

```ts
it.each([
  ["/", "/"], ["/en", "/"], ["/id", "/"], ["/en/about", "/about"],
  ["/id/resume/ats", "/resume/ats"], ["/ideas", "/ideas"], ["/identity", "/identity"],
])("stripLang %s", (a, b) => expect(stripLang(a)).toBe(b));

it.each([
  ["en", "/", "/"], ["id", "/", "/id"], ["en", "/about", "/about"], ["id", "/about", "/id/about"],
] as const)("langPath %s %s", (l, p, out) => expect(langPath(l, p)).toBe(out));

it("pathLang", () => {
  expect(pathLang("/id/about")).toBe("id");
  expect(pathLang("/ideas")).toBe("en");
});

it("only rewrites public pages", () => {
  const re = new RegExp(`^/${PUBLIC_PATH}$`);
  for (const p of ["/about", "/resume/ats", "/ideas", "/nope"]) expect(re.test(p)).toBe(true);
  for (const p of ["/id", "/id/about", "/en/about", "/api/ideas/1/vote", "/monitoring", "/_next/x"])
    expect(re.test(p)).toBe(false);
});

it("fill", () => {
  expect(fill("{n} dari {total}", { n: 1, total: 3 })).toBe("1 dari 3");
  expect(fill("{x}", {})).toBe("{x}");
});
```

- [ ] **Step 2:** Jalankan `node_modules/.bin/vitest run tests/i18n-config.test.ts`. Expected: FAIL karena modul belum ada.
- [ ] **Step 3: Implementasikan.** `PUBLIC_PATH` memakai negative lookahead untuk `en`, `id`, `api`, `monitoring`, dan `_next`, masing-masing diikuti `/` atau akhir string. `langRewrites` memetakan `/` ke `/en` dan `/:path(PUBLIC_PATH)` ke `/en/:path`. `langRedirects` memetakan `/en` ke `/` dan `/en/:path+` ke `/:path+`, keduanya `permanent: true`.
- [ ] **Step 4:** Jalankan CHECK. Expected: lolos.
- [ ] **Step 5:** Commit `Add locale path helpers`.

### Task 2: Routing `app/[lang]`

**Files:**
- Create: `lib/i18n/server.ts`, `app/[lang]/[...rest]/page.tsx`
- Move (`git mv`): `app/{layout,page,template,error,not-found}.tsx` dan folder `about`, `contact`, `creators`, `privacy`, `projects`, `resume`, `terms` ke `app/[lang]/`
- Tetap di `app/`: `api/`, `globals.css`, `global-error.tsx`, `opengraph-image.tsx`, `manifest.ts`, `robots.ts`, `sitemap.ts`, `llms.txt/`
- Modify: `next.config.ts`

**Interfaces:**
- Consumes: Task 1
- Produces: `getLang(): Promise<Lang>`, yang memanggil `notFound()` untuk nilai selain `en` dan `id`

- [ ] **Step 1:** Jalankan `node_modules/.bin/next build`, dan simpan tabel route sebagai pembanding statis atau dinamis.
- [ ] **Step 2:** Pindahkan file, pasang `langRewrites` dan `langRedirects`, dan tambahkan `generateStaticParams` di layout untuk `en` dan `id`. Set `<html lang>` dari `getLang()`.
- [ ] **Step 3:** `[...rest]/page.tsx` hanya memanggil `notFound()`, sehingga 404 memakai layout dan bahasa yang benar.
- [ ] **Step 4:** `/creators/review` memanggil `notFound()` kalau bahasanya `id`.
- [ ] **Step 5: Build dan cek status**

```bash
node_modules/.bin/next build && (node_modules/.bin/next start -p 3111 & echo $! > /tmp/i18n.pid; sleep 4
for p in / /about /resume/ats /creators/review /id /id/about /id/resume/ats /id/creators/review /en /en/about /nope /id/nope /api/nope /robots.txt /sitemap.xml /llms.txt /manifest.webmanifest /icon.svg; do
  curl -s -o /dev/null -w "$p %{http_code} %{redirect_url}\n" "localhost:3111$p"; done; kill "$(cat /tmp/i18n.pid)")
```

Expected: `/en` dan `/en/about` 308 ke `/` dan `/about`. `/id/creators/review`, `/nope`, `/id/nope`, dan `/api/nope` 404. Sisanya 200. Tabel route tidak punya halaman yang berubah menjadi dinamis.

- [ ] **Step 6:** Kalau salah satu URL tidak dikenal menjawab 200, hapus `[...rest]` dan pakai `app/global-not-found.tsx` dengan `experimental.globalNotFound`. File itu merender dokumen lengkap dengan teks 404 dalam dua bahasa. Ulangi Step 5.
- [ ] **Step 7:** Pastikan HTML `/about` dan `/id/about` masih punya `og:image`. Kalau hilang, pindahkan `opengraph-image.tsx` ke `app/[lang]/`.
- [ ] **Step 8:** Jalankan CHECK, lalu commit `Serve pages under a locale segment`.

### Task 3: Kamus, provider, navbar, dan switcher

**Files:**
- Create: `lib/i18n/dict/en.ts`, `lib/i18n/dict/id.ts`, `components/i18n-provider.tsx`, `components/lang-switcher.tsx`
- Modify: `lib/i18n/server.ts`, `app/[lang]/{layout,error,not-found}.tsx`, `app/global-error.tsx`, `components/nav.tsx`, `components/footer.tsx`, `components/email-link.tsx`, `components/ui/motion.tsx`
- Test: `tests/i18n-dict.test.ts`

**Interfaces:**
- Consumes: `stripLang`, `langPath`, `pathLang`, `intl`
- Produces:
  - `en` dengan namespace `global`, `home`, `about`, `projects`, `creators`, `contact`, `resume`, `validation`, dan `seo`. `global` berisi `nav`, `footer`, `error`, `notFound`, dan `terminal`
  - `type Dict`, bentuk `en` dengan semua literal dilebarkan menjadi `string`. `id` ditulis `const id: Dict`
  - `getDict(): Promise<Dict>`
  - `<I18nProvider lang={lang} t={dict.global}>` dan `useI18n(): { lang: Lang; t: Dict["global"] }`

Task berikutnya mengisi namespace miliknya di kedua kamus.

- [ ] **Step 1: Tulis test yang gagal**

```ts
const leaves = (o: unknown, p = ""): [string, unknown][] =>
  o && typeof o === "object"
    ? Object.entries(o).flatMap(([k, v]) => leaves(v, `${p}.${k}`))
    : [[p, o]];
const vars = (s: unknown) => (String(s).match(/\{\w+\}/g) ?? []).sort();

it("has the same keys and variables, and no empty text", () => {
  const a = leaves(en), b = new Map(leaves(id));
  expect([...b.keys()].sort()).toEqual(a.map(([k]) => k).sort());
  for (const [k, v] of a) {
    expect(String(b.get(k)).trim(), k).not.toBe("");
    expect(vars(b.get(k)), k).toEqual(vars(v));
  }
});
```

- [ ] **Step 2:** Jalankan test. Expected: FAIL karena kamus belum ada.
- [ ] **Step 3:** Buat kamus dan provider. Label navbar Indonesia: Tentang, Kreator, Dasbor, Proyek, Kontak. Skip link: "Langsung ke konten".
- [ ] **Step 4:** Buat `LangSwitcher`: dua `Link` ke `langPath(l, stripLang(usePathname()))`. Hasilnya sama di server (`/en/about`) dan browser (`/about`), sehingga tidak ada hydration mismatch. Setiap link punya `hrefLang`, `lang`, `aria-current` untuk bahasa aktif, `aria-label` "EN, English" atau "ID, Bahasa Indonesia", ukuran minimal `size-11`, dan garis bawah untuk yang aktif. Komponen mengembalikan `null` kalau path-nya `/creators/review`.
- [ ] **Step 5:** Pasang switcher setelah nav desktop dan sebelum tombol menu mobile. Render satu instance saja.
- [ ] **Step 6:** Nav memakai `stripLang` untuk menentukan menu aktif. Semua `href` internal di file task ini memakai `langPath`. `Counter` memakai `intl[lang]`. `global-error` berada di luar provider, jadi pakai `pathLang(usePathname())` dan teks lokal di file itu.
- [ ] **Step 7:** Jalankan CHECK, lalu buka `/about` dan `/id/about` di browser pada lebar 320px dan 1280px. Expected: navbar tidak meluber, switcher tetap di halaman yang sama, dan `document.documentElement.lang` berubah setelah klik.
- [ ] **Step 8:** Commit `Add dictionaries and language switcher`.

### Task 4: Konten profil, About, dan Projects

**Files:**
- Create: `lib/i18n/content-id.ts`, `lib/i18n/content.ts`
- Modify: `components/sections/{about,projects}.tsx`, `app/[lang]/projects/page.tsx`, `lib/i18n/format.ts`, kedua kamus
- Test: `tests/i18n-content.test.ts`

**Interfaces:**
- Consumes: `getLang`, `getDict`
- Produces:
  - `content(lang: Lang): { tagline: string; story: string[]; experience: typeof experience; education: typeof education; projects: Project[] }`
  - `contentId: { tagline: string; story: string[]; experience: Record<string, string>; education: Record<string, string>; projects: Record<string, string> }`, berisi deskripsi dengan kunci `company`, `school`, dan `name`
  - `localDate(text: string, lang: Lang): string`

- [ ] **Step 1: Tulis test yang gagal**

```ts
it("translates every described item, with no stale keys", () => {
  const keys = (xs: { description?: string }[], k: string) =>
    xs.filter((x) => x.description).map((x) => (x as Record<string, unknown>)[k]).sort();
  expect(Object.keys(contentId.projects).sort()).toEqual(keys(projects, "name"));
  expect(Object.keys(contentId.experience).sort()).toEqual(keys(experience, "company"));
  expect(Object.keys(contentId.education).sort()).toEqual(keys(education, "school"));
  expect(contentId.story).toHaveLength(story.length);
});
it("keeps names and categories", () => {
  expect(content("id").projects.map((p) => [p.name, p.category]))
    .toEqual(projects.map((p) => [p.name, p.category]));
  expect(content("en").projects).toEqual(projects);
});
it("localDate", () => {
  expect(localDate("2022 – Present", "id")).toBe("2022 – Sekarang");
  expect(localDate("Oct 2017", "id")).toBe("Okt 2017");
  expect(localDate("Oct 2017", "en")).toBe("Oct 2017");
});
```

- [ ] **Step 2:** Jalankan test. Expected: FAIL.
- [ ] **Step 3:** Tulis terjemahan dan `content()`. `localDate` mengganti May, Aug, Oct, Dec, dan Present menjadi Mei, Agu, Okt, Des, dan Sekarang.
- [ ] **Step 4:** Sambungkan About. Jenjang pendidikan ikut diterjemahkan di kamus `about`: Universitas, SMK, SMP, SD. Jabatan tetap Inggris. Alt foto menjadi "Photo of {name}" di Inggris dan "Foto {name}" di Indonesia.
- [ ] **Step 5:** Projects menerima `projects` dan `t` lewat props dari halaman. State filter memakai nilai kategori asli, dan hanya labelnya yang diterjemahkan.
- [ ] **Step 6:** Jalankan CHECK, lalu commit `Translate about and projects`.

### Task 5: Resume Indonesia

**Files:**
- Modify: `lib/profile.ts:6-17`, `lib/data/resume.ts`, `components/sections/resume.tsx`, `app/[lang]/resume/page.tsx`, `app/[lang]/resume/ats/page.tsx`, kedua kamus
- Test: `tests/resume.test.ts`

**Interfaces:**
- Produces:
  - `getResumeEmbed(shortlink: string, optional?: boolean): Promise<string | null>`
  - `getResume(version: ResumeVersion, lang: Lang): Promise<{ embed: string | null; source: string; fallback: boolean }>`
  - `resumes[version].sourceId`: `https://link.wreative.com/ravi-id` dan `https://link.wreative.com/ravi-ats-id`

- [ ] **Step 1: Tulis test yang gagal.** Mock `fetch` menjawab berdasarkan URL.

| Kondisi | Hasil `getResume("ats", "id")` | `reportError` |
|---|---|---|
| `-id` menuju Drive `idfile` | embed `.../idfile/preview`, source `ravi-ats-id`, `fallback: false` | 0 kali |
| `-id` 200 tanpa Location, Inggris menuju `enfile` | embed `.../enfile/preview`, source `ravi-ats`, `fallback: true` | 0 kali |
| `-id` gagal jaringan, Inggris menuju `enfile` | sama seperti baris kedua | 1 kali |
| `-id` tanpa Location, Inggris tanpa Location | `embed: null`, source `ravi-ats`, `fallback: true` | 1 kali |

Tambahkan juga: `getResume("designed", "en")` tidak pernah memanggil URL `-id`.

- [ ] **Step 2:** Jalankan `node_modules/.bin/vitest run tests/resume.test.ts`. Expected: test baru FAIL, test lama PASS.
- [ ] **Step 3:** Implementasikan. `optional` hanya meredam laporan "tidak ada file Drive", bukan kegagalan jaringan. `getResume` tidak punya cache sendiri.
- [ ] **Step 4:** Tampilkan "Versi Indonesia belum tersedia. Ini versi Inggris." dengan `role="status"` kalau `fallback && embed`. Kalau `embed` null, hanya pesan gagal yang tampil.
- [ ] **Step 5:** Jalankan CHECK, lalu commit `Add Indonesian resume with English fallback`.

### Task 6: Dashboard

**Files:**
- Modify: `components/sections/hero.tsx`, semua file di `components/dashboard/`, `components/ui/heatmap.tsx`, `components/ui/primitives.tsx`, `lib/i18n/format.ts`, kedua kamus
- Test: `tests/i18n-format.test.ts`

**Interfaces:**
- Consumes: `getLang`, `getDict`, `content(lang).tagline`, `intl`, `localDate`
- Produces:
  - `localDuration(text: string, lang: Lang): string`
  - `localTerm(text: string, lang: Lang): string` untuk nama hari dan kategori WakaTime
  - `localCount(label: string, lang: Lang): string` untuk label heatmap

- [ ] **Step 1: Tulis test yang gagal**

```ts
it.each([
  ["3 hrs 12 mins", "3 jam 12 menit"], ["1 hr 1 min", "1 jam 1 menit"],
  ["1,234 hrs 5 mins", "1.234 jam 5 menit"], ["45 secs", "45 detik"], ["—", "—"],
])("localDuration %s", (a, b) => {
  expect(localDuration(a, "id")).toBe(b);
  expect(localDuration(a, "en")).toBe(a);
});
it("localTerm falls back to the source text", () => {
  expect(localTerm("Mon", "id")).toBe("Sen");
  expect(localTerm("Debugging", "id")).toBe("Debugging");
  expect(localTerm("Brand New Category", "id")).toBe("Brand New Category");
});
it("localCount", () => {
  expect(localCount("3 contributions · 2026-12-01", "id")).toBe("3 kontribusi · 2026-12-01");
  expect(localCount("1 tx · 2026-12-01", "id")).toBe("1 transaksi · 2026-12-01");
  expect(localCount("", "id")).toBe("");
});
```

- [ ] **Step 2:** Jalankan test. Expected: FAIL.
- [ ] **Step 3:** Implementasikan. Lapisan `lib/data/*` tidak berubah, karena chat memakai data yang sama dalam bahasa Inggris.
- [ ] **Step 4:** Terjemahkan setiap teks, `aria-label`, keadaan kosong, memuat, dan error di hero dan delapan widget. Widget server memakai `getDict()`. Widget client (`spotify`, `presence`, `activity`, `ip`) menerima `t` lewat props. Tab aktivitas punya teks kosong sendiri per tab, bukan hasil `toLowerCase()`.
- [ ] **Step 5:** Ganti locale yang dikunci dengan `intl[lang]`. Nama negara memakai `Intl.DisplayNames(lang)`. `lastActivity` memakai `localDate`. Peran "Primary" dan "Fallback" di status diterjemahkan menjadi "Utama" dan "Cadangan".
- [ ] **Step 6:** Jalankan CHECK, lalu buka `/` dan `/id`. Expected: tidak ada label Inggris di `/id` di luar daftar pengecualian.
- [ ] **Step 7:** Commit `Translate dashboard`.

### Task 7: Form, Creators, dan terminal

**Files:**
- Modify: `lib/validation.ts`, `lib/contact.ts`, `components/sections/{contact,creators,ideas}.tsx`, `components/{contact-aside,ideas-review}.tsx`, `components/terminal/{commands.ts,blocks.tsx,panel.tsx,terminal.tsx}`, `app/api/chat/route.ts`, `app/[lang]/{contact,creators}/page.tsx`, kedua kamus
- Test: `tests/i18n-errors.test.ts`, `tests/chat-route-groq-413.test.ts`

**Interfaces:**
- Consumes: `useI18n`, `content`, `langPath`, `fill`, `intl`
- Produces:
  - `type ValidationCode = "ideaText" | "ideaName" | "adminKey" | "name" | "email" | "subject" | "message" | "captcha" | "send" | "tooMany"`
  - `Dict["validation"]: Record<ValidationCode, string>`
  - `fieldErrors(error: z.ZodError): Record<string, ValidationCode>`. Skema Zod menyimpan kode sebagai `message`
  - Respons gagal `/api/chat`: `{ answer: string; code: "unconfigured" | "limited" | "busy" | "unavailable" }`

- [ ] **Step 1: Tulis test yang gagal**

```ts
it("returns codes, not prose", async () => {
  const empty = await validateContact(() => "", true);
  expect(empty).toEqual({
    name: "name", email: "email", subject: "subject", message: "message", captcha: "captcha",
  });
});
it("maps a rate limit and an outage", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ success: false }, { status: 429 })));
  await expect(submitContact(new FormData(), "k")).rejects.toThrow("tooMany");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
  await expect(submitContact(new FormData(), "k")).rejects.toThrow("send");
});
```

Di test chat yang ada, tambahkan bahwa provider 429 menghasilkan status 429 dengan `code: "busy"` dan `answer` Inggris yang sama seperti sekarang.

- [ ] **Step 2:** Jalankan kedua test. Expected: assertion baru FAIL.
- [ ] **Step 3:** Pindahkan teks Inggris yang sekarang ke `en.validation` tanpa mengubah isinya, lalu tulis padanan Indonesianya. Batas panjang dan regex tidak berubah.
- [ ] **Step 4:** Kirim `t.contact`, `t.creators`, dan `t.validation` lewat props dari halaman. `/creators/review` selalu memakai kamus Inggris.
- [ ] **Step 5:** Tambahkan `code` ke empat respons gagal di chat. Terminal menampilkan `t.terminal.chat[code]` kalau ada kode, dan `answer` kalau tidak ada.
- [ ] **Step 6:** Terjemahkan petunjuk terminal. Nama perintah tidak berubah. `commands` menyimpan nama dan blok, sedangkan petunjuknya diambil dari `t.terminal.hints[name]`. Terjemahan proyek dan profil untuk terminal berada di chunk panel yang dimuat saat terminal dibuka.
- [ ] **Step 7:** Jalankan CHECK. Di `/id/contact`, kirim form kosong. Expected: pesan Indonesia di setiap field dan fokus pindah seperti versi Inggris.
- [ ] **Step 8:** Commit `Translate forms, creators and terminal`.

### Task 8: Privacy dan Terms

**Files:**
- Create: `components/legal/{privacy-en,privacy-id,terms-en,terms-id}.tsx`
- Modify: `app/[lang]/privacy/page.tsx`, `app/[lang]/terms/page.tsx`

**Interfaces:**
- Consumes: `getLang`
- Produces: komponen `PrivacyEn`, `PrivacyId`, `TermsEn`, `TermsId`, tanpa props

- [ ] **Step 1:** Pindahkan isi Inggris ke komponennya. Ganti isi bagian "AI chat" menjadi:

> Questions you type into the chat or terminal assistant are sent to an AI gateway I run (OmniRoute, at ai.wreative.id), which passes them to an AI model provider. If the gateway is unavailable, they are sent to Groq instead. Do not enter personal or sensitive information. I do not keep a history of your messages. Answers are cached for up to 10 minutes, in server memory and in a hosted database, under a hash of the question. To limit abuse, your IP address is used as a counter key for 60 seconds. Answers may be inaccurate.

- [ ] **Step 2:** Hapus "OpenRouter" dari daftar pihak ketiga dan ubah tanggal menjadi 23 December 2026.
- [ ] **Step 3:** Commit terpisah: `Correct AI chat details in privacy policy`.
- [ ] **Step 4:** Terjemahkan kedua halaman per paragraf tanpa menambah atau menghapus isi. Tanggal: 23 Desember 2026.
- [ ] **Step 5:** Pastikan `grep -rn OpenRouter app components` tidak menghasilkan apa pun. Jalankan CHECK, lalu commit `Translate privacy and terms`.

### Task 9: SEO

**Files:**
- Modify: `lib/seo.tsx`, `app/sitemap.ts`, `app/[lang]/layout.tsx`, semua `page.tsx` publik, kedua kamus (`seo`)
- Test: `tests/i18n-seo.test.ts`

**Interfaces:**
- Produces:
  - `pageMeta(lang: Lang, title: string, description: string, path: string): Metadata`
  - `alternates(lang: Lang, path: string): Metadata["alternates"]`
  - `siteMetadata(lang)`, `siteGraph(lang)`, `profilePage(lang)`, `projectsList(lang)`, `contactPage(lang)`, dan `breadcrumb(lang, ...items)`

- [ ] **Step 1: Tulis test yang gagal**

```ts
it("points each page at itself and its pair", () => {
  expect(alternates("id", "/about")).toEqual({
    canonical: "/id/about",
    languages: { en: "/about", id: "/id/about", "x-default": "/about" },
  });
  expect(alternates("en", "/")).toEqual({
    canonical: "/", languages: { en: "/", id: "/id", "x-default": "/" },
  });
  expect(pageMeta("id", "Tentang", "d", "/about").openGraph).toMatchObject({ locale: "id_ID" });
});
it("lists both languages in the sitemap", () => {
  const urls = sitemap().map((e) => new URL(e.url).pathname);
  expect(urls).toHaveLength(18);
  expect(urls).toContain("/id/resume/ats");
  expect(urls.some((u) => u.includes("review"))).toBe(false);
  expect(sitemap()[0].alternates?.languages).toHaveProperty("id");
});
```

- [ ] **Step 2:** Jalankan test. Expected: FAIL.
- [ ] **Step 3:** Implementasikan. Halaman memakai `generateMetadata`. URL dan `inLanguage` di JSON-LD mengikuti bahasa, sedangkan `@id` person dan website tetap sama. `/creators/review` tidak punya alternates.
- [ ] **Step 4:** Jalankan CHECK, lalu commit `Add localized metadata and sitemap`.

### Task 10: Verifikasi akhir

- [ ] **Step 1:** Jalankan CHECK dan ulangi build serta cek status dari Task 2 Step 5. Expected: hasil sama, dan tidak ada halaman yang menjadi dinamis dibanding baseline.
- [ ] **Step 2:** Di build produksi, buka sembilan URL dalam dua bahasa pada lebar 320px, 768px, dan 1280px. Expected: tidak ada hydration error di console, tidak ada scroll horizontal, dan `html lang`, canonical, serta `hreflang` benar.
- [ ] **Step 3:** Di `/id`, klik semua link internal. Expected: semua tujuan tetap di `/id`.
- [ ] **Step 4:** Uji switcher dengan Tab dan Enter. Uji juga saat menu mobile terbuka dan setelah tombol Back.
- [ ] **Step 5:** Cari sisa teks Inggris di HTML `/id/*` dan bandingkan dengan daftar pengecualian.
- [ ] **Step 6:** Jalankan `graphify update .`.
- [ ] **Step 7:** Serahkan ke pemilik: tinjau Privacy dan Terms Indonesia, isi nama provider di belakang OmniRoute, dan aktifkan shortlink `ravi-id` serta `ravi-ats-id`.
