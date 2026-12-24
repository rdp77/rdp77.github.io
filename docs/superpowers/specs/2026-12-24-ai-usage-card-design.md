# Kartu "Pemakaian AI" di dashboard

Status: disetujui 24 Des 2026, sumber data diganti 25 Des 2026

> **Perubahan 25 Des 2026.** Atas permintaan pemilik situs, data dibaca dari profil publik Tokscale
> (`https://tokscale.ai/api/users/rdp77`) sekitar tiap 6 jam. Skrip sinkronisasi, timer, dan KV di bawah
> tidak dipakai lagi dan sudah dihapus. Kolom Panggilan juga dihapus. Ditambah: hari aktif, streak
> terpanjang, hari tersibuk, dan porsi token per aplikasi; daftar model menjadi lima teratas. Tampilan lain, penyembunyian alias,
> dan label "setara harga API" tetap berlaku.

## Tujuan

Menampilkan pemakaian token AI di dashboard, mirip bagian "What I've used" di functions.dev:
heatmap harian dan rincian per model, dengan biaya setara harga API.

Diputuskan pemilik situs: tampilannya seperti functions.dev, dan biaya ikut ditampilkan sebagai estimasi.
Poin lain di dokumen ini adalah usulan.

## Tidak dikerjakan

- Grafik tool MCP: tabel `mcp_tool_audit` di OmniRoute kosong.
- Rincian per jam saat sebuah hari diklik.
- Membuka API statistik OmniRoute ke internet.
- Mengirim prompt, nama akun, API key, nama proyek, atau nama gateway.

## Sumber data

`~/.omniroute/storage.sqlite`, tabel `usage_history`, dibaca read-only. Pada 24 Des 2026 isinya 113 ribu
panggilan sejak 24 Jul 2026. Retensinya 365 hari, jadi cukup untuk heatmap setahun.

- Hanya panggilan sukses yang dihitung (`success = 1`).
- Token = input + output, termasuk cache. Pada hampir semua baris `tokens_input` sudah termasuk cache,
  jadi cache hanya ditambahkan pada baris yang mencatatnya di luar input.
- Hari dihitung dalam WIB.
- Total mencakup semua yang lewat OmniRoute ini, bukan hanya Claude Code.

## Pendekatan

1. **Laptop mengirim ringkasan ke KV (diusulkan).** Tidak ada yang dibuka ke internet dan kartu tetap
   tampil saat laptop mati. Kekurangannya: data hanya baru jika laptop menyala.
2. **Situs membaca API OmniRoute langsung.** Lebih segar, tetapi API statistik harus dibuka ke internet
   dan kartu gagal diperbarui saat laptop mati.
3. **Commit file JSON ke repo.** Tanpa KV, tetapi tiap pembaruan menjadi commit dan deploy.

## Cara kerja

1. `scripts/ai-usage-sync.mjs` membaca SQLite dengan `node:sqlite` (tanpa dependensi baru), menghitung
   total per hari dan per model, lalu menulis satu JSON ke KV dengan key `usage:ai`.
2. Timer systemd user menjalankannya tiap jam, dan menyusul jika laptop sempat mati.
3. `lib/data/ai-usage.ts` membaca key itu dengan cache `hours`. Jika KV kosong atau gagal, kartu memakai
   data contoh berlabel, sama seperti widget lain.
4. `components/dashboard/ai-usage.tsx` merender kartu selebar penuh setelah kartu GitHub.

## Biaya

- Harga diambil dari `https://models.dev/api.json` saat sinkronisasi. Permintaan itu tidak membawa data pemakaian.
- Dihitung per panggilan: input baru, output, cache read, dan cache write punya harga sendiri, termasuk
  harga bertingkat berdasarkan ukuran konteks.
- Selalu berlabel "setara harga API", dengan keterangan bahwa itu bukan tagihan sebenarnya.
- Model tanpa harga tetap dihitung tokennya, biayanya "—", dan tidak masuk total biaya.
- Jika daftar harga gagal diambil, sinkronisasi dibatalkan dan data terakhir di KV dipertahankan.

Hitungan percobaan 24 Des 2026: sekitar $5.100 untuk 7,2 miliar token, dengan 3,2% token tanpa harga.
Harga bertingkat belum dihitung, jadi angka akhirnya bisa sedikit lebih tinggi.

## Tampilan

```
Pemakaian AI                                   [Token | Biaya]
7,2 M token · ≈ $5.100 setara harga API · sejak 24 Jul 2026
[heatmap setahun, komponen yang sama dengan GitHub]

Model                              Biaya    Token   Panggilan
Anthropic        ██████████       ≈$4.9rb    6,1 M     61 rb
  claude-opus-5-5  ████████       ≈$3.0rb    3,5 M     28 rb
DeepSeek         █                    ...
Diperbarui 24 Des, 22.00 WIB
```

- Tombol Token/Biaya mengubah heatmap dan panjang bar. Awalnya Token, karena itu angka asli.
- Model dikelompokkan menurut pembuatnya. Sepuluh model teratas tampil, sisanya digabung ke "Lainnya".
- Di layar kecil, kolom Panggilan disembunyikan.
- Teks tersedia dalam EN dan ID, dan format angka mengikuti bahasa.

## Pengujian

- Tes hitungan: cache tidak terhitung ganda, batas hari WIB, harga bertingkat, model tanpa harga.
- Tes bahwa JSON yang dikirim hanya berisi field yang diizinkan.
- Tes KV kosong dan KV gagal.
- Cek di browser pada 320px dan 1280px, dalam EN dan ID.

## Yang perlu disiapkan pemilik situs

`KV_REST_API_URL` dan `KV_REST_API_TOKEN` di `~/.config/ai-usage-sync.env` untuk skrip sinkronisasi, dari KV yang sama dengan
yang dipakai situs di Vercel.
