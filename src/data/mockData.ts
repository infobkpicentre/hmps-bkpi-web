export interface OrganizationProfile {
  name: string;
  fullName: string;
  university: string;
  tagline: string;
  period: string;
  description: string;
  aboutExtended: string;
  vision: string;
  missions: string[];
  stats: {
    label: string;
    value: string;
    detail: string;
  }[];
  contact: {
    email: string;
    instagram: string;
    whatsapp: string;
    address: string;
  };
}

export interface BoardMember {
  id: string;
  name: string;
  role: string;
  division: string;
  semester: string;
  quote: string;
  initials: string;
  accent: "emerald" | "amber" | "teal";
}

export type CounselorCategory = "Dosen" | "Konselor Sebaya";

export interface PeerCounselor {
  id: string;
  name: string;
  email: string;
  no_wa?: string;
  kategori: CounselorCategory;
  foto_url: string;
  gelar_atau_semester: string;
  spesialisasi: string;
  focusAreas: string[];
  bio: string;
  schedule: string;
  methods: ("Online" | "Offline")[];
  is_active: boolean;
  /** Alias convenience for existing components */
  available: boolean;
  semester: string;
  sessionsCompleted: number;
  avatarBg: string;
  initials: string;
  gender: "female" | "male";
}

export type CounselingStatus =
  | "Menunggu"
  | "Disetujui"
  | "Dijadwalkan Ulang"
  | "Selesai";

export interface CounselingRequest {
  id: string;
  studentName: string;
  nim: string;
  semester: string;
  noWaKlien: string;
  counselorId: string;
  counselorName: string;
  counselorCategory?: CounselorCategory;
  noWaKonselor?: string;
  date: string;
  timeSlot: string;
  method: "Online" | "Offline";
  topic: string;
  concern: string;
  lokasiAtauLink?: string;
  catatanKonselor?: string;
  nominalBayar?: number;
  buktiBayarUrl?: string | null;
  statusPembayaran?: "Gratis" | "Menunggu Verifikasi" | "Lunas" | "Ditolak";
  status: CounselingStatus;
  createdAt: string;
}

export interface QuestionnaireQuestion {
  id: string;
  text: string;
  aspect: string;
}

export interface Questionnaire {
  id: string;
  title: string;
  shortTitle: string;
  category: string;
  description: string;
  estimatedMinutes: number;
  respondentsCount: number;
  isActive: boolean;
  badgeColor: "emerald" | "amber" | "teal";
  questions: QuestionnaireQuestion[];
}

export const LIKERT_OPTIONS = [
  { value: 1, label: "Sangat Tidak Sesuai", shortLabel: "STS" },
  { value: 2, label: "Tidak Sesuai", shortLabel: "TS" },
  { value: 3, label: "Sesuai", shortLabel: "S" },
  { value: 4, label: "Sangat Sesuai", shortLabel: "SS" },
] as const;

/**
 * Generates a crisp, modern SVG avatar data URI so every counselor has a neat,
 * reliable profile photo (`foto_url`) that works 100% offline and in file upload previews.
 */
export function createAvatarDataUrl(
  initials: string,
  bgHex1: string,
  bgHex2: string,
  accentHex: string,
  gender: "female" | "male" = "female",
  isLecturer: boolean = false
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bgHex1}" />
        <stop offset="100%" stop-color="${bgHex2}" />
      </linearGradient>
    </defs>
    <rect width="160" height="160" rx="36" fill="url(#g)" />
    <circle cx="132" cy="28" r="26" fill="${accentHex}" fill-opacity="0.22" />
    <circle cx="24" cy="136" r="32" fill="#ffffff" fill-opacity="0.1" />
    <!-- Head & Shoulders Portrait Silhouette -->
    <circle cx="80" cy="58" r="24" fill="#ffffff" fill-opacity="0.28" />
    ${
      gender === "female"
        ? `<path d="M48 56 C48 34 62 24 80 24 C98 24 112 34 112 56 C112 72 104 84 80 84 C56 84 48 72 48 56 Z" fill="#ffffff" fill-opacity="0.16" />`
        : ""
    }
    <path d="M32 148 C32 110 52 94 80 94 C108 94 128 110 128 148 Z" fill="#ffffff" fill-opacity="0.26" />
    ${
      isLecturer
        ? `<rect x="54" y="18" width="52" height="8" rx="4" fill="${accentHex}" fill-opacity="0.85" />`
        : ""
    }
    <text x="80" y="92" text-anchor="middle" dominant-baseline="central" font-family="Segoe UI, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="38" fill="#ffffff" letter-spacing="1">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const initialOrgProfile: OrganizationProfile = {
  name: "HMPS BKPI",
  fullName:
    "Himpunan Mahasiswa Program Studi Bimbingan dan Konseling Pendidikan Islam",
  university: "Universitas Islam Bakti Negara (IBN) Tegal",
  tagline: "Ruang Aman, Tumbuh Bersama, Berdaya dengan Nilai Islami",
  period: "Kabinet Sinergi Harmoni • 2026/2027",
  description:
    "HMPS BKPI Universitas IBN Tegal hadir sebagai wadah pengembangan intelektual, kepemimpinan, dan kepedulian psikologis mahasiswa. Kami mendorong terciptanya lingkungan kampus yang inklusif, empatik, dan sehat secara mental berbasis nilai-nilai konseling Islami.",
  aboutExtended:
    "Melalui kolaborasi Dosen BKPI dan Konselor Sebaya, riset kesehatan mental berbasis angket reflektif, serta berbagai kegiatan pengembangan diri, HMPS BKPI berkomitmen mendampingi setiap mahasiswa agar mampu mengenali potensi diri dan melewati dinamika perkuliahan dengan tenang.",
  vision:
    "Menjadikan HMPS BKPI Universitas IBN Tegal sebagai organisasi mahasiswa yang progresif, empatik, dan profesional dalam membangun ekosistem kampus yang sehat mental serta berkarakter Islami.",
  missions: [
    "Menghadirkan layanan Konseling Dosen & Konseling Sebaya yang ramah, rahasia, dan mudah diakses oleh seluruh mahasiswa.",
    "Mengembangkan kapasitas akademik dan praktik konseling mahasiswa BKPI melalui pelatihan, seminar, dan kolaborasi.",
    "Menyelenggarakan pemetaan kesejahteraan psikologis mahasiswa melalui angket refleksi diri secara berkala.",
    "Membangun sinergi harmonis antar mahasiswa, dosen, dan masyarakat dalam pengabdian berbasis bimbingan konseling.",
  ],
  stats: [
    {
      label: "Pengurus Aktif",
      value: "42+",
      detail: "Mahasiswa lintas angkatan",
    },
    {
      label: "Tim Konselor",
      value: "15",
      detail: "Dosen BKPI & Konselor Sebaya",
    },
    {
      label: "Sesi Konseling",
      value: "180+",
      detail: "Pendampingan aman & rahasia",
    },
    {
      label: "Partisipan Angket",
      value: "430+",
      detail: "Refleksi kesehatan mental",
    },
  ],
  contact: {
    email: "hmps.bkpi@ibntegal.ac.id",
    instagram: "@hmpsbkpi_ibntegal",
    whatsapp: "+62 857-4200-8812",
    address:
      "Gedung Fakultas Tarbiyah & Keguruan, Jl. Jeruk No. 9, Procot, Slawi, Kab. Tegal",
  },
};

export const boardMembers: BoardMember[] = [
  {
    id: "bm-1",
    name: "Muhammad Faiz Al-Ghifari",
    role: "Ketua Umum",
    division: "Badan Pengurus Harian",
    semester: "Semester 6",
    quote: "Setiap langkah kecil menuju kesehatan mental adalah bentuk keberanian.",
    initials: "MF",
    accent: "emerald",
  },
  {
    id: "bm-2",
    name: "Aulia Rahmawati",
    role: "Wakil Ketua Umum",
    division: "Badan Pengurus Harian",
    semester: "Semester 6",
    quote: "Bertumbuh bersama dalam ruang yang saling mendengar dan menguatkan.",
    initials: "AR",
    accent: "amber",
  },
  {
    id: "bm-3",
    name: "Siti Nur Halimah",
    role: "Sekretaris Umum",
    division: "Badan Pengurus Harian",
    semester: "Semester 4",
    quote: "Tata kelola organisasi yang rapi melahirkan pelayanan yang hangat.",
    initials: "SN",
    accent: "teal",
  },
  {
    id: "bm-4",
    name: "Dimas Pratama Putra",
    role: "Bendahara Umum",
    division: "Badan Pengurus Harian",
    semester: "Semester 4",
    quote: "Amanah dan transparan demi kebermanfaatan setiap program kerja.",
    initials: "DP",
    accent: "emerald",
  },
  {
    id: "bm-5",
    name: "Nabila Zahra Khairunnisa",
    role: "Koordinator Divisi Konseling Sebaya",
    division: "Layanan & Kesejahteraan",
    semester: "Semester 6",
    quote: "Mendengar tanpa menghakimi adalah hadiah terbaik bagi sesama teman.",
    initials: "NZ",
    accent: "amber",
  },
  {
    id: "bm-6",
    name: "Rizky Maulana Hakim",
    role: "Koordinator Divisi PSDM & Riset",
    division: "Pengembangan SDM",
    semester: "Semester 4",
    quote: "Data refleksi diri membantu kita merancang program yang tepat sasaran.",
    initials: "RM",
    accent: "teal",
  },
];

export const peerCounselors: PeerCounselor[] = [
  {
    id: "cs-dosen-1",
    name: "Dr. H. Ahmad Fauzi, M.Pd., Kons.",
    email: "ahmad.fauzi@ibntegal.ac.id",
    kategori: "Dosen",
    foto_url: createAvatarDataUrl("AF", "#064e3b", "#047857", "#fbbf24", "male", true),
    gelar_atau_semester: "M.Pd., Kons.",
    spesialisasi: "Konseling Karir, Akademik & Keluarga Islami",
    focusAreas: ["Konseling Karir & Akademik", "Etika & Spiritual", "Rencana Studi Lanjut"],
    bio: "Dosen Program Studi BKPI yang berpengalaman dalam bimbingan karir mahasiswa, penyelesaian hambatan akademik, dan pendekatan konseling berbasis nilai Islam.",
    schedule: "Senin & Kamis • 10.00 – 14.00 WIB",
    methods: ["Offline", "Online"],
    is_active: true,
    available: true,
    semester: "M.Pd., Kons.",
    sessionsCompleted: 94,
    avatarBg: "from-emerald-800 to-emerald-950",
    initials: "AF",
    gender: "male",
  },
  {
    id: "cs-dosen-2",
    name: "Hj. Siti Maryam, M.Psi., Psikolog",
    email: "siti.maryam@ibntegal.ac.id",
    kategori: "Dosen",
    foto_url: createAvatarDataUrl("SM", "#065f46", "#0f766e", "#facc15", "female", true),
    gelar_atau_semester: "M.Psi., Psikolog",
    spesialisasi: "Kesehatan Mental Klinis & Regulasi Emosi",
    focusAreas: ["Kecemasan & Stres Berat", "Trauma & Pemulihan Diri", "Kesehatan Mental"],
    bio: "Dosen pembimbing layanan konseling BKPI dengan fokus asesmen psikologis mendalam, penanganan kecemasan, serta penguatan resiliensi mental mahasiswa.",
    schedule: "Selasa & Jumat • 09.00 – 13.00 WIB",
    methods: ["Offline", "Online"],
    is_active: true,
    available: true,
    semester: "M.Psi., Psikolog",
    sessionsCompleted: 82,
    avatarBg: "from-emerald-700 to-teal-900",
    initials: "SM",
    gender: "female",
  },
  {
    id: "cs-dosen-3",
    name: "M. Luthfi Hakim, M.Pd.",
    email: "luthfi.hakim@ibntegal.ac.id",
    kategori: "Dosen",
    foto_url: createAvatarDataUrl("LH", "#115e59", "#064e3b", "#fbbf24", "male", true),
    gelar_atau_semester: "M.Pd.",
    spesialisasi: "Konseling Pendidikan & Motivasi Skripsi",
    focusAreas: ["Stres Skripsi", "Motivasi Akademik", "Pengembangan Diri"],
    bio: "Mendampingi mahasiswa tingkat akhir yang mengalami hambatan penulisan tugas akhir serta kebingungan menentukan topik penelitian BKPI.",
    schedule: "Rabu • 13.00 – 16.00 WIB",
    methods: ["Offline"],
    is_active: false,
    available: false,
    semester: "M.Pd.",
    sessionsCompleted: 64,
    avatarBg: "from-teal-800 to-emerald-900",
    initials: "LH",
    gender: "male",
  },
  {
    id: "cs-1",
    name: "Nabila Zahra K.",
    email: "nabila.zahra@student.ibntegal.ac.id",
    kategori: "Konselor Sebaya",
    foto_url: createAvatarDataUrl("NZ", "#10b981", "#0d9488", "#fde047", "female", false),
    gelar_atau_semester: "Semester 6",
    spesialisasi: "Manajemen Waktu & Pencegahan Burnout Kuliah",
    focusAreas: ["Kecemasan Akademik", "Manajemen Waktu", "Burnout Kuliah"],
    bio: "Aktif mendampingi mahasiswa baru dan tingkat akhir dalam menyusun ritme belajar yang sehat serta mengatasi kelelahan akademik.",
    schedule: "Senin & Rabu • 13.00 – 16.00 WIB",
    methods: ["Online", "Offline"],
    is_active: true,
    available: true,
    semester: "Semester 6",
    sessionsCompleted: 46,
    avatarBg: "from-emerald-500 to-teal-600",
    initials: "NZ",
    gender: "female",
  },
  {
    id: "cs-2",
    name: "Ahmad Syauqi F.",
    email: "ahmad.syauqi@student.ibntegal.ac.id",
    kategori: "Konselor Sebaya",
    foto_url: createAvatarDataUrl("AS", "#059669", "#ca8a04", "#fef08a", "male", false),
    gelar_atau_semester: "Semester 6",
    spesialisasi: "Adaptasi Lingkungan Kampus & Relasi Sosial",
    focusAreas: ["Kepercayaan Diri", "Adaptasi Kampus", "Relasi Pertemanan"],
    bio: "Berfokus pada pendekatan konseling sebaya yang santai dan suportif untuk membantu mahasiswa merasa nyaman di lingkungan sosial.",
    schedule: "Selasa & Kamis • 14.00 – 17.00 WIB",
    methods: ["Online", "Offline"],
    is_active: true,
    available: true,
    semester: "Semester 6",
    sessionsCompleted: 38,
    avatarBg: "from-teal-500 to-emerald-600",
    initials: "AS",
    gender: "male",
  },
  {
    id: "cs-3",
    name: "Fathimah Azzahra",
    email: "fathimah.azzahra@student.ibntegal.ac.id",
    kategori: "Konselor Sebaya",
    foto_url: createAvatarDataUrl("FA", "#047857", "#15803d", "#fde047", "female", false),
    gelar_atau_semester: "Semester 7",
    spesialisasi: "Regulasi Emosi & Konseling Sebaya Islami",
    focusAreas: ["Regulasi Emosi", "Overthinking", "Konseling Islami"],
    bio: "Memadukan teknik mendengarkan aktif dengan pendekatan ketenangan diri dan nilai spiritual Islami untuk meredakan kegelisahan.",
    schedule: "Senin & Jumat • 09.30 – 12.00 WIB",
    methods: ["Online", "Offline"],
    is_active: true,
    available: true,
    semester: "Semester 7",
    sessionsCompleted: 52,
    avatarBg: "from-emerald-600 to-green-700",
    initials: "FA",
    gender: "female",
  },
  {
    id: "cs-4",
    name: "Bagus Setyawan",
    email: "bagus.setyawan@student.ibntegal.ac.id",
    kategori: "Konselor Sebaya",
    foto_url: createAvatarDataUrl("BS", "#d97706", "#059669", "#fef9c3", "male", false),
    gelar_atau_semester: "Semester 5",
    spesialisasi: "Konseling Karir & Keseimbangan Organisasi",
    focusAreas: ["Perencanaan Karier", "Motivasi Belajar", "Organisasi"],
    bio: "Siap berdiskusi tentang kebingungan arah karier, menyeimbangkan kuliah dengan organisasi, dan membangun kebiasaan positif.",
    schedule: "Rabu & Jumat • 15.00 – 17.30 WIB",
    methods: ["Online"],
    is_active: true,
    available: true,
    semester: "Semester 5",
    sessionsCompleted: 29,
    avatarBg: "from-amber-500 to-emerald-600",
    initials: "BS",
    gender: "male",
  },
  {
    id: "cs-5",
    name: "Laila Rahmadani",
    email: "laila.rahmadani@student.ibntegal.ac.id",
    kategori: "Konselor Sebaya",
    foto_url: createAvatarDataUrl("LR", "#16a34a", "#065f46", "#fde047", "female", false),
    gelar_atau_semester: "Semester 7",
    spesialisasi: "Self-Esteem & Pendampingan Tugas Akhir",
    focusAreas: ["Dinamika Keluarga", "Self-Esteem", "Stres Skripsi"],
    bio: "Berpengalaman mendampingi mahasiswa tingkat akhir yang sedang menghadapi tekanan tugas akhir maupun tantangan personal.",
    schedule: "Selasa & Sabtu • 10.00 – 13.00 WIB",
    methods: ["Online", "Offline"],
    is_active: false,
    available: false,
    semester: "Semester 7",
    sessionsCompleted: 61,
    avatarBg: "from-green-500 to-emerald-700",
    initials: "LR",
    gender: "female",
  },
];

export const initialCounselingRequests: CounselingRequest[] = [
  {
    id: "REQ-2026-001",
    studentName: "Rani Kusuma Dewi",
    nim: "241103018",
    semester: "Semester 5",
    noWaKlien: "6285712345601",
    counselorId: "cs-1",
    counselorName: "Nabila Zahra K.",
    counselorCategory: "Konselor Sebaya",
    noWaKonselor: "6285799001122",
    date: "2026-11-28",
    timeSlot: "14.00 WIB",
    method: "Offline",
    topic: "Burnout Kuliah",
    concern:
      "Akhir-akhir ini merasa sangat lelah membagi waktu antara tugas mata kuliah dan kepanitiaan, jadi sulit fokus saat di kelas.",
    lokasiAtauLink: "",
    catatanKonselor: "",
    status: "Menunggu",
    createdAt: "25 Nov 2026, 10:15",
  },
  {
    id: "REQ-2026-002",
    studentName: "M. Ilham Saputra",
    nim: "251103042",
    semester: "Semester 3",
    noWaKlien: "6285712345602",
    counselorId: "cs-dosen-1",
    counselorName: "Dr. H. Ahmad Fauzi, M.Pd., Kons.",
    counselorCategory: "Dosen",
    noWaKonselor: "6281228009911",
    date: "2026-11-29",
    timeSlot: "10.30 WIB",
    method: "Offline",
    topic: "Konseling Karir & Akademik",
    concern:
      "Ingin berkonsultasi mengenai peminatan riset BKPI dan rencana pengembangan karir sebagai konselor sekolah.",
    lokasiAtauLink: "Ruang Konseling BKPI Lt. 2 Gedung FTK IBN",
    catatanKonselor: "Silakan hadir 10 menit sebelum sesi dimulai.",
    status: "Disetujui",
    createdAt: "24 Nov 2026, 16:40",
  },
  {
    id: "REQ-2026-003",
    studentName: "Putri Maharani",
    nim: "231103009",
    semester: "Semester 7",
    noWaKlien: "6285712345603",
    counselorId: "cs-3",
    counselorName: "Fathimah Azzahra",
    counselorCategory: "Konselor Sebaya",
    noWaKonselor: "6285799003344",
    date: "2026-12-01",
    timeSlot: "13.30 WIB",
    method: "Online",
    topic: "Overthinking",
    concern:
      "Sering merasa cemas memikirkan rencana setelah lulus dan progres proposal skripsi yang terasa lambat.",
    lokasiAtauLink: "https://meet.google.com/bkp-ibn-sesi",
    catatanKonselor: "Jadwal digeser ke Selasa siang menyesuaikan perkuliahan.",
    status: "Dijadwalkan Ulang",
    createdAt: "25 Nov 2026, 19:05",
  },
  {
    id: "REQ-2026-004",
    studentName: "Fajar Ramadhan",
    nim: "241103055",
    semester: "Semester 5",
    noWaKlien: "6285712345604",
    counselorId: "cs-4",
    counselorName: "Bagus Setyawan",
    counselorCategory: "Konselor Sebaya",
    noWaKonselor: "6285799004455",
    date: "2026-11-22",
    timeSlot: "15.30 WIB",
    method: "Online",
    topic: "Motivasi Belajar",
    concern:
      "Ingin berdiskusi cara membangun rutinitas belajar yang konsisten dan menemukan kembali semangat kuliah.",
    lokasiAtauLink: "https://meet.google.com/hmps-bkpi-04",
    catatanKonselor: "Sesi berjalan lancar, evaluasi progres 2 minggu ke depan.",
    status: "Selesai",
    createdAt: "20 Nov 2026, 09:20",
  },
];

export const initialQuestionnaires: Questionnaire[] = [
  {
    id: "angket-kesehatan-mental",
    title: "Skala Kesehatan Mental & Kesejahteraan Mahasiswa",
    shortTitle: "Skala Kesehatan Mental",
    category: "Kesehatan Mental",
    description:
      "Instrumen refleksi singkat untuk memetakan kondisi emosional, kualitas istirahat, dan ketenangan psikologis Anda selama menjalani perkuliahan bulan ini.",
    estimatedMinutes: 4,
    respondentsCount: 218,
    isActive: true,
    badgeColor: "emerald",
    questions: [
      {
        id: "km-1",
        text: "Saya merasa mampu mengelola perasaan cemas atau tertekan saat menghadapi tugas kuliah yang menumpuk.",
        aspect: "Regulasi Emosi",
      },
      {
        id: "km-2",
        text: "Dalam dua minggu terakhir, kualitas tidur dan istirahat saya terasa cukup untuk memulihkan energi.",
        aspect: "Kesehatan Fisik & Istirahat",
      },
      {
        id: "km-3",
        text: "Saya masih dapat menikmati aktivitas harian atau hobi yang biasanya membuat saya senang.",
        aspect: "Kesejahteraan Positif",
      },
      {
        id: "km-4",
        text: "Saya merasa memiliki teman atau lingkungan yang aman untuk berbagi cerita ketika sedang mengalami kesulitan.",
        aspect: "Dukungan Sosial",
      },
      {
        id: "km-5",
        text: "Saya dapat memusatkan perhatian dengan baik saat mengikuti perkuliahan maupun mengerjakan tugas mandiri.",
        aspect: "Fokus & Kognitif",
      },
      {
        id: "km-6",
        text: "Saya merasa tenang dan optimis memandang proses perkembangan diri saya di semester ini.",
        aspect: "Ketenangan Diri",
      },
    ],
  },
  {
    id: "angket-refleksi-diri",
    title: "Angket Refleksi Diri & Keseimbangan Akademik",
    shortTitle: "Refleksi Diri Akademik",
    category: "Refleksi Diri",
    description:
      "Bantu diri Anda mengevaluasi manajemen waktu, kejelasan tujuan belajar, serta keseimbangan antara kuliah, organisasi, dan kehidupan pribadi.",
    estimatedMinutes: 3,
    respondentsCount: 145,
    isActive: true,
    badgeColor: "amber",
    questions: [
      {
        id: "rd-1",
        text: "Saya memiliki jadwal belajar dan prioritas mingguan yang jelas serta realistis untuk dijalankan.",
        aspect: "Manajemen Waktu",
      },
      {
        id: "rd-2",
        text: "Saya mampu mengatakan 'tidak' pada aktivitas tambahan ketika energi dan waktu saya sudah penuh.",
        aspect: "Batasan Sehat",
      },
      {
        id: "rd-3",
        text: "Ketika mengalami kegagalan nilai atau evaluasi, saya dapat menyikapinya sebagai bahan perbaikan diri.",
        aspect: "Resiliensi",
      },
      {
        id: "rd-4",
        text: "Saya meluangkan waktu untuk refleksi spiritual atau menenangkan pikiran di tengah kesibukan kampus.",
        aspect: "Keseimbangan Batin",
      },
      {
        id: "rd-5",
        text: "Saya merasa pilihan aktivitas organisasi dan akademik saya selaras dengan tujuan masa depan saya.",
        aspect: "Arah Tujuan",
      },
    ],
  },
  {
    id: "angket-adaptasi-sosial",
    title: "Skala Adaptasi & Relasi Sosial Kampus",
    shortTitle: "Adaptasi & Relasi Sosial",
    category: "Relasi & Sosial",
    description:
      "Mengukur kenyamanan interaksi sosial, kepercayaan diri dalam berkomunikasi, serta rasa keterhubungan Anda di lingkungan kampus IBN Tegal.",
    estimatedMinutes: 3,
    respondentsCount: 94,
    isActive: true,
    badgeColor: "teal",
    questions: [
      {
        id: "as-1",
        text: "Saya merasa nyaman menyampaikan pendapat saat berdiskusi di dalam kelas maupun kelompok tugas.",
        aspect: "Komunikasi Asertif",
      },
      {
        id: "as-2",
        text: "Saya mudah menjalin komunikasi yang hangat dengan teman baru maupun kakak tingkat di prodi.",
        aspect: "Keterbukaan Sosial",
      },
      {
        id: "as-3",
        text: "Ketika terjadi perbedaan pendapat dalam tim, saya dapat menyelesaikannya tanpa merasa tertekan berkepanjangan.",
        aspect: "Resolusi Konflik",
      },
      {
        id: "as-4",
        text: "Saya merasa diterima dan dihargai sebagai bagian dari keluarga besar mahasiswa BKPI.",
        aspect: "Rasa Memiliki",
      },
    ],
  },
];


export interface GalleryItem {
  id: string;
  image_urls: string[];
  judul: string | null;
  deskripsi: string | null;
  tanggal_kegiatan: string | null;
  created_at: string;
}

function createGallerySlideSvg(
  titleHint: string,
  subtitleHint: string,
  bg1: string,
  bg2: string,
  accent: string
): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 620" width="1200" height="620">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}" />
        <stop offset="100%" stop-color="${bg2}" />
      </linearGradient>
    </defs>
    <rect width="1200" height="620" fill="url(#bg)" />
    <circle cx="1040" cy="110" r="190" fill="${accent}" fill-opacity="0.18" />
    <circle cx="150" cy="520" r="220" fill="#ffffff" fill-opacity="0.08" />
    <circle cx="620" cy="280" r="260" fill="#ffffff" fill-opacity="0.05" />
    <!-- Subtle geometric campus & counseling emblem -->
    <g opacity="0.22" fill="#ffffff">
      <rect x="820" y="210" width="220" height="150" rx="24" />
      <circle cx="930" cy="175" r="46" fill="${accent}" />
      <rect x="130" y="130" width="140" height="140" rx="32" />
    </g>
    <text x="600" y="255" text-anchor="middle" font-family="Segoe UI, Plus Jakarta Sans, sans-serif" font-weight="800" font-size="44" fill="#ffffff" opacity="0.92">${titleHint}</text>
    <text x="600" y="315" text-anchor="middle" font-family="Segoe UI, Plus Jakarta Sans, sans-serif" font-weight="600" font-size="22" fill="${accent}" opacity="0.95">${subtitleHint}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const initialGalleries: GalleryItem[] = [
  {
    id: "gal-1",
    image_urls: [
      createGallerySlideSvg(
        "Seminar Nasional Kesehatan Mental",
        "HMPS BKPI Universitas IBN Tegal • Gedung Auditorium Kampus",
        "#064e3b",
        "#059669",
        "#facc15"
      ),
      createGallerySlideSvg(
        "Pelatihan Konselor Sebaya Angkatan V",
        "Pembekalan Teknik Empati & Mendengarkan Aktif",
        "#065f46",
        "#0d9488",
        "#fde047"
      ),
    ],
    judul: "Seminar Nasional & Pelatihan Konselor Sebaya 2026",
    deskripsi:
      "Kolaborasi Dosen BKPI dan mahasiswa dalam membekali 40+ calon konselor sebaya dengan keterampilan pendampingan empatik berbasis nilai Islami.",
    tanggal_kegiatan: "2026-10-18",
    created_at: "2026-10-19T08:00:00Z",
  },
  {
    id: "gal-2",
    image_urls: [
      createGallerySlideSvg(
        "HMPS BKPI IBN TEGAL",
        "Kabinet Sinergi Harmoni • Kebersamaan Pengurus",
        "#047857",
        "#15803d",
        "#fbbf24"
      ),
    ],
    // Contoh foto murni tanpa teks (judul, tanggal, deskripsi dikosongkan)
    judul: null,
    deskripsi: null,
    tanggal_kegiatan: null,
    created_at: "2026-11-05T10:30:00Z",
  },
  {
    id: "gal-3",
    image_urls: [
      createGallerySlideSvg(
        "Bakti Sosial & Edukasi BK di Sekolah Mitra",
        "Pengabdian Masyarakat Prodi BKPI Kabupaten Tegal",
        "#115e59",
        "#059669",
        "#facc15"
      ),
    ],
    judul: "BKPI Mengabdi: Edukasi Anti-Bullying di Madrasah Mitra",
    deskripsi:
      "Mahasiswa HMPS BKPI hadir memberikan layanan bimbingan klasikal dan permainan reflektif bagi siswa-siswi di Kabupaten Tegal.",
    tanggal_kegiatan: "2026-11-12",
    created_at: "2026-11-13T09:15:00Z",
  },
];


export interface PengurusItem {
  id: string;
  nama: string;
  jabatan: string;
  divisi: string;
  motto: string | null;
  urutan: number;
  foto_url: string | null;
}

export const initialPengurusList: PengurusItem[] = [
  {
    id: "pg-1",
    nama: "Muhammad Faiz Al-Ghifari",
    jabatan: "Ketua Umum",
    divisi: "BPH",
    motto: "Setiap langkah kecil menuju kesehatan mental adalah bentuk keberanian.",
    urutan: 1,
    foto_url: createAvatarDataUrl("MF", "#064e3b", "#059669", "#fbbf24", "male", false),
  },
  {
    id: "pg-2",
    nama: "Aulia Rahmawati",
    jabatan: "Wakil Ketua Umum",
    divisi: "BPH",
    motto: "Bertumbuh bersama dalam ruang yang saling mendengar dan menguatkan.",
    urutan: 2,
    foto_url: createAvatarDataUrl("AR", "#047857", "#0d9488", "#fde047", "female", false),
  },
  {
    id: "pg-3",
    nama: "Siti Nur Halimah",
    jabatan: "Sekretaris Umum",
    divisi: "BPH",
    motto: "Tata kelola organisasi yang rapi melahirkan pelayanan yang hangat.",
    urutan: 3,
    foto_url: null, // Contoh fallback inisial saat foto belum diunggah
  },
  {
    id: "pg-4",
    nama: "Dimas Pratama Putra",
    jabatan: "Bendahara Umum",
    divisi: "BPH",
    motto: "Amanah dan transparan demi kebermanfaatan setiap program kerja.",
    urutan: 4,
    foto_url: createAvatarDataUrl("DP", "#065f46", "#16a34a", "#facc15", "male", false),
  },
  {
    id: "pg-5",
    nama: "Nabila Zahra Khairunnisa",
    jabatan: "Ketua Divisi",
    divisi: "Divisi Konseling Sebaya",
    motto: "Mendengar tanpa menghakimi adalah hadiah terbaik bagi sesama teman.",
    urutan: 5,
    foto_url: createAvatarDataUrl("NZ", "#10b981", "#0d9488", "#fde047", "female", false),
  },
  {
    id: "pg-6",
    nama: "Rizky Maulana Hakim",
    jabatan: "Ketua Divisi",
    divisi: "Divisi PSDM & Riset",
    motto: "Data refleksi diri membantu kita merancang program yang tepat sasaran.",
    urutan: 6,
    foto_url: createAvatarDataUrl("RM", "#0f766e", "#047857", "#fbbf24", "male", false),
  },
  {
    id: "pg-7",
    nama: "Zahra Amalia Putri",
    jabatan: "Ketua Divisi",
    divisi: "Divisi Kominfo",
    motto: "Menyebarkan edukasi kesehatan mental lewat karya visual yang ramah.",
    urutan: 7,
    foto_url: createAvatarDataUrl("ZA", "#059669", "#ca8a04", "#fef08a", "female", false),
  },
  {
    id: "pg-8",
    nama: "M. Farhan Hidayatullah",
    jabatan: "Anggota",
    divisi: "Divisi Kominfo",
    motto: "Hadir berkolaborasi dan berkarya positif untuk keluarga besar BKPI.",
    urutan: 8,
    foto_url: null,
  },
];
