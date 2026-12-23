import { Section } from "@/components/ui/primitives";
import { profile, siteUrl } from "@/lib/profile";

export function TermsId() {
  return (
    <Section id="terms" title="Ketentuan Layanan" h1>
      <div className="space-y-4 text-muted [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-fg">
        <p>Terakhir diperbarui: 12 Oktober 2026.</p>
        <p>
          Dengan memakai {siteUrl} (&quot;situs&quot;), portofolio pribadi Moh Ravi Dwi Putra, Anda
          menyetujui ketentuan ini.
        </p>
        <h2>Penggunaan situs</h2>
        <p>
          Situs ini disediakan sebagai informasi tentang pekerjaan saya. Gunakan secara sah, dan
          jangan mencoba mengganggunya, mengambil datanya secara massal, atau menyalahgunakan
          formulir kontak, chat, atau API-nya.
        </p>
        <h2>Konten</h2>
        <p>
          Kecuali dinyatakan lain, konten di situs ini milik saya. Video, logo, dan materi lain dari
          YouTube, TikTok, GitHub, dan layanan lain adalah milik pemiliknya masing-masing.
        </p>
        <h2>Chat AI</h2>
        <p>
          Asisten chat berjalan otomatis dan dapat memberi jawaban yang salah. Jawabannya bukan
          nasihat profesional. Jangan mengirim informasi sensitif, dan jangan memakainya untuk
          membuat konten berbahaya atau menyalahgunakan layanan.
        </p>
        <h2>Tanpa jaminan</h2>
        <p>
          Situs ini disediakan &quot;apa adanya&quot; tanpa jaminan. Data langsung dapat terlambat
          atau tidak tersedia, dan saya tidak bertanggung jawab atas kerugian akibat penggunaannya.
        </p>
        <h2>Kontak</h2>
        <p>Pertanyaan: {profile.email ? `${profile.email}.` : "gunakan formulir kontak."}</p>
      </div>
    </Section>
  );
}
