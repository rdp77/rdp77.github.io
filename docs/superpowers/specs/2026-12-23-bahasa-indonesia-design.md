# Desain: versi bahasa Indonesia

Status: disetujui pemilik situs pada 23 Desember 2026.

## Tujuan

Situs portfolio tersedia dalam bahasa Inggris (default) dan Indonesia. Versi Indonesia punya URL sendiri di bawah `/id`, sehingga bisa diindeks Google dan dibagikan langsung.

Alasan pemilik menambah bahasa Indonesia belum disebutkan. Pilihan `/id/` datang dari pemilik.

### Bukan tujuan

- Redirect otomatis berdasarkan bahasa browser atau lokasi.
- Bahasa ketiga, CMS, atau layanan terjemahan.
- Perubahan tampilan selain penambahan switcher.

### Dianggap gagal kalau

- URL Inggris yang sekarang berubah atau rusak.
- Halaman `/id` menampilkan campuran bahasa di luar daftar pengecualian.
- Halaman yang sekarang statis menjadi dinamis hanya karena bahasa.

## Pendekatan

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **`app/[lang]` + kamus TypeScript (dipilih)** | Satu set halaman, tanpa dependency, kunci yang hilang ketahuan saat type check | Plural dan format ditulis sendiri |
| `next-intl` | Plural dan format lengkap | Dependency baru untuk dua bahasa |
| Salin halaman ke `app/id/` | Cepat di awal | Setiap perubahan dikerjakan dua kali |

Pemilik menyetujui pilihan pertama.

## Keputusan pemilik

- Default bahasa Inggris.
- Versi Indonesia memakai `/id/...`.
- Resume Indonesia memakai shortlink yang sama ditambah `-id`.
- Switcher ada di navbar.

## URL

| Inggris | Indonesia |
|---|---|
| `/` | `/id` |
| `/about` | `/id/about` |
| `/projects` | `/id/projects` |
| `/creators` | `/id/creators` |
| `/contact` | `/id/contact` |
| `/resume` | `/id/resume` |
| `/resume/ats` | `/id/resume/ats` |
| `/privacy` | `/id/privacy` |
| `/terms` | `/id/terms` |

- Secara internal Inggris dirender lewat `lang = en`, tetapi URL publiknya tetap tanpa prefix.
- `/en` dan `/en/...` dialihkan permanen ke URL tanpa prefix, supaya tidak ada konten ganda.
- `/creators/review` tetap Inggris, noindex, dan tidak punya versi Indonesia. `/id/creators/review` menghasilkan 404. Switcher tidak tampil di sana.
- `/api/*`, `/monitoring` (tunnel Sentry), `/robots.txt`, `/sitemap.xml`, `/llms.txt`, manifest, gambar OG, dan file di `public/` tidak ikut routing bahasa.

## Switcher

```
Desktop  ◆ rdp77      About  Creators  ▪Dashboard  Projects  Contact │ EN / ID
Mobile   ◆ rdp77                                             EN / ID   ☰
```

- Dua link biasa, bukan tombol JavaScript. Tujuannya halaman yang sama dalam bahasa lain.
- Query dan hash tidak dibawa saat berganti bahasa.
- Bahasa aktif ditandai `aria-current="true"` dan garis bawah, bukan warna saja.
- Setiap link punya `hreflang`, `lang`, dan nama lengkap untuk screen reader ("English", "Bahasa Indonesia"). Nama itu tetap memuat teks yang terlihat, yaitu EN atau ID.
- Area sentuh minimal 44px, fokus keyboard terlihat, dan navbar tidak meluber di lebar 320px.
- Pilihan tidak disimpan di cookie atau localStorage. URL menentukan bahasa.
- Semua link internal di halaman `/id` tetap berada di `/id`.

## Yang diterjemahkan

- Navbar, footer, skip link, `aria-label`, alt text, halaman error, dan 404.
- Semua halaman publik, termasuk Privacy dan Terms.
- Dashboard: judul, label, status, keadaan kosong, memuat, dan error.
- Konten profil: tagline, cerita, deskripsi pengalaman, pendidikan, dan pencapaian.
- Deskripsi proyek dan label kategori. Filter tetap memakai nilai kategori asli.
- Form kontak dan ideas, termasuk pesan validasi dan error.
- Terminal: petunjuk, bantuan, dan label. Nama perintah seperti `/about` tetap sama.
- Format tanggal, angka, dan waktu relatif: `en-US` untuk Inggris, `id-ID` untuk Indonesia. Format `en-GB` di analytics versi Inggris tidak berubah.

### Tetap Inggris

- Nama orang, perusahaan, produk, proyek, sertifikat, teknologi, dan jabatan.
- Data dari luar: judul video, nama repo, lagu, dan ide kiriman pengunjung.
- `/creators/review`, `/llms.txt`, manifest, dan gambar OG.

Nada bahasa Indonesia: "aku" untuk pemilik dan "kamu" untuk pengunjung, kalimat pendek, tanpa terjemahan kaku. Privacy dan Terms memakai "saya" dan "Anda". Terjemahan tidak menambah klaim atau fakta baru.

## Resume

| Halaman | Sumber |
|---|---|
| `/resume` | `https://link.wreative.com/ravi` |
| `/resume/ats` | `https://link.wreative.com/ravi-ats` |
| `/id/resume` | `https://link.wreative.com/ravi-id` |
| `/id/resume/ats` | `https://link.wreative.com/ravi-ats-id` |

Pada 23 Desember 2026, kedua shortlink `-id` menjawab 200 tanpa redirect ke Drive. Karena itu:

- Kalau shortlink `-id` mengarah ke file Drive, tampilkan PDF Indonesia.
- Kalau tidak, tampilkan PDF Inggris dengan keterangan "Versi Indonesia belum tersedia. Ini versi Inggris." Tombol "Buka di tab baru" juga menuju PDF Inggris.
- Kalau keduanya gagal, tampilkan pesan gagal yang sekarang dalam bahasa Indonesia.
- Shortlink `-id` yang belum mengarah ke Drive adalah kondisi wajar dan tidak dilaporkan ke Sentry. Kegagalan jaringan dan kegagalan shortlink Inggris tetap dilaporkan.
- Pemeriksaan memakai cache pendek yang sudah ada, jadi PDF Indonesia muncul tanpa deploy ulang.

Pemilik perlu menyiapkan kedua shortlink dan membagikan filenya ke "Anyone with the link".

## Struktur kode

- Kamus Inggris menentukan tipe. Kamus Indonesia harus memenuhi tipe yang sama.
- Server Component membaca kamus di server. Client Component hanya menerima teks yang dibutuhkan, supaya dua kamus penuh tidak masuk bundle browser.
- `lib/profile.ts` dan `lib/projects/*` tetap menjadi sumber data Inggris. Terjemahan proyek dipasangkan dengan kunci stabil, dan terjemahan yang hilang menggagalkan type check atau test.
- API chat tetap memakai data Inggris dan menjawab sesuai bahasa pertanyaan. Kegagalannya (belum dikonfigurasi, dibatasi, tidak tersedia) mendapat kode error tambahan yang diterjemahkan terminal. Field `answer` tetap ada. API lain tetap mengembalikan kode error, lalu client yang menerjemahkan.
- Skema validasi dipakai bersama browser dan server. Aturannya tidak berubah, hanya pesannya mengikuti bahasa.

### Risiko teknis

- `usePathname` bisa berbeda antara prerender dan browser kalau URL Inggris di-rewrite. Bahasa harus datang dari parameter route, dan path dinormalkan sebelum dibandingkan.
- Root layout di `app/[lang]` membuat 404 global perlu penanganan khusus. Dokumentasi Next bawaan proyek menyebut `global-not-found`, yang masih eksperimental.
- WakaTime mengirim teks jadi seperti "3 hrs 12 mins". Dashboard Indonesia menampilkannya sebagai "3 jam 12 menit" dan menerjemahkan nama hari serta kategori. Data untuk chat tetap Inggris.
- `cacheComponents` aktif. Bahasa harus menjadi bagian dari input fungsi yang di-cache kalau hasilnya memuat teks.

## SEO

- `<html lang>` sesuai bahasa halaman.
- Canonical menunjuk ke halaman itu sendiri.
- `hreflang` `en`, `id`, dan `x-default` (ke Inggris) ada di setiap halaman yang punya pasangan.
- Judul, deskripsi, Open Graph locale (`en_US` atau `id_ID`), breadcrumb, dan `inLanguage` mengikuti bahasa.
- Sitemap memuat kedua versi beserta alternatifnya.

## Pengujian

1. Kedua kamus punya kunci yang sama, tanpa string kosong.
2. Helper path: `/`, `/id`, path bertingkat, dan path mirip seperti `/ideas` yang tidak boleh dianggap `/id`.
3. Resume: PDF Indonesia tersedia, fallback ke Inggris, dan keduanya gagal.
4. Validasi menghasilkan pesan sesuai bahasa.
5. Test yang ada, type check, dan `next build` lolos. `biome check` sudah gagal sebelum pekerjaan ini, jadi syaratnya tidak ada error baru. Error lama tidak ikut dirapikan.
6. Browser: semua URL dalam dua bahasa, tanpa hydration error, di lebar 320px, 768px, dan 1280px. Switcher juga diuji dengan keyboard.

## Privacy dan Terms

- Pemilik membaca terjemahan kedua halaman sebelum rilis. Tidak ada klausul tentang versi bahasa yang berlaku kecuali pemilik memintanya.
- Pemilik menyetujui perbaikan bagian AI chat di Privacy versi Inggris sebelum diterjemahkan. Isi yang benar menurut kode:
  - Pertanyaan dikirim ke gateway OmniRoute di `ai.wreative.id` kalau key-nya terpasang, dengan Groq langsung sebagai cadangan. OpenRouter dihapus dari teks.
  - Jawaban di-cache 1 sampai 10 menit di memori server dan di Redis/KV kalau KV dikonfigurasi.
  - Alamat IP dipakai sebagai kunci pembatas chat selama 60 detik.
  - Provider di belakang OmniRoute belum disebutkan pemilik. Teks tidak boleh menebaknya, dan pemilik mengisinya saat meninjau sebelum rilis.
  - Tanggal "Last updated" ikut diperbarui.

## Diserahkan ke pembuat

Mekanisme rewrite (`next.config.ts` atau `proxy.ts`), pembagian file kamus, bentuk context untuk Client Component, dan penanganan 404 global.
