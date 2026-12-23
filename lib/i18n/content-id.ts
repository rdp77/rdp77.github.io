// Indonesian versions of the prose in lib/profile.ts and lib/projects. Keys are the names used there.
export const contentId: {
  tagline: string;
  story: string[];
  experience: Record<string, string>;
  education: Record<string, string>;
  degrees: Record<string, string>;
  projects: Record<string, string>;
} = {
  tagline:
    "Aku membangun produk web dan mobile yang cepat dan andal, lalu menjaganya seperti layanan produksi.",
  story: [
    "Aku Ravi, software engineer dengan pengalaman 7+ tahun membangun solusi e-commerce, memelihara API, dan mengintegrasikan sistem. Aku mulai dari jaringan dan Mikrotik saat SMK, lalu masuk ke PHP dan Laravel, lanjut ke React dan Next.js, dan sekarang mengerjakan web, mobile, dan cloud. Saat ini aku membangun API back-end di AsiaCommerce Network dengan Node.js, Docker, GraphQL, dan REST.",
    "Aku memulai karier dengan bekerja dekat dengan orang yang memakai sistemnya. Aku memasang internet di rumah pelanggan dan mengatur jaringannya, lalu membangun aplikasi khusus dan sistem internal sambil memberi dukungan IT. Seiring AI mengubah cara software dibuat dan dipakai, jalur itu membawaku ke forward deployed engineering, peran yang tumbuh cepat bersama AI. Pendekatannya sama: pahami masalah langsung di tempatnya, bangun dan integrasikan solusinya, lalu tetap ada untuk mendukungnya.",
    "Di luar pekerjaan klien, aku membuat alat open source, mengulik Web3, dan berbagi hal yang kupelajari sebagai kreator dan di komunitas lokal. Aku suka produk yang terasa cepat, tenang, dan bisa diandalkan, dan aku senang mencari cacat di aplikasi gratis lalu memperbaikinya.",
    "Kalau kamu butuh engineer yang bisa bekerja langsung dengan timmu, memperbaiki sistemmu, dan berbagi praktik terbaik sepanjang jalan, mari ngobrol. Situs ini adalah sistem operasi pribadiku. Angka langsung di dasbornya nyata.",
  ],
  experience: {
    "AsiaCommerce Network":
      "Membangun dan memelihara layanan API untuk mobile dan front end, mengadopsi GraphQL, dengan Laravel dan CI/CD.",
    "CV. Batu Beling":
      "Mengembangkan sistem internal dengan Laravel, memberi dukungan IT, memelihara situs CMS, dan menyusun strategi pemasaran digital.",
    Wreative:
      "Membangun aplikasi khusus, situs pemeliharaan dan portofolio, serta memperkenalkan produk untuk menyederhanakan pengolahan data.",
    Indihome:
      "Memasang internet Telkom dari rumah pelanggan ke ODP, lalu mengatur access point dan server DHCP.",
    Freelance:
      "Bekerja dalam tim untuk pemasangan jaringan dan konfigurasi Mikrotik, serta menangani masalah jaringan.",
    Diskominfo:
      "Mengajarkan pengolah kata dan penggunaan komputer kepada masyarakat sekitar, serta merawat dan mengoptimalkan komputer untuk belajar.",
  },
  education: {
    "University 17 Agustus Surabaya":
      "Belajar mengelola proyek dengan baik dan berkomunikasi cepat dan tepat dengan orang baru.",
    "SMK Rajasa": "Fokus pada satu bidang dan belajar menjalankan proyek dengan baik.",
    "SMP PGRI 1":
      "Menemukan serunya belajar dan menjelajah, dengan minat yang tumbuh pada teknologi.",
    "SDN Gading VII": "Belajar menjadi siswa yang aktif dan berani bertanya.",
  },
  degrees: {
    University: "Universitas",
    "Vocational High School": "SMK",
    "Junior High School": "SMP",
    "Elementary School": "SD",
  },
  projects: {
    "Dryas Library":
      "Sistem manajemen perpustakaan untuk Universitas 17 Agustus 1945 Surabaya: inventaris buku dan penataan rak.",
    Corona:
      "Pelacak COVID-19 yang menampilkan kasus, kesembuhan, dan kematian per provinsi di Indonesia dari API pihak ketiga.",
    "Stack Games":
      "Portal game dengan backend Laravel untuk para gamer, dengan data yang aman dan kontrol akses.",
    Veyaz:
      "Template admin Laravel premium dengan Bootstrap, jQuery UI, dan dukungan async lewat AJAX dan axios.",
    "KSP Sumber Rejeki":
      "Sistem koperasi simpan pinjam dengan perhitungan jangka waktu pinjaman serta laporan harian, mingguan, dan bulanan.",
    Andromart:
      "Sistem kasir dengan inventaris, karyawan, buku besar dan neraca, kontrol stok, dan laporan KPI.",
    "Report Management BatuBeling":
      "Sistem laporan harian karyawan dengan filter dan ekspor per hari, minggu, dan bulan.",
    "Farmer Distribution":
      "Platform yang menghubungkan petani dengan pemasok dan bahan baku, dengan perbandingan harga. API Laravel plus aplikasi Flutter.",
    AsiaCommerce:
      "Pekerjaan backend e-commerce: optimasi API, integrasi sistem, dan pengurangan redundansi data.",
    PolaPedia: "Marketplace B2B untuk desain arsitektur, bahan baku, dan jasa konstruksi.",
    "Hardware Maintenance Management":
      "Prediksi pemeliharaan perangkat keras dengan metrik MTBF/MTTR dan deteksi kode QR. API Laravel plus aplikasi Flutter.",
    Nikifit:
      "Aplikasi booking untuk studio Pilates khusus perempuan: pemesanan kelas, pemantauan perkembangan, dan pembaruan jadwal.",
    Tipotix: "Tiket dan manajemen acara dengan pembayaran Midtrans dan panel admin Filament.",
    Gabungin:
      "Layanan lengkap untuk akses bersama ke aplikasi premium, dengan pembayaran TriPay dan ekstensi browser.",
    "Sultan Top Up": "Toko top-up game dan produk digital dengan pembayaran Midtrans.",
    SINFRA: "Sistem informasi untuk mengelola dan memantau pembangunan infrastruktur daerah.",
    "Data Room KPBU":
      "Ruang data terpusat untuk mengelola dan berbagi dokumen proyek kerja sama pemerintah dan badan usaha (KPBU).",
    Sajodo: "Platform manajemen data produk untuk bisnis camilan dan makanan.",
    "Sports Skuyy":
      "Pelacak kebugaran Android yang mencatat latihan menurut tingkat kesulitan dan menghitung kalori yang terbakar per gerakan.",
    IKAPENS: "Aplikasi mobile untuk komunitas alumni IKAPENS.",
    "Wara Wara":
      "Aplikasi info seni, budaya, dan sastra untuk Wara-wara Project, yang mengumpulkan pertunjukan dan acara budaya di Surabaya di satu tempat.",
    "Wreative App":
      "Aplikasi pendamping klien Wreative: lihat portofolio, pantau progres proyek, chat, dan setujui hasil kerja.",
    TikCheck:
      "Aplikasi tiket acara dengan pemindaian QR di pintu masuk, pengelolaan daftar tamu, sinkronisasi offline, dan analitik acara.",
    TBCeria:
      "Pendamping kesehatan untuk pasien tuberkulosis: pemantauan gejala, pengingat obat, dan chat dokter.",
    Sijalu:
      "Jaringan informasi luka untuk pasien dan tenaga medis: pemantauan luka, pengingat perawatan, dan konsultasi.",
    "Ceting Gmeil":
      "Pendamping kehamilan yang memantau kesehatan ibu, mencatat tahap kehamilan, dan mengirim pengingat prenatal.",
    "Mitra Jaya Cellular": "Platform PPOB untuk paket data, isi ulang, dan pembayaran tagihan.",
    Momora:
      "Aplikasi parenting untuk memantau tumbuh kembang bayi, membaca konten edukasi, dan membeli kebutuhan bayi.",
    Voilla:
      "Sistem manajemen pembelajaran mobile untuk kursus, tugas, materi kelas, dan pemantauan perkembangan.",
    Sigap:
      "Aplikasi tanggap darurat untuk pelaporan cepat, pembaruan real-time, dan tindakan terkoordinasi, dibangun dengan NativePHP.",
    Tridentacare:
      "Deteksi kerusakan gigi dari foto memakai model segmentasi YOLO di balik API Node.js.",
    MelCalm: "Aplikasi skrining kesehatan dengan asesmen dan rekomendasi personal.",
    "Universitas Airlangga":
      "Pemasangan infrastruktur jaringan untuk Universitas Airlangga Kampus B, selesai dalam satu hari oleh tim berisi enam orang.",
    "Warunk Zaman Now":
      "Pemasangan jaringan dan konfigurasi router MikroTik untuk restoran di Surabaya di tiga titik instalasi.",
    "Traffic Light Simulation":
      "Simulasi lampu lalu lintas perempatan dengan mobil yang bergerak mengikuti waktu lampu.",
    "Personal Web":
      "Situs portofolio pribadi, berkembang dari Jekyll ke Next.js, dengan dukungan PWA dan formulir kontak Web3Forms.",
    "Messi Kasih Khitan":
      "Situs WordPress untuk penyedia jasa khitan, dengan penanda lokasi, Google Business, dan fitur kontak.",
    "Our Enterprise":
      "Situs untuk bisnis multi-layanan, dibuat dengan memperhatikan tampilan dan fungsi.",
    Pode: "Platform portofolio untuk desainer, dibangun sebagai situs statis yang cepat dan hemat data.",
    "CV. Bima Sakti": "Situs profil perusahaan CV. Bima Sakti.",
    "First Media Surabaya": "Situs perusahaan First Media Surabaya.",
    "Sakpattana Jawa Timur": "Situs perusahaan Sakpattana Jawa Timur.",
    "CV. Putra Kubota": "Situs perusahaan CV. Putra Kubota.",
    "CV. Wahyu Dewanagari": "Situs perusahaan CV. Wahyu Dewanagari.",
    "PT. Modern Coco International": "Situs perusahaan PT. Modern Coco International.",
    "Spesialis Karangan Bunga Indonesia":
      "Situs toko bunga dengan galeri buket, koleksi menurut acara, dan info pengiriman ke seluruh Indonesia.",
    "BE MODE Indonesia":
      "Toko fashion online dengan galeri lookbook, panduan ukuran, dan checkout WooCommerce.",
    "SG Academy":
      "Situs akademi pelatihan dengan katalog kursus, profil pengajar, dan pendaftaran online.",
    "Roby Saputra Grup":
      "Profil perusahaan induk dengan ringkasan divisi, tim pimpinan, dan pencapaian.",
    "Kontraktor Surabaya":
      "Situs jasa kontraktor di Surabaya dengan portofolio proyek dan testimoni klien.",
    "Wase Bumi Indonesia":
      "Situs perusahaan sumber daya alam dengan profil perusahaan dan layanan.",
    "Cubicle Toilet":
      "Katalog partisi kubikel dan toilet dengan spesifikasi, galeri proyek, dan permintaan informasi.",
    "PT. Adikarya Pesona Intinusa":
      "Situs lembaga pendidikan dengan daftar kursus, profil pengajar, dan pendaftaran online.",
    "Wreative Store": "Toko WooCommerce untuk produk dan layanan digital dengan payment gateway.",
    "Home Baraka": "Platform properti dengan daftar properti, pemesanan layanan, dan pencarian.",
    Wreative: "Situs utama agensi digital Wreative: portofolio, layanan, dan tim.",
    "Fajar Florist":
      "Toko bunga online dengan koleksi musiman dan pemesanan pengiriman dalam kota.",
    "DPU Bina Marga Musi":
      "Situs dinas pekerjaan umum dengan laporan transparansi dan kabar infrastruktur.",
    "Chicken Explorer":
      "Situs merek kuliner dengan etalase menu, pemesanan online, dan pencari cabang.",
    "Kurir Pulsa": "Toko produk digital dan isi ulang dengan pemrosesan pesanan otomatis.",
    "Panji Semesta":
      "Profil perusahaan perdagangan umum dengan layanan, mitra, dan formulir kerja sama bisnis.",
    "Dzata Lombok Transport":
      "Situs transportasi dan wisata Lombok dengan pemesanan, armada, dan paket tur.",
    "Pernikahan Ini": "Platform perencanaan pernikahan dengan direktori vendor, paket, dan galeri.",
    "Pos Satpam":
      "Katalog pos dan perlengkapan satpam dengan referensi proyek dan permintaan penawaran.",
    "Toilet Portabel":
      "Sewa toilet portabel dengan harga, kalender pemesanan acara, dan area layanan.",
    Aviso: "Situs konsultan bisnis dengan paket layanan, profil konsultan, dan studi kasus.",
    "LPK Furinkazan":
      "Lembaga pelatihan bahasa Jepang dengan tingkatan kursus dan program penempatan ke Jepang.",
  },
};
