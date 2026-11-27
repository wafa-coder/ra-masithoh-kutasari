import type { SiteSettings } from '../src/lib/types';

// TODO: Lengkapi dan sesuaikan seluruh data sekolah di bawah ini melalui halaman Admin -> Pengaturan Sekolah.
// Data awal ini adalah placeholder terstruktur agar website dapat diuji sebelum pengisian data resmi sekolah.

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  schoolName: 'RA Masyitoh Kutasari',
  tagline: 'Pendidikan Anak Usia Dini Islami yang Hangat & Ramah Anak',
  heroTitle: 'Tumbuh Ceria, Berakhlak Mulia Bersama RA Masyitoh Kutasari',
  heroSubtitle:
    'Raudhatul Athfal di Desa Kutasari, Kec. Cipari, Kab. Cilacap yang mendampingi langkah awal ananda mengenal huruf, Al-Qur’an, kemandirian, dan keceriaan belajar.', // TODO: Sesuaikan kalimat sambutan hero
  heroImage: '/src/assets/images/hero_ra_masithoh_modern_1795685864726.webp', // TODO: Ganti dengan foto sekolah asli
  logoUrl: '', // TODO: Unggah logo resmi RA Masyitoh Kutasari melalui Admin
  welcomeMessage:
    'Assalamu’alaikum warahmatullahi wabarakatuh. Selamat datang di halaman resmi RA Masyitoh Kutasari. Kami hadir sebagai mitra orang tua dalam menyiapkan fondasi karakter Islami, rasa ingin tahu, dan kegembiraan belajar bagi buah hati tercinta sebelum memasuki jenjang sekolah dasar.', // TODO: Ganti dengan sambutan resmi Kepala Sekolah
  principalName: 'TODO: Nama Kepala Sekolah, S.Pd.I', // TODO: Isi nama lengkap kepala sekolah
  history:
    'RA Masyitoh Kutasari (NPSN: 69739617) adalah satuan pendidikan formal Raudhatul Athfal swasta di bawah naungan Kementerian Agama yang berlokasi di Desa Kutasari, Kecamatan Cipari, Kabupaten Cilacap, Jawa Tengah. TODO: Lengkapi tahun berdiri, yayasan pengelola, dan perjalanan sekolah.',
  vision:
    'TODO: Isi visi resmi RA Masyitoh Kutasari (contoh: Mewujudkan generasi anak usia dini yang beriman, berakhlak mulia, sehat, ceria, dan mandiri).',
  mission: [
    'TODO: Misi 1 — Membiasakan perilaku Islami dan adab sehari-hari sejak dini.',
    'TODO: Misi 2 — Menyelenggarakan pembelajaran aktif melalui bermain yang bermakna.',
    'TODO: Misi 3 — Menumbuhkan kemandirian, kepercayaan diri, dan kepedulian sosial anak.',
    'TODO: Misi 4 — Menjalin komunikasi yang hangat dan terbuka antara guru dan orang tua.',
  ].join('\n'),
  facilities: [
    'TODO: Ruang kelas nyaman dan ramah anak (sesuaikan jumlah rombel)',
    'TODO: Area bermain luar ruang yang aman dan teduh',
    'TODO: Pojok baca dan alat peraga edukatif',
    'TODO: Ruang ibadah / praktik wudhu dan sholat anak',
    'TODO: Kamar mandi bersih khusus anak',
  ].join('\n'),
  programsJson: JSON.stringify([
    {
      title: 'Pembiasaan Ibadah & Hafalan Surat Pendek',
      description:
        'TODO: Sesuaikan detail kegiatan pembiasaan doa harian, praktik wudhu, sholat dhuha berjamaah, dan pengenalan huruf hijaiyah.',
      schedule: 'Setiap hari pagi',
    },
    {
      title: 'Belajar Melalui Bermain & Sentra Kreativitas',
      description:
        'TODO: Sesuaikan kegiatan pengenalan literasi awal, berhitung sederhana, motorik halus, dan karya seni anak.',
      schedule: 'Senin – Kamis',
    },
    {
      title: 'Pembentukan Karakter & Kemandirian',
      description:
        'TODO: Sesuaikan kegiatan antre, merapikan mainan, berbagi bekal, dan adab berbicara sopan.',
      schedule: 'Terintegrasi harian',
    },
    {
      title: 'Kegiatan Luar Ruang & Pengenalan Alam',
      description:
        'TODO: Sesuaikan jadwal senam ceria, berkebun ringan, dan kunjungan edukatif sekitar Kutasari.',
      schedule: 'Jumat / Berkala',
    },
  ]),
  dailyScheduleJson: JSON.stringify([
    { time: '07.30 – 08.00', activity: 'Penyambutan anak, salam, dan bermain bebas terarah (TODO: sesuaikan jam)' },
    { time: '08.00 – 08.30', activity: 'Lingkaran pagi, doa bersama, hafalan surat pendek & hadits' },
    { time: '08.30 – 09.45', activity: 'Kegiatan inti sentra belajar, kreativitas, dan motorik' },
    { time: '09.45 – 10.15', activity: 'Cuci tangan, doa makan, makan bekal bersama, dan bermain' },
    { time: '10.15 – 10.45', activity: 'Bercerita kisah teladan, evaluasi kegiatan, dan doa pulang' },
  ]),
  address: 'Jl. Ir. Soekarno No. 11, Desa Kutasari, Kec. Cipari, Kab. Cilacap, Jawa Tengah 53262',
  whatsapp: '080000000000', // TODO: Isi nomor WhatsApp resmi panitia/sekolah
  phone: '(0280) 000-000', // TODO: Isi nomor telepon kantor sekolah
  email: 'kontak@ra-masyitoh-kutasari.web.id', // TODO: Isi alamat email resmi sekolah
  serviceHours: 'Senin – Sabtu, 07.30 – 12.00 WIB', // TODO: Sesuaikan jam layanan tata usaha/pendaftaran
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=-7.3945404,108.8004317',
  mapsEmbedUrl: 'https://maps.google.com/maps?q=-7.3945404,108.8004317&z=16&output=embed',
  instagramUrl: '', // TODO: Isi tautan Instagram resmi jika ada
  facebookUrl: '', // TODO: Isi tautan Facebook resmi jika ada
  youtubeUrl: '', // TODO: Isi tautan YouTube resmi jika ada
  ppdbStatus: 'Pendaftaran Tahun Ajaran Baru (TODO: Sesuaikan Status)',
  ppdbSchedule:
    'TODO: Isi tanggal pembukaan gelombang pendaftaran, jadwal observasi ringan anak & silaturahmi orang tua, serta tanggal mulai masuk sekolah.',
  ppdbRequirements: [
    'TODO: Usia anak minimal sesuai ketentuan Kelompok A atau Kelompok B',
    'TODO: Fotokopi Akta Kelahiran anak (sesuaikan jumlah lembar)',
    'TODO: Fotokopi Kartu Keluarga (KK)',
    'TODO: Pas foto anak berwarna (sesuaikan ukuran & jumlah)',
    'TODO: Mengisi formulir pendaftaran melalui website atau langsung di sekolah',
  ].join('\n'),
  ppdbFees: [
    'TODO: Rincian biaya pendaftaran / formulir (sesuaikan nominal resmi)',
    'TODO: Rincian uang pangkal / pengembangan fasilitas',
    'TODO: Rincian seragam dan perlengkapan belajar',
    'TODO: Rincian infaq bulanan (SPP) — hubungi panitia untuk informasi lengkap',
  ].join('\n'),
  registrationEnabled: 'true',
};

export const INITIAL_TEACHERS = [
  {
    name: 'TODO: Nama Kepala Sekolah',
    role: 'Kepala RA Masyitoh Kutasari',
    bio: 'TODO: Tuliskan pengalaman mendidik dan peran di sekolah.',
    photo: '/src/assets/images/teacher_portrait_sample_1795675540888.webp',
    sortOrder: 1,
  },
  {
    name: 'TODO: Nama Guru Kelompok A',
    role: 'Wali Kelas Kelompok A',
    bio: 'TODO: Tuliskan bidang pendampingan anak usia 4–5 tahun.',
    photo: '/src/assets/images/teacher_portrait_sample_1795675540888.webp',
    sortOrder: 2,
  },
  {
    name: 'TODO: Nama Guru Kelompok B',
    role: 'Wali Kelas Kelompok B',
    bio: 'TODO: Tuliskan bidang pendampingan anak usia 5–6 tahun.',
    photo: '/src/assets/images/teacher_portrait_sample_1795675540888.webp',
    sortOrder: 3,
  },
];

export const INITIAL_ALBUMS = [
  {
    title: 'Kegiatan Belajar di Kelas',
    description: 'TODO: Dokumentasi suasana belajar dan bercerita di kelas.',
  },
  {
    title: 'Bermain & Olahraga Luar Ruang',
    description: 'TODO: Dokumentasi kegiatan motorik dan bermain di halaman sekolah.',
  },
  {
    title: 'Karya & Kreativitas Anak',
    description: 'TODO: Hasil lipat kertas, mewarnai, dan aktivitas seni anak.',
  },
];

export const INITIAL_PHOTOS = [
  {
    albumTitle: 'Kegiatan Belajar di Kelas',
    url: '/src/assets/images/activity_quran_story_1795675538865.webp',
    caption: 'TODO: Contoh foto kegiatan membaca cerita Islami bersama guru.',
  },
  {
    albumTitle: 'Bermain & Olahraga Luar Ruang',
    url: '/src/assets/images/activity_outdoor_play_1795675540412.webp',
    caption: 'TODO: Contoh foto kegiatan bermain keseimbangan di halaman sekolah.',
  },
  {
    albumTitle: 'Karya & Kreativitas Anak',
    url: '/src/assets/images/activity_art_craft_1795675540195.webp',
    caption: 'TODO: Contoh foto karya origami dan pengenalan huruf anak.',
  },
  {
    albumTitle: 'Kegiatan Belajar di Kelas',
    url: '/src/assets/images/hero_ra_masithoh_modern_1795685864726.webp',
    caption: 'TODO: Contoh foto suasana lingkungan belajar di sekolah.',
  },
];

export const INITIAL_POSTS = [
  {
    title: 'Informasi Pendaftaran Peserta Didik Baru (Contoh)',
    slug: 'informasi-pendaftaran-peserta-didik-baru',
    summary:
      'TODO: Ringkasan jadwal, persyaratan, dan tata cara pendaftaran murid baru di RA Masyitoh Kutasari.',
    content:
      '<p><strong>TODO:</strong> Ini adalah contoh pengumuman pendaftaran murid baru. Silakan ubah isi pengumuman ini melalui halaman Admin sesuai jadwal dan ketentuan resmi RA Masyitoh Kutasari.</p><ul><li>Siapkan berkas fotokopi Akta Kelahiran dan Kartu Keluarga.</li><li>Orang tua dapat mengisi formulir awal secara daring di halaman Pendaftaran.</li><li>Tim panitia akan menghubungi melalui WhatsApp untuk jadwal silaturahmi.</li></ul>',
    coverImage: '/src/assets/images/hero_ra_masithoh_modern_1795685864726.webp',
    status: 'PUBLISHED' as const,
  },
  {
    title: 'Kegiatan Bercerita dan Pembiasaan Adab Harian (Contoh)',
    slug: 'kegiatan-bercerita-dan-pembiasaan-adab-harian',
    summary:
      'TODO: Cerita singkat mengenai kegiatan pembelajaran harian anak melalui dongeng teladan dan permainan edukatif.',
    content:
      '<p><strong>TODO:</strong> Ubah artikel ini melalui halaman Admin dengan berita kegiatan sekolah yang sebenarnya.</p><p>Melalui kegiatan mendengarkan cerita di atas tikar bersama ibu guru, anak-anak berlatih menyimak, bertanya, dan meneladani sikap baik dalam keseharian.</p>',
    coverImage: '/src/assets/images/activity_quran_story_1795675538865.webp',
    status: 'PUBLISHED' as const,
  },
  {
    title: 'Melatih Motorik Anak Lewat Permainan Halaman (Contoh)',
    slug: 'melatih-motorik-anak-lewat-permainan-halaman',
    summary:
      'TODO: Dokumentasi kegiatan luar ruang yang melatih keberanian, keseimbangan, dan kerja sama antar teman.',
    content:
      '<p><strong>TODO:</strong> Sesuaikan isi berita ini dengan kegiatan luar ruang terbaru di RA Masyitoh Kutasari.</p><p>Bermain di halaman terbuka membantu anak melatih koordinasi gerak tubuh sekaligus menumbuhkan keceriaan bersama teman sebaya.</p>',
    coverImage: '/src/assets/images/activity_outdoor_play_1795675540412.webp',
    status: 'PUBLISHED' as const,
  },
];
