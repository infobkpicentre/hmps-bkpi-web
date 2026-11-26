"use client";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Award,
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Laptop,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Phone,
  QrCode,
  Receipt,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Upload,
  UserCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import {
  peerCounselors as initialCounselors,
  type CounselorCategory,
  type PeerCounselor,
} from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { mapProfileToCounselor } from "@/lib/supabase/mappers";
import type {
  CounselingSettingsRow,
  ProfileRow,
} from "@/lib/supabase/types";
import { normalizeWaNumber } from "@/lib/whatsapp";
import {
  formatTimeInputToWib,
  generateTimeSlotsFromSchedule,
} from "@/lib/schedule";
import {
  DEFAULT_COUNSELING_SETTINGS,
  formatRupiah,
  getCounselorPricing,
  type CounselingSettingsData,
} from "@/lib/pricing";

const CUSTOM_TIME_OPTION = "__custom__";

type CategoryFilter = "Semua" | CounselorCategory;

export default function KonselingPage() {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const proofInputRef = useRef<HTMLInputElement>(null);
  const configured = isSupabaseConfigured();

  const [counselors, setCounselors] =
    useState<PeerCounselor[]>(initialCounselors);
  const [pricingSettings, setPricingSettings] =
    useState<CounselingSettingsData>(DEFAULT_COUNSELING_SETTINGS);
  const [categoryTab, setCategoryTab] = useState<CategoryFilter>("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // Booking form state
  const [studentName, setStudentName] = useState("");
  const [semester, setSemester] = useState("Semester 3");
  const [noWaKlien, setNoWaKlien] = useState("");
  const [selectedCounselorId, setSelectedCounselorId] = useState(
    initialCounselors.find((c) => c.is_active)?.id ?? initialCounselors[0].id
  );
  const [date, setDate] = useState("2026-11-30");
  const [timeSlot, setTimeSlot] = useState(
    () => generateTimeSlotsFromSchedule(initialCounselors[0]?.schedule)[0] ?? "13.00 WIB"
  );
  const [customTime, setCustomTime] = useState("13:00");
  const [method, setMethod] = useState<"Online" | "Offline">("Online");
  const [concern, setConcern] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] = useState<{
    code: string;
    studentName: string;
    counselorName: string;
    counselorCategory: CounselorCategory;
    date: string;
    timeSlot: string;
    method: "Online" | "Offline";
    nominalBayar: number;
    statusPembayaran: string;
  } | null>(null);

  // Ambil daftar konselor aktif & data klien login dari Supabase jika sudah terkonfigurasi
  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const fetchCounselorsAndUser = async () => {
      // Privasi terjaga: hanya memilih kolom profil publik konselor (tanpa no_wa / email)
      const { data: rows } = await supabase
        .from("profiles")
        .select(
          "id, nama, role, kategori_konselor, jenis_kelamin, gelar_atau_semester, spesialisasi, jadwal_ketersediaan, bio, foto_url, is_active"
        )
        .eq("role", "konselor")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (rows && rows.length > 0) {
        const mapped = (rows as ProfileRow[]).map((r) =>
          mapProfileToCounselor(r, false)
        );
        setCounselors(mapped);
        setSelectedCounselorId(mapped[0].id);
      }

      // Ambil pengaturan tarif konseling (Dosen & Konselor Sebaya)
      const { data: settingsRow } = await supabase
        .from("counseling_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (settingsRow) {
        const s = settingsRow as CounselingSettingsRow;
        setPricingSettings({
          id: 1,
          is_dosen_paid: s.is_dosen_paid,
          tarif_dosen: s.tarif_dosen,
          is_sebaya_paid: s.is_sebaya_paid,
          tarif_sebaya: s.tarif_sebaya,
          payment_info: s.payment_info,
          qris_url: s.qris_url,
        });
      }

      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        const { data: myProfile } = await supabase
          .from("profiles")
          .select("nama, gelar_atau_semester, no_wa")
          .eq("id", user.id)
          .single();

        if (myProfile?.nama) setStudentName(myProfile.nama);
        if (myProfile?.gelar_atau_semester)
          setSemester(myProfile.gelar_atau_semester);
        if (myProfile?.no_wa) setNoWaKlien(myProfile.no_wa);
      }
    };

    fetchCounselorsAndUser();
  }, [configured]);

  const totalCount = counselors.length;
  const dosenCount = counselors.filter((c) => c.kategori === "Dosen").length;
  const sebayaCount = counselors.filter(
    (c) => c.kategori === "Konselor Sebaya"
  ).length;

  const filteredCounselors = counselors.filter((c) => {
    if (categoryTab !== "Semua" && c.kategori !== categoryTab) return false;
    if (onlyAvailable && !c.is_active) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.gelar_atau_semester.toLowerCase().includes(q) ||
      c.spesialisasi.toLowerCase().includes(q) ||
      c.kategori.toLowerCase().includes(q) ||
      c.focusAreas.some((f) => f.toLowerCase().includes(q))
    );
  });

  const selectedCounselor: PeerCounselor | undefined = counselors.find(
    (c) => c.id === selectedCounselorId
  );

  const availableTimeSlots = generateTimeSlotsFromSchedule(
    selectedCounselor?.schedule
  );

  useEffect(() => {
    if (
      timeSlot !== CUSTOM_TIME_OPTION &&
      !availableTimeSlots.includes(timeSlot) &&
      availableTimeSlots.length > 0
    ) {
      setTimeSlot(availableTimeSlots[0]);
    }
  }, [selectedCounselorId, selectedCounselor?.schedule]); // eslint-disable-line react-hooks/exhaustive-deps

  const effectiveTimeSlot =
    timeSlot === CUSTOM_TIME_OPTION
      ? formatTimeInputToWib(customTime) || availableTimeSlots[0] || "13.00 WIB"
      : timeSlot;

  const selectedPricing = selectedCounselor
    ? getCounselorPricing(selectedCounselor.kategori, pricingSettings)
    : { isPaid: false, nominal: 0, badgeText: "Gratis" };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setSubmitError("Ukuran foto bukti pembayaran maksimal 5 MB.");
      return;
    }
    setSubmitError(null);
    setProofFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProofPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearProofFile = () => {
    setProofFile(null);
    setProofPreviewUrl(null);
    if (proofInputRef.current) {
      proofInputRef.current.value = "";
    }
  };

  const handleSelectCounselor = (counselor: PeerCounselor) => {
    setSelectedCounselorId(counselor.id);
    if (!counselor.methods.includes(method)) {
      setMethod(counselor.methods[0]);
    }
    setSubmittedTicket(null);
    setSubmitError(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const cleanedWa = normalizeWaNumber(noWaKlien);
    if (
      !studentName.trim() ||
      !cleanedWa ||
      !concern.trim() ||
      !selectedCounselor
    )
      return;

    const currentPricing = getCounselorPricing(
      selectedCounselor.kategori,
      pricingSettings
    );

    if (currentPricing.isPaid && !proofFile) {
      setSubmitError(
        "Layanan konselor terpilih berbayar. Mohon unggah Foto Bukti Pembayaran terlebih dahulu."
      );
      return;
    }

    if (configured) {
      const supabase = createClient();
      if (supabase) {
        setSubmitting(true);
        try {
          const {
            data: { user },
          } = await supabase.auth.getUser();

          if (!user) {
            router.push("/login?next=/konseling");
            return;
          }

          let buktiBayarUrl: string | null = null;

          // Jika berbayar, unggah bukti pembayaran ke bucket avatars (payment-proofs/<uid>/...)
          if (currentPricing.isPaid && proofFile) {
            const ext = proofFile.name.split(".").pop()?.toLowerCase() || "jpg";
            const filePath = `payment-proofs/${user.id}/${Date.now()}-bukti.${ext}`;
            const arrayBuffer = await proofFile.arrayBuffer();

            const { error: uploadErr } = await supabase.storage
              .from("avatars")
              .upload(filePath, arrayBuffer, {
                contentType: proofFile.type || "image/jpeg",
                upsert: true,
              });

            if (uploadErr) {
              setSubmitError(
                `Gagal mengunggah bukti pembayaran: ${uploadErr.message}`
              );
              return;
            }

            const { data: urlData } = supabase.storage
              .from("avatars")
              .getPublicUrl(filePath);
            buktiBayarUrl = urlData.publicUrl;
          }

          const statusPembayaran = currentPricing.isPaid
            ? "Menunggu Verifikasi"
            : "Gratis";

          const code = `BKPI-${Math.floor(1000 + Math.random() * 9000)}`;
          const { data: inserted, error } = await supabase
            .from("counseling_sessions")
            .insert({
              kode_tiket: code,
              klien_id: user.id,
              konselor_id: selectedCounselor.id,
              no_wa_klien: cleanedWa,
              tanggal: date,
              jam: effectiveTimeSlot,
              metode: method,
              topik: selectedCounselor.spesialisasi,
              keluhan: concern.trim(),
              nominal_bayar: currentPricing.nominal,
              bukti_bayar_url: buktiBayarUrl,
              status_pembayaran: statusPembayaran,
              status: "Menunggu",
            })
            .select("kode_tiket")
            .single();

          if (error) {
            setSubmitError(error.message);
            return;
          }

          setSubmittedTicket({
            code: inserted?.kode_tiket ?? code,
            studentName: studentName.trim(),
            counselorName: selectedCounselor.name,
            counselorCategory: selectedCounselor.kategori,
            date,
            timeSlot: effectiveTimeSlot,
            method,
            nominalBayar: currentPricing.nominal,
            statusPembayaran,
          });
          clearProofFile();
        } finally {
          setSubmitting(false);
        }
        return;
      }
    }

    const code = `BKPI-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedTicket({
      code,
      studentName: studentName.trim(),
      counselorName: selectedCounselor.name,
      counselorCategory: selectedCounselor.kategori,
      date,
      timeSlot: effectiveTimeSlot,
      method,
      nominalBayar: currentPricing.nominal,
      statusPembayaran: currentPricing.isPaid ? "Menunggu Verifikasi" : "Gratis",
    });
    clearProofFile();
  };

  const handleReset = () => {
    setSubmittedTicket(null);
    setConcern("");
  };

  return (
    <div className="bg-slate-50/50 min-h-screen pb-24">
      {/* Page Header */}
      <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50/50 border-b border-emerald-100/70 pt-12 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
              <HeartHandshake className="w-4 h-4 text-emerald-600" />
              Layanan Konseling HMPS BKPI
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
              Pilih Dosen BKPI atau Konselor Sebaya &amp; Jadwalkan Sesi
            </h1>
            <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
              Kami menyediakan pendampingan dari{" "}
              <strong className="text-emerald-900">Dosen BKPI</strong> untuk
              konseling akademik, karir, dan klinis, serta{" "}
              <strong className="text-emerald-900">Konselor Sebaya</strong>{" "}
              untuk teman cerita sesama mahasiswa. Seluruh sesi dijaga
              kerahasiaannya dan gratis bagi mahasiswa Universitas IBN Tegal.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-semibold text-emerald-800 shadow-xs">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Privasi Nomor WA Konselor Terlindungi
              </span>
              <Link
                href="/dashboard-klien"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs font-extrabold shadow-xs transition-colors"
              >
                <ClipboardList className="w-4 h-4" />
                Cek Status &amp; Riwayat Konseling Saya
              </Link>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: DAFTAR KONSELOR DENGAN TAB KATEGORI */}
          <div className="lg:col-span-7 space-y-6">
            {/* Category Filter Tabs */}
            <div className="bg-white p-2 rounded-2xl border border-emerald-100 shadow-xs flex flex-wrap sm:flex-nowrap gap-2">
              <button
                type="button"
                onClick={() => setCategoryTab("Semua")}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  categoryTab === "Semua"
                    ? "bg-emerald-600 text-white shadow-sm"
                    : "bg-slate-50 text-emerald-950 hover:bg-emerald-50 hover:text-emerald-800 border border-slate-200/70"
                }`}
              >
                <Users
                  className={`w-4 h-4 ${
                    categoryTab === "Semua"
                      ? "text-amber-300"
                      : "text-emerald-600"
                  }`}
                />
                <span
                  className={
                    categoryTab === "Semua" ? "text-white" : "text-emerald-950"
                  }
                >
                  Semua
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    categoryTab === "Semua"
                      ? "bg-white text-emerald-800"
                      : "bg-emerald-100 text-emerald-800"
                  }`}
                >
                  {totalCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCategoryTab("Dosen")}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  categoryTab === "Dosen"
                    ? "bg-emerald-900 text-white shadow-sm"
                    : "bg-slate-50 text-emerald-950 hover:bg-emerald-50 hover:text-emerald-900 border border-slate-200/70"
                }`}
              >
                <GraduationCap
                  className={`w-4 h-4 ${
                    categoryTab === "Dosen"
                      ? "text-amber-300"
                      : "text-emerald-800"
                  }`}
                />
                <span
                  className={
                    categoryTab === "Dosen" ? "text-white" : "text-emerald-950"
                  }
                >
                  Dosen BKPI
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    categoryTab === "Dosen"
                      ? "bg-amber-400 text-emerald-950"
                      : "bg-emerald-100 text-emerald-900"
                  }`}
                >
                  {dosenCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setCategoryTab("Konselor Sebaya")}
                className={`flex-1 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  categoryTab === "Konselor Sebaya"
                    ? "bg-amber-400 text-emerald-950 shadow-sm"
                    : "bg-slate-50 text-emerald-950 hover:bg-amber-50 hover:text-amber-950 border border-slate-200/70"
                }`}
              >
                <HeartHandshake
                  className={`w-4 h-4 ${
                    categoryTab === "Konselor Sebaya"
                      ? "text-emerald-950"
                      : "text-amber-600"
                  }`}
                />
                <span className="text-emerald-950">Konselor Sebaya</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                    categoryTab === "Konselor Sebaya"
                      ? "bg-emerald-900 text-white"
                      : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {sebayaCount}
                </span>
              </button>
            </div>

            {/* Header Count & Availability Filter */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-emerald-950">
                  {categoryTab === "Semua"
                    ? "Daftar Seluruh Konselor"
                    : categoryTab === "Dosen"
                    ? "Daftar Dosen Konselor BKPI"
                    : "Daftar Konselor Sebaya"}{" "}
                  ({filteredCounselors.length})
                </h2>
                <p className="text-sm text-slate-500">
                  Klik tombol pilih pada kartu untuk mengisi formulir jadwal
                  secara otomatis.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none bg-white px-3.5 py-2 rounded-xl border border-slate-200 shadow-2xs">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="rounded border-emerald-300 text-emerald-600 focus:ring-emerald-500"
                />
                Hanya yang jadwalnya aktif
              </label>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama konselor, gelar/semester, atau spesialisasi..."
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 shadow-xs"
              />
            </div>

            {/* Counselor Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {filteredCounselors.map((counselor) => {
                const isSelected = selectedCounselorId === counselor.id;
                const isDosen = counselor.kategori === "Dosen";
                const cardPricing = getCounselorPricing(
                  counselor.kategori,
                  pricingSettings
                );

                return (
                  <div
                    key={counselor.id}
                    className={`rounded-3xl bg-white p-5 border transition-all duration-200 flex flex-col justify-between ${
                      isSelected
                        ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-md"
                        : "border-slate-200/80 hover:border-emerald-300 shadow-xs hover:shadow-md"
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold tracking-wide shadow-2xs ${
                              isDosen
                                ? "bg-emerald-800 text-white border border-emerald-900"
                                : "bg-amber-400 text-emerald-950 border border-amber-500/30"
                            }`}
                          >
                            {isDosen ? (
                              <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
                            ) : (
                              <HeartHandshake className="w-3.5 h-3.5 text-emerald-900" />
                            )}
                            {counselor.kategori}
                          </span>

                          {/* Badge Status Biaya Dinamis (Gratis vs Nominal Tarif) */}
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold border ${
                              cardPricing.isPaid
                                ? "bg-amber-50 text-amber-950 border-amber-300"
                                : "bg-emerald-100 text-emerald-800 border-emerald-200"
                            }`}
                          >
                            <Wallet className="w-3 h-3" />
                            {cardPricing.badgeText}
                          </span>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            counselor.is_active
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-slate-100 text-slate-500 border border-slate-200"
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              counselor.is_active
                                ? "bg-emerald-500 animate-pulse"
                                : "bg-slate-400"
                            }`}
                          />
                          {counselor.is_active ? "Jadwal Aktif" : "Nonaktif"}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 mb-4">
                        <div className="relative shrink-0">
                          <img
                            src={counselor.foto_url}
                            alt={counselor.name}
                            className={`w-16 h-16 rounded-2xl object-cover shadow-sm ring-2 ${
                              isDosen
                                ? "ring-emerald-700/30"
                                : "ring-amber-400/50"
                            }`}
                          />
                          <span
                            className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${
                              counselor.is_active
                                ? "bg-emerald-500"
                                : "bg-slate-400"
                            }`}
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <h3 className="font-extrabold text-base text-emerald-950 leading-snug">
                            {counselor.name}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                              {counselor.gelar_atau_semester}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100 mb-3.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-0.5">
                          <Award className="w-3.5 h-3.5 text-amber-500" />
                          Spesialisasi Utama
                        </div>
                        <p className="text-xs sm:text-sm font-bold text-emerald-950">
                          {counselor.spesialisasi}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3.5">
                        {counselor.bio}
                      </p>

                      <div className="mb-4">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Fokus Topik &amp; Keahlian
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {counselor.focusAreas.map((topic) => (
                            <span
                              key={topic}
                              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/70"
                            >
                              {topic}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          {counselor.schedule}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!counselor.is_active}
                        onClick={() => handleSelectCounselor(counselor)}
                        className={`w-full py-2.5 px-4 rounded-xl text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 ${
                          !counselor.is_active
                            ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                            : isSelected
                            ? "bg-emerald-600 text-white shadow-sm"
                            : "bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 hover:border-emerald-600"
                        }`}
                      >
                        <UserCheck className="w-4 h-4" />
                        {!counselor.is_active
                          ? "Jadwal Sedang Nonaktif"
                          : isSelected
                          ? "Terpilih di Formulir"
                          : "Pilih Konselor Ini"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: FORM PENGAJUAN JADWAL KONSELING */}
          <div ref={formRef} className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-3xl border border-emerald-200/80 shadow-xl shadow-emerald-900/5 overflow-hidden">
              <div className="bg-gradient-to-r from-emerald-700 to-teal-700 p-6 text-white">
                <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider mb-1">
                  <MessageSquareHeart className="w-4 h-4" />
                  Formulir Pengajuan
                </div>
                <h2 className="text-xl font-extrabold">
                  Ajukan Jadwal Konseling
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 mt-1">
                  Pilih Dosen BKPI atau Konselor Sebaya, lalu tentukan jadwal
                  sesimu.
                </p>
              </div>

              {submittedTicket ? (
                <div className="p-6 sm:p-8 text-center space-y-5">
                  <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-9 h-9" />
                  </div>
                  <div>
                    <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold mb-2">
                      Kode Tiket: {submittedTicket.code}
                    </span>
                    <h3 className="text-xl font-extrabold text-emerald-950">
                      Pengajuan Berhasil Dikirim!
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      Terima kasih,{" "}
                      <strong>{submittedTicket.studentName}</strong>. Permintaan
                      sesi konselingmu sudah tercatat secara aman.
                    </p>
                  </div>

                  <div className="bg-emerald-50/70 rounded-2xl p-4 text-left space-y-2.5 border border-emerald-100 text-sm">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Konselor</span>
                      <span className="font-bold text-emerald-950 text-right">
                        {submittedTicket.counselorName}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Kategori</span>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          submittedTicket.counselorCategory === "Dosen"
                            ? "bg-emerald-800 text-white"
                            : "bg-amber-400 text-emerald-950"
                        }`}
                      >
                        {submittedTicket.counselorCategory}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Jadwal</span>
                      <span className="font-bold text-emerald-950">
                        {submittedTicket.date} • {submittedTicket.timeSlot}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Metode</span>
                      <span className="font-bold text-emerald-700">
                        {submittedTicket.method}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">Biaya Sesi</span>
                      <span
                        className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${
                          submittedTicket.nominalBayar > 0
                            ? "bg-amber-100 text-amber-950 border border-amber-300"
                            : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {submittedTicket.nominalBayar > 0
                          ? `${formatRupiah(submittedTicket.nominalBayar)} (${submittedTicket.statusPembayaran})`
                          : "Gratis"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <Link
                      href="/dashboard-klien"
                      className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-colors inline-flex items-center justify-center gap-2"
                    >
                      <ClipboardList className="w-4 h-4 text-amber-300" />
                      Pantau Status &amp; WA di Riwayat Saya
                    </Link>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition-colors"
                    >
                      Ajukan Jadwal Lainnya
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                  {submitError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  {selectedCounselor && (
                    <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={selectedCounselor.foto_url}
                          alt={selectedCounselor.name}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-2xs"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                                selectedCounselor.kategori === "Dosen"
                                  ? "bg-emerald-800 text-white"
                                  : "bg-amber-400 text-emerald-950"
                              }`}
                            >
                              {selectedCounselor.kategori}
                            </span>
                            <span className="text-[11px] font-semibold text-emerald-700">
                              {selectedCounselor.gelar_atau_semester}
                            </span>
                          </div>
                          <p className="text-xs sm:text-sm font-extrabold text-emerald-950 truncate mt-0.5">
                            {selectedCounselor.name}
                          </p>
                        </div>
                      </div>

                      {/* Badge Status Biaya di Form */}
                      <span
                        className={`shrink-0 px-3 py-1 rounded-full text-xs font-extrabold border ${
                          selectedPricing.isPaid
                            ? "bg-amber-100 text-amber-950 border-amber-300"
                            : "bg-emerald-100 text-emerald-800 border-emerald-200"
                        }`}
                      >
                        {selectedPricing.badgeText}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Nama / Inisial Mahasiswa *
                      </label>
                      <input
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="Misal: Aisyah / A.P."
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        Semester
                      </label>
                      <select
                        value={semester}
                        onChange={(e) => setSemester(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                          <option key={s} value={`Semester ${s}`}>
                            Sem {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5 text-emerald-600" />
                        Nomor WhatsApp Aktif (Awalan 62) *
                      </span>
                    </label>
                    <input
                      type="tel"
                      required
                      value={noWaKlien}
                      onChange={(e) => setNoWaKlien(e.target.value)}
                      onBlur={() => setNoWaKlien(normalizeWaNumber(noWaKlien))}
                      placeholder="Contoh: 6285712345678"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                    <p className="text-[11px] text-slate-400 mt-1">
                      Digunakan konselor terpilih untuk mengirim konfirmasi
                      jadwal sesi.
                    </p>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Pilih Konselor (Dosen / Konselor Sebaya) *
                    </label>
                    <select
                      value={selectedCounselorId}
                      onChange={(e) => setSelectedCounselorId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white font-medium text-emerald-950 focus:outline-none focus:border-emerald-500"
                    >
                      <optgroup label="Dosen BKPI">
                        {counselors
                          .filter((c) => c.kategori === "Dosen")
                          .map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              disabled={!c.is_active}
                            >
                              [Dosen] {c.name} ({c.gelar_atau_semester})
                              {!c.is_active ? " — Nonaktif" : ""}
                            </option>
                          ))}
                      </optgroup>
                      <optgroup label="Konselor Sebaya">
                        {counselors
                          .filter((c) => c.kategori === "Konselor Sebaya")
                          .map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              disabled={!c.is_active}
                            >
                              [Sebaya] {c.name} ({c.gelar_atau_semester})
                              {!c.is_active ? " — Nonaktif" : ""}
                            </option>
                          ))}
                      </optgroup>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                          Tanggal Konseling *
                        </span>
                      </label>
                      <input
                        type="date"
                        required
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-emerald-600" />
                          Jam Pilihan *
                        </span>
                      </label>
                      <select
                        value={timeSlot}
                        onChange={(e) => setTimeSlot(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:border-emerald-500"
                      >
                        {availableTimeSlots.map((slot) => (
                          <option key={slot} value={slot}>
                            {slot}
                          </option>
                        ))}
                        <option value={CUSTOM_TIME_OPTION}>
                          Jam lainnya (pilih manual)...
                        </option>
                      </select>

                      {timeSlot === CUSTOM_TIME_OPTION && (
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="time"
                            required
                            value={customTime}
                            onChange={(e) => setCustomTime(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-xl border border-emerald-300 text-sm bg-emerald-50/40 focus:outline-none focus:border-emerald-500"
                          />
                          <span className="text-xs font-bold text-emerald-800 shrink-0">
                            WIB
                          </span>
                        </div>
                      )}

                      {selectedCounselor?.schedule && (
                        <p className="text-[11px] text-emerald-700 font-medium mt-1.5">
                          Jadwal aktif konselor:{" "}
                          <span className="font-bold">
                            {selectedCounselor.schedule}
                          </span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Metode Konseling *
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setMethod("Online")}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                          method === "Online"
                            ? "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20"
                            : "border-slate-200 hover:border-emerald-300 bg-white"
                        }`}
                      >
                        <Laptop
                          className={`w-5 h-5 shrink-0 ${
                            method === "Online"
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-emerald-950">
                            Online
                          </div>
                          <div className="text-[11px] text-slate-500">
                            GMeet / Chat
                          </div>
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => setMethod("Offline")}
                        className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 ${
                          method === "Offline"
                            ? "border-emerald-500 bg-emerald-50/80 ring-2 ring-emerald-500/20"
                            : "border-slate-200 hover:border-emerald-300 bg-white"
                        }`}
                      >
                        <MapPin
                          className={`w-5 h-5 shrink-0 ${
                            method === "Offline"
                              ? "text-emerald-600"
                              : "text-slate-400"
                          }`}
                        />
                        <div>
                          <div className="text-xs font-bold text-emerald-950">
                            Offline
                          </div>
                          <div className="text-[11px] text-slate-500">
                            Ruang BKPI IBN
                          </div>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Ceritakan Singkat Keluhan atau Topik *
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={concern}
                      onChange={(e) => setConcern(e.target.value)}
                      placeholder="Tuliskan secara singkat hal yang sedang kamu rasakan atau ingin diskusikan..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 resize-none"
                    />
                  </div>

                  {/* Bagian Pembayaran Dinamis: Hanya tampil jika kategori konselor yang dipilih sedang Berbayar */}
                  {selectedPricing.isPaid && (
                    <div className="p-4 rounded-2xl bg-amber-50/80 border border-amber-300/80 space-y-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-950">
                          <CreditCard className="w-4 h-4 text-amber-600" />
                          Informasi Pembayaran Sesi
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-800 text-white text-xs font-extrabold">
                          {formatRupiah(selectedPricing.nominal)} / sesi
                        </span>
                      </div>

                      {pricingSettings.payment_info && (
                        <div className="p-3 rounded-xl bg-white border border-amber-200 text-xs text-slate-700 whitespace-pre-line leading-relaxed font-medium">
                          {pricingSettings.payment_info}
                        </div>
                      )}

                      {pricingSettings.qris_url && (
                        <div className="p-3 rounded-xl bg-white border border-amber-200 flex flex-col items-center gap-2">
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800">
                            <QrCode className="w-3.5 h-3.5" />
                            Scan QRIS Resmi HMPS BKPI
                          </span>
                          <img
                            src={pricingSettings.qris_url}
                            alt="QRIS Pembayaran HMPS BKPI"
                            className="max-h-48 w-auto object-contain rounded-lg"
                          />
                        </div>
                      )}

                      {/* Upload Foto Bukti Pembayaran (Wajib saat berbayar) */}
                      <div>
                        <label className="block text-xs font-bold text-emerald-950 mb-1.5">
                          <span className="inline-flex items-center gap-1">
                            <Receipt className="w-3.5 h-3.5 text-emerald-700" />
                            Unggah Foto Bukti Pembayaran *
                          </span>
                        </label>
                        <input
                          ref={proofInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          required={selectedPricing.isPaid}
                          onChange={handleProofFileChange}
                          className="hidden"
                          id="payment-proof-upload"
                        />

                        {proofPreviewUrl ? (
                          <div className="p-3 rounded-xl bg-white border border-emerald-300 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <img
                                src={proofPreviewUrl}
                                alt="Preview Bukti Bayar"
                                className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-emerald-900 truncate">
                                  {proofFile?.name}
                                </p>
                                <p className="text-[11px] text-emerald-600">
                                  Siap diunggah (Status: Menunggu Verifikasi)
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={clearProofFile}
                              className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label
                            htmlFor="payment-proof-upload"
                            className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-white hover:bg-emerald-50 border-2 border-dashed border-amber-400 text-xs font-extrabold text-emerald-950 cursor-pointer transition-colors"
                          >
                            <Upload className="w-4 h-4 text-emerald-600" />
                            Pilih Foto Bukti Transfer (JPG/PNG)
                          </label>
                        )}
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Menyimpan Sesi Konseling...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 text-amber-300" />
                        Kirim Pengajuan Konseling
                      </>
                    )}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
