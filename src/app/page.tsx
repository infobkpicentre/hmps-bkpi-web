import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Clock,
  MessageCircleHeart,
  GraduationCap,
} from "lucide-react";
import {
  initialOrgProfile,
  peerCounselors,
  initialQuestionnaires,
} from "@/data/mockData";
import BoardStructureSection from "@/components/BoardStructureSection";
import GalleryAutoSlider from "@/components/GalleryAutoSlider";
import CampusBrochureSection from "@/components/CampusBrochureSection";
import FaqSection from "@/components/FaqSection";

export default function LandingPage() {
  const featuredCounselors = peerCounselors
    .filter((c) => c.is_active)
    .slice(0, 4);

  return (
    <div className="bg-white">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/70 via-white to-white pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="absolute inset-0 bg-dot-emerald opacity-60 pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-amber-200/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute top-32 -left-24 w-80 h-80 bg-emerald-200/30 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-emerald-200 shadow-sm text-xs sm:text-sm font-semibold text-emerald-800">
                <Sparkles className="w-4 h-4 text-amber-500" />
                <span>{initialOrgProfile.period}</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.35rem] font-extrabold tracking-tight text-emerald-950 leading-[1.12]">
                Ruang Aman &amp; Ramah untuk{" "}
                <span className="text-emerald-600 relative inline-block">
                  Tumbuh Bersama
                  <span className="absolute left-0 -bottom-1 w-full h-2.5 bg-amber-300/60 -z-10 rounded-full" />
                </span>{" "}
                Mahasiswa BKPI
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Selamat datang di portal resmi{" "}
                <strong className="text-emerald-900 font-semibold">
                  {initialOrgProfile.fullName}
                </strong>{" "}
                — {initialOrgProfile.university}. Kami menghadirkan layanan
                konseling bersama Dosen BKPI &amp; Konselor Sebaya, refleksi
                kesehatan mental, serta program pengembangan mahasiswa yang
                hangat dan inklusif.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <Link
                  href="/konseling"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-lg shadow-emerald-600/20 transition-all hover:-translate-y-0.5"
                >
                  <HeartHandshake className="w-5 h-5 text-amber-300" />
                  Ajukan Jadwal Konseling
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/angket"
                  className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-semibold border border-amber-300/80 transition-all hover:-translate-y-0.5"
                >
                  <ClipboardCheck className="w-5 h-5 text-amber-600" />
                  Isi Angket Refleksi Diri
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs sm:text-sm text-slate-500 font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Kerahasiaan Terjaga
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-emerald-600" />
                  Didampingi Dosen BKPI &amp; Konselor Sebaya
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500" />
                  Fleksibel Online &amp; Offline
                </span>
              </div>
            </div>

            {/* Hero Visual Card */}
            <div className="lg:col-span-5">
              <div className="relative bg-white rounded-3xl p-6 sm:p-8 border border-emerald-100 shadow-xl shadow-emerald-900/5">
                {/* Floating Amber Accent Badge */}
                <div className="absolute -top-4 right-6 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-400 text-emerald-950 text-xs font-extrabold shadow-md">
                  <MessageCircleHeart className="w-3.5 h-3.5" />
                  Konselor Aktif Hari Ini
                </div>

                {/* Official Logos Pair */}
                <div className="flex items-center justify-center gap-5 py-4 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/70 rounded-2xl border border-emerald-100/80 mb-6">
                  <div className="relative w-24 h-24 rounded-full overflow-hidden ring-4 ring-white shadow-md bg-white">
                    <Image
                      src="/images/logo-hmps-bkpi.jpg"
                      alt="Logo HMPS BKPI IBN Tegal"
                      fill
                      className="object-cover"
                      sizes="96px"
                      priority
                    />
                  </div>
                  <div className="h-14 w-px bg-emerald-200/70" />
                  <div className="relative w-24 h-24 rounded-2xl overflow-hidden ring-4 ring-white shadow-md bg-white p-2">
                    <Image
                      src="/images/logo-ibn.jpg"
                      alt="Logo Universitas IBN Tegal"
                      fill
                      className="object-contain p-1.5"
                      sizes="96px"
                      priority
                    />
                  </div>
                </div>

                <div className="text-center space-y-2 mb-6">
                  <h2 className="font-bold text-lg text-emerald-950">
                    {initialOrgProfile.name} — Universitas IBN Tegal
                  </h2>
                  <p className="text-sm text-slate-600">
                    &ldquo;{initialOrgProfile.tagline}&rdquo;
                  </p>
                </div>

                {/* Mini Stats Grid */}
                <div className="grid grid-cols-2 gap-3">
                  {initialOrgProfile.stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100 text-center"
                    >
                      <div className="text-2xl font-extrabold text-emerald-700">
                        {stat.value}
                      </div>
                      <div className="text-xs font-semibold text-emerald-950 mt-0.5">
                        {stat.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {stat.detail}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PROFIL & VISI-MISI */}
      <section id="visi-misi" className="py-20 bg-slate-50/70 border-y border-emerald-100/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
              <Compass className="w-3.5 h-3.5" />
              Tentang Kami
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
              Profil Organisasi &amp; Arah Gerak
            </h2>
            <p className="mt-3 text-slate-600">
              Mengenal lebih dekat peran HMPS BKPI sebagai jembatan kolaborasi
              akademik dan kesehatan mental di Universitas IBN Tegal.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Profil Card */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-7 sm:p-8 border border-emerald-100 shadow-sm space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Users className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-emerald-950">
                Siapa Kami?
              </h3>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                {initialOrgProfile.description}
              </p>
              <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
                {initialOrgProfile.aboutExtended}
              </p>
              <div className="pt-2 flex flex-wrap gap-2">
                {[
                  "Ramah Mahasiswa",
                  "Berbasis Nilai Islami",
                  "Aman & Rahasia",
                  "Kolaboratif",
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-100"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            {/* Visi & Misi Column */}
            <div className="lg:col-span-7 space-y-6">
              {/* Visi */}
              <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-600 to-teal-700 p-7 sm:p-8 text-white shadow-lg shadow-emerald-700/15">
                <div className="absolute top-0 right-0 w-40 h-40 bg-amber-300/20 rounded-full blur-2xl -mr-10 -mt-10" />
                <div className="relative space-y-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-amber-300 text-xs font-bold uppercase tracking-wider">
                    <Target className="w-3.5 h-3.5" />
                    Visi Organisasi
                  </div>
                  <p className="text-lg sm:text-xl font-bold leading-relaxed">
                    &ldquo;{initialOrgProfile.vision}&rdquo;
                  </p>
                </div>
              </div>

              {/* Misi */}
              <div className="bg-white rounded-3xl p-7 sm:p-8 border border-emerald-100 shadow-sm">
                <div className="flex items-center gap-2.5 mb-5">
                  <span className="w-2.5 h-7 rounded-full bg-amber-400" />
                  <h3 className="text-xl font-bold text-emerald-950">
                    Misi Utama Kami
                  </h3>
                </div>
                <ul className="space-y-4">
                  {initialOrgProfile.missions.map((mission, idx) => (
                    <li key={idx} className="flex items-start gap-3.5">
                      <span className="w-7 h-7 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        0{idx + 1}
                      </span>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {mission}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. STRUKTUR PENGURUS DINAMIS (TANPA BATAS JUMLAH) */}
      <BoardStructureSection />

      {/* 3.5. GALERI DOKUMENTASI AUTO-SLIDER */}
      <GalleryAutoSlider />

      {/* 3.8. BROSUR PENDAFTARAN KAMPUS (PMB) */}
      <CampusBrochureSection />

      {/* 4. KARTU LAYANAN KONSELING DOSEN & SEBAYA */}
      <section className="py-20 bg-gradient-to-b from-emerald-50/60 to-white border-t border-emerald-100/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-[2rem] border border-emerald-200/80 shadow-xl shadow-emerald-900/5 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              {/* Left Explanation */}
              <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center space-y-6">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold uppercase tracking-wider w-fit">
                  <HeartHandshake className="w-4 h-4 text-emerald-600" />
                  Layanan Unggulan
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold text-emerald-950 leading-tight">
                  Butuh Teman Cerita atau Bimbingan Ahli?{" "}
                  <span className="text-emerald-600">
                    Dosen BKPI &amp; Konselor Sebaya
                  </span>{" "}
                  Siap Mendengar
                </h2>
                <p className="text-slate-600 leading-relaxed">
                  Tidak perlu memikul beban sendirian. Kamu bebas memilih sesi
                  konseling bersama <strong>Dosen BKPI</strong> untuk bimbingan
                  profesional maupun bersama <strong>Konselor Sebaya</strong>{" "}
                  untuk berbagi cerita secara hangat tanpa menghakimi.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {[
                    "100% Rahasia & Aman",
                    "Pilihan Dosen & Konselor Sebaya",
                    "Bisa Online atau Tatap Muka",
                    "Tanpa Biaya (Gratis)",
                  ].map((item) => (
                    <div
                      key={item}
                      className="flex items-center gap-2 text-sm font-semibold text-emerald-900"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-2">
                  <Link
                    href="/konseling"
                    className="inline-flex items-center gap-2.5 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-md shadow-emerald-600/20 transition-all hover:-translate-y-0.5"
                  >
                    Lihat Konselor &amp; Buat Jadwal
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              {/* Right Preview of Available Counselors */}
              <div className="lg:col-span-6 bg-emerald-50/70 p-8 sm:p-10 lg:p-12 border-t lg:border-t-0 lg:border-l border-emerald-100 flex flex-col justify-center">
                <div className="flex items-center justify-between mb-5">
                  <h3 className="font-bold text-emerald-950 text-base">
                    Tim Konselor Tersedia
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                    {peerCounselors.filter((c) => c.is_active).length} Aktif
                  </span>
                </div>

                <div className="space-y-3">
                  {featuredCounselors.map((counselor) => (
                    <div
                      key={counselor.id}
                      className="bg-white rounded-2xl p-3.5 border border-emerald-100 shadow-sm flex items-center gap-3.5 hover:border-emerald-300 transition-colors"
                    >
                      <img
                        src={counselor.foto_url}
                        alt={counselor.name}
                        className="w-12 h-12 rounded-2xl object-cover shrink-0 shadow-xs ring-2 ring-emerald-100"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-sm text-emerald-950 truncate">
                            {counselor.name}
                          </h4>
                          <span
                            className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full shrink-0 ${
                              counselor.kategori === "Dosen"
                                ? "bg-emerald-800 text-white"
                                : "bg-amber-400 text-emerald-950"
                            }`}
                          >
                            {counselor.kategori}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-emerald-700 mt-0.5 truncate">
                          {counselor.gelar_atau_semester} •{" "}
                          {counselor.spesialisasi}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                <Link
                  href="/konseling"
                  className="mt-5 text-center text-sm font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center justify-center gap-1.5"
                >
                  Lihat semua {peerCounselors.length} Dosen &amp; Konselor Sebaya
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. AJAKAN MENGISI ANGKET / KUESIONER */}
      <section className="py-16 pb-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-700 p-8 sm:p-12 lg:p-14 text-white shadow-xl">
            <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-amber-400/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-16 -bottom-16 w-64 h-64 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />

            <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 space-y-4">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 border border-white/20 text-amber-300 text-xs font-bold uppercase tracking-wider">
                  <ClipboardCheck className="w-4 h-4" />
                  Angket &amp; Refleksi Diri
                </div>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
                  Bagaimana Kabar Kesehatan Mentalmu Semester Ini?
                </h2>
                <p className="text-emerald-100/90 text-base sm:text-lg max-w-2xl leading-relaxed">
                  Luangkan 3–4 menit untuk mengisi{" "}
                  <strong className="text-white">
                    Skala Kesehatan Mental &amp; Refleksi Diri
                  </strong>{" "}
                  HMPS BKPI. Dapatkan ringkasan refleksi pribadi secara langsung
                  dan bantu kami merancang program kesejahteraan mahasiswa yang
                  lebih baik.
                </p>
                <div className="flex flex-wrap gap-3 pt-1 text-xs sm:text-sm text-emerald-100">
                  {initialQuestionnaires.map((q) => (
                    <span
                      key={q.id}
                      className="px-3 py-1 rounded-full bg-white/10 border border-white/15 font-medium"
                    >
                      • {q.shortTitle}
                    </span>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 flex lg:justify-end">
                <Link
                  href="/angket"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-base shadow-lg shadow-amber-950/20 transition-all hover:-translate-y-0.5"
                >
                  Mulai Isi Angket
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. FAQ DINAMIS KONTROL ADMIN */}
      <FaqSection />
    </div>
  );
}
