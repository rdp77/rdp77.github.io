import { Section } from "@/components/ui/primitives";
import { profile, siteUrl } from "@/lib/profile";

export function PrivacyId() {
  return (
    <Section id="privacy" title="Kebijakan Privasi" h1>
      <div className="space-y-4 text-muted [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-fg">
        <p>Terakhir diperbarui: 23 Desember 2026.</p>
        <p>
          Kebijakan ini berlaku untuk {siteUrl}, portofolio pribadi yang dikelola oleh Moh Ravi Dwi
          Putra (&quot;situs&quot;).
        </p>
        <h2>Data yang dikumpulkan</h2>
        <p>
          Situs ini tidak memiliki akun. Jika Anda memakai formulir kontak, nama, email, dan pesan
          yang Anda kirim diteruskan kepada saya lewat email melalui Web3Forms dan hanya dipakai
          untuk membalas Anda. Formulir dilindungi oleh hCaptcha, yang dapat memproses alamat IP dan
          data browser Anda serta memasang cookie menurut kebijakannya sendiri.
        </p>
        <p>
          Statistik tayangan halaman yang anonim dikumpulkan oleh Vercel Analytics. Kesalahan
          dilaporkan ke Sentry, yang dapat menerima data teknis seperti alamat IP, browser, dan
          halaman tempat kesalahan terjadi. Saya tidak memakai keduanya untuk mengenali pengunjung.
        </p>
        <h2>Pencarian IP</h2>
        <p>
          Widget &quot;Koneksimu&quot; di halaman utama menampilkan alamat IP publik, ISP, dan
          perkiraan lokasi Anda sendiri. IP Anda diminta dari ipify oleh browser Anda dan dikirim
          oleh server ke ipwho.is untuk mencari ISP dan lokasinya. Hasilnya hanya ditampilkan kepada
          Anda; saya tidak menyimpan atau mencatatnya. Untuk menjaga kuota pencarian gratis,
          penghitung berupa hash dari IP Anda disimpan selama 60 detik. Kedua layanan tersebut
          menerapkan kebijakan privasinya sendiri.
        </p>
        <h2>Ide konten</h2>
        <p>
          Ide konten yang Anda kirim di halaman Kreator (teks dan nama opsional) disimpan agar dapat
          saya tinjau. Ide yang disetujui, termasuk nama yang Anda berikan, ditampilkan secara
          publik sampai saya menghapusnya; ide yang sudah saya bahas tetap tercantum sebagai sudah
          dibahas. Jangan mencantumkan informasi pribadi dalam ide. Saat Anda mengirim ide, browser
          Anda juga mengirimkannya kepada saya lewat email melalui Web3Forms, yang menerapkan
          kebijakan privasinya sendiri.
        </p>
        <p>
          Untuk menghitung satu suara per browser, tombol suara memasang cookie (<code>iv</code>)
          berisi ID acak; cookie ini hanya dipakai untuk suara ide dan kedaluwarsa setelah satu
          tahun. Suara disimpan dengan hash berkunci dari ID tersebut, dan untuk membatasi spam
          setiap ide menerima paling banyak lima pemberi suara per jaringan, dihitung dengan hash
          berkunci dari alamat IP Anda. Penghitung batas pemakaian memakai hash IP yang sama. ID
          maupun IP Anda tidak disimpan apa adanya. Suara Anda juga diingat di local storage browser
          Anda agar tombol menunjukkan pilihan Anda; menghapus data situs akan menghapus keduanya.
        </p>
        <h2>Chat AI</h2>
        <p>
          Pertanyaan yang Anda ketik di asisten chat atau terminal dikirim ke gateway AI yang saya
          kelola (OmniRoute, di ai.wreative.id), yang meneruskannya ke penyedia model AI. Jika
          gateway tidak tersedia, pertanyaan dikirim ke Groq. Jangan memasukkan informasi pribadi
          atau sensitif. Saya tidak menyimpan riwayat pesan Anda. Untuk menghemat sumber daya,
          jawaban dipakai ulang hingga 10 menit. Basis data terkelola menyimpannya selama waktu itu
          dengan hash dari pertanyaannya. Memori server juga menyimpan pertanyaan dan jawabannya,
          dan salinannya dapat tetap ada sampai digantikan oleh yang lebih baru atau server dimulai
          ulang. Untuk membatasi penyalahgunaan, alamat IP Anda dipakai sebagai kunci penghitung
          selama 60 detik di basis data yang sama, atau di memori server sampai dibersihkan jika
          basis data tidak tersedia. Jawaban mungkin tidak akurat.
        </p>
        <h2>Data TikTok dan Instagram</h2>
        <p>
          Halaman Kreator memakai TikTok Display API dan Instagram API untuk menampilkan konten
          publik dan statistik akun saya sendiri (foto profil, daftar postingan atau video, gambar
          mini, keterangan, tautan, jumlah pengikut, dan jumlah tayangan) dengan izin saya. Tidak
          ada data pengunjung atau pengguna lain platform tersebut yang dikumpulkan. Data disimpan
          sementara di server hanya untuk ditampilkan dan tidak dijual, dibagikan, atau dipakai
          untuk iklan.
        </p>
        <h2>Resume</h2>
        <p>
          Halaman Resume menyematkan PDF dari Google Drive. Saat Anda membukanya, browser Anda
          terhubung ke Google, yang dapat menerima alamat IP dan data browser Anda serta memasang
          cookie menurut kebijakannya sendiri.
        </p>
        <h2>Pihak ketiga</h2>
        <p>
          Situs ini dapat memuat konten atau data dari Google Drive, YouTube, GitHub, Spotify,
          WakaTime, Etherscan, ipify, ipwho.is, Discord (Lanyard), Groq, TikTok, Instagram (Meta),
          hCaptcha, dan layanan serupa. Kebijakan privasi masing-masing berlaku untuk konten
          tersebut.
        </p>
        <h2>Hak Anda</h2>
        <p>
          Untuk menanyakan atau menghapus pesan yang pernah Anda kirim kepada saya,{" "}
          {profile.email ? `hubungi ${profile.email}.` : "gunakan formulir kontak."}
        </p>
        <h2>Perubahan</h2>
        <p>Kebijakan ini dapat diperbarui; tanggal di atas menunjukkan revisi terbaru.</p>
      </div>
    </Section>
  );
}
