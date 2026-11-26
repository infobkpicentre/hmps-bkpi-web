"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  CalendarClock,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  GraduationCap,
  HeartHandshake,
  Laptop,
  Link2,
  MapPin,
  MessageCircle,
  Receipt,
  RefreshCw,
  Save,
  ShieldCheck,
  Trash2,
  UserCheck,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  CounselingSessionRow,
  PaymentStatus,
  ProfileRow,
  SessionStatus,
} from "@/lib/supabase/types";
import { buildCounselorToClientWaUrl, normalizeWaNumber } from "@/lib/whatsapp";
import { formatRupiah } from "@/lib/pricing";
import PaymentProofModal from "@/components/PaymentProofModal";
import {
  initialCounselingRequests,
  peerCounselors,
} from "@/data/mockData";

interface SessionDraft {
  tanggal: string;
  jam: string;
  lokasi_atau_link: string;
  catatan_konselor: string;
}

export default function KonselorDashboardPage() {
  const configured = isSupabaseConfigured();

  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [sessions, setSessions] = useState<CounselingSessionRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, SessionDraft>>({});
  const [statusFilter, setStatusFilter] = useState<"Semua" | SessionStatus>(
    "Semua"
  );
  const [proofModalSes, setProofModalSes] =
    useState<CounselingSessionRow | null>(null);
  const [loading, setLoading] = useState(configured);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Fallback simulation state when .env.local isn't configured
  const [mockActive, setMockActive] = useState(true);

  const showToast = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!configured) {
      // Seed simulation rows from mockData
      const simulated: CounselingSessionRow[] = initialCounselingRequests.map(
        (r) => ({
          id: r.id,
          kode_tiket: r.id,
          klien_id: "mock-klien",
          konselor_id: r.counselorId,
          no_wa_klien: r.noWaKlien,
          tanggal: r.date,
          jam: r.timeSlot,
          metode: r.method,
          topik: r.topic,
          keluhan: r.concern,
          lokasi_atau_link: r.lokasiAtauLink ?? null,
          catatan_konselor: r.catatanKonselor ?? null,
          status: r.status,
          created_at: new Date().toISOString(),
          klien: {
            id: "mock-klien",
            nama: r.studentName,
            nim_atau_nidn: r.nim,
            gelar_atau_semester: r.semester,
            email: null,
            no_wa: r.noWaKlien,
          },
        })
      );
      setSessions(simulated);
      const initDrafts: Record<string, SessionDraft> = {};
      simulated.forEach((s) => {
        initDrafts[s.id] = {
          tanggal: s.tanggal,
          jam: s.jam,
          lokasi_atau_link: s.lokasi_atau_link ?? "",
          catatan_konselor: s.catatan_konselor ?? "",
        };
      });
      setDrafts(initDrafts);
      return;
    }

    const loadData = async () => {
      const supabase = createClient();
      if (!supabase) return;

      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: prof } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (prof) setProfile(prof as ProfileRow);

        let query = supabase
          .from("counseling_sessions")
          .select(
            "*, klien:profiles!counseling_sessions_klien_id_fkey(id, nama, nim_atau_nidn, gelar_atau_semester, email, no_wa), konselor:profiles!counseling_sessions_konselor_id_fkey(id, nama, kategori_konselor, jenis_kelamin, gelar_atau_semester)"
          )
          .order("created_at", { ascending: false });

        // Jika login sebagai konselor, filter hanya sesi miliknya (admin supervisi bisa melihat semua)
        if (prof?.role === "konselor") {
          query = query.eq("konselor_id", user.id);
        }

        const { data: rows } = await query;

        if (rows) {
          const typed = rows as CounselingSessionRow[];
          setSessions(typed);
          const initDrafts: Record<string, SessionDraft> = {};
          typed.forEach((s) => {
            initDrafts[s.id] = {
              tanggal: s.tanggal,
              jam: s.jam,
              lokasi_atau_link: s.lokasi_atau_link ?? "",
              catatan_konselor: s.catatan_konselor ?? "",
            };
          });
          setDrafts(initDrafts);
        }
      }
      setLoading(false);
    };

    loadData();
  }, [configured]);

  const updateDraftField = (
    id: string,
    field: keyof SessionDraft,
    value: string
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: {
        ...(prev[id] ?? {
          tanggal: "",
          jam: "",
          lokasi_atau_link: "",
          catatan_konselor: "",
        }),
        [field]: value,
      },
    }));
  };

  const handleToggleAvailability = async () => {
    if (!configured || !profile) {
      setMockActive((prev) => !prev);
      showToast("Status ketersediaan jadwal (simulasi) diperbarui.");
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const nextActive = !profile.is_active;
    const { error } = await supabase
      .from("profiles")
      .update({ is_active: nextActive })
      .eq("id", profile.id);

    if (!error) {
      setProfile({ ...profile, is_active: nextActive });
      showToast(
        nextActive
          ? "Jadwal Anda kini AKTIF dan tampil di halaman /konseling."
          : "Jadwal Anda kini NONAKTIF sementara."
      );
    }
  };

  const handleSaveSession = async (
    session: CounselingSessionRow,
    nextStatus: SessionStatus
  ) => {
    setErrorMsg(null);
    const currentDraft = drafts[session.id] ?? {
      tanggal: session.tanggal,
      jam: session.jam,
      lokasi_atau_link: session.lokasi_atau_link ?? "",
      catatan_konselor: session.catatan_konselor ?? "",
    };

    if (
      (nextStatus === "Disetujui" || nextStatus === "Dijadwalkan Ulang") &&
      !currentDraft.lokasi_atau_link.trim()
    ) {
      setErrorMsg(
        `Mohon isi ${
          session.metode === "Online"
            ? "Link Meeting (GMeet/Zoom)"
            : "Lokasi Ruangan Konseling"
        } terlebih dahulu sebelum mengubah status ke "${nextStatus}".`
      );
      return;
    }

    if (configured) {
      const supabase = createClient();
      if (!supabase) return;

      const { error } = await supabase
        .from("counseling_sessions")
        .update({
          tanggal: currentDraft.tanggal || session.tanggal,
          jam: currentDraft.jam || session.jam,
          lokasi_atau_link: currentDraft.lokasi_atau_link.trim() || null,
          catatan_konselor: currentDraft.catatan_konselor.trim() || null,
          status: nextStatus,
        })
        .eq("id", session.id);

      if (error) {
        setErrorMsg(`Gagal memperbarui sesi: ${error.message}`);
        return;
      }
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === session.id
          ? {
              ...s,
              tanggal: currentDraft.tanggal || s.tanggal,
              jam: currentDraft.jam || s.jam,
              lokasi_atau_link: currentDraft.lokasi_atau_link.trim() || null,
              catatan_konselor: currentDraft.catatan_konselor.trim() || null,
              status: nextStatus,
            }
          : s
      )
    );

    showToast(
      `Sesi ${session.kode_tiket} berhasil diperbarui menjadi "${nextStatus}". Silakan klik Konfirmasi via WhatsApp!`
    );
  };

  const handleVerifyPayment = async (
    sessionId: string,
    nextPaymentStatus: PaymentStatus
  ) => {
    if (configured) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase
          .from("counseling_sessions")
          .update({ status_pembayaran: nextPaymentStatus })
          .eq("id", sessionId);

        if (error) {
          setErrorMsg(`Gagal memperbarui status pembayaran: ${error.message}`);
          return;
        }
      }
    }

    setSessions((prev) =>
      prev.map((s) =>
        s.id === sessionId
          ? { ...s, status_pembayaran: nextPaymentStatus }
          : s
      )
    );
    setProofModalSes((prev) =>
      prev && prev.id === sessionId
        ? { ...prev, status_pembayaran: nextPaymentStatus }
        : prev
    );
    showToast(`Status pembayaran diperbarui menjadi "${nextPaymentStatus}".`);
  };

  const handleDeleteFinishedSession = async (session: CounselingSessionRow) => {
    if (
      !window.confirm(
        `Hapus permanen sesi selesai ${session.kode_tiket} atas nama ${session.klien?.nama ?? "Mahasiswa"}? Data & bukti bayar (jika ada) akan dihapus untuk menghemat penyimpanan.`
      )
    ) {
      return;
    }

    setErrorMsg(null);
    if (configured) {
      try {
        const res = await fetch(
          `/api/sessions?id=${encodeURIComponent(session.id)}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menghapus sesi konseling.");
          return;
        }
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menghapus sesi.");
        return;
      }
    }

    setSessions((prev) => prev.filter((s) => s.id !== session.id));
    showToast(`Sesi ${session.kode_tiket} berhasil dihapus permanen.`);
  };

  const displayCounselor = profile
    ? {
        nama: profile.nama,
        kategori: profile.kategori_konselor ?? "Konselor Sebaya",
        gelar: profile.gelar_atau_semester ?? "-",
        spesialisasi: profile.spesialisasi ?? "Bimbingan & Konseling",
        foto_url: profile.foto_url ?? peerCounselors[0].foto_url,
        is_active: profile.is_active,
      }
    : {
        nama: peerCounselors[0].name,
        kategori: peerCounselors[0].kategori,
        gelar: peerCounselors[0].gelar_atau_semester,
        spesialisasi: peerCounselors[0].spesialisasi,
        foto_url: peerCounselors[0].foto_url,
        is_active: mockActive,
      };

  const filteredSessions =
    statusFilter === "Semua"
      ? sessions
      : sessions.filter((s) => s.status === statusFilter);

  return (
    <div className="bg-slate-50/70 min-h-screen pb-24">
      <section className="bg-white border-b border-emerald-100 pt-10 pb-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <img
                src={displayCounselor.foto_url}
                alt={displayCounselor.nama}
                className="w-18 h-18 rounded-2xl object-cover ring-2 ring-emerald-600/30 shadow-sm"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold ${
                      displayCounselor.kategori === "Dosen"
                        ? "bg-emerald-800 text-white"
                        : "bg-amber-400 text-emerald-950"
                    }`}
                  >
                    {displayCounselor.kategori === "Dosen" ? (
                      <GraduationCap className="w-3.5 h-3.5 text-amber-300" />
                    ) : (
                      <HeartHandshake className="w-3.5 h-3.5" />
                    )}
                    {displayCounselor.kategori}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200/70">
                    {displayCounselor.gelar}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    Dashboard Konselor
                  </span>
                </div>
                <h1 className="text-2xl font-extrabold text-emerald-950">
                  {displayCounselor.nama}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500">
                  Spesialisasi: {displayCounselor.spesialisasi}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200">
              <div>
                <p className="text-xs font-extrabold text-emerald-950">
                  Ketersediaan Jadwal Saya
                </p>
                <p className="text-[11px] text-slate-600">
                  {displayCounselor.is_active
                    ? "Aktif menerima pengajuan klien"
                    : "Sedang ditutup sementara"}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={displayCounselor.is_active}
                onClick={handleToggleAvailability}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                  displayCounselor.is_active ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                    displayCounselor.is_active
                      ? "translate-x-5"
                      : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-5">
        {toast && (
          <div className="p-4 rounded-2xl bg-emerald-700 text-white text-sm font-bold flex items-center gap-2 shadow-md">
            <CheckCircle2 className="w-5 h-5 text-amber-300 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {errorMsg && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm font-bold flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-emerald-950 flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              Manajemen Janji Temu &amp; Konfirmasi WhatsApp Klien
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Isi Link Meeting / Lokasi Ruangan saat menyetujui atau
              menjadwalkan ulang, lalu kirim konfirmasi via WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                "Semua",
                "Menunggu",
                "Disetujui",
                "Dijadwalkan Ulang",
                "Selesai",
              ] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? "bg-emerald-700 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:border-emerald-300"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm font-semibold text-emerald-700">
            Memuat daftar sesi konseling dari Supabase...
          </div>
        ) : (
          <div className="space-y-5">
            {filteredSessions.map((ses) => {
              const draft = drafts[ses.id] ?? {
                tanggal: ses.tanggal,
                jam: ses.jam,
                lokasi_atau_link: ses.lokasi_atau_link ?? "",
                catatan_konselor: ses.catatan_konselor ?? "",
              };

              const clientName = ses.klien?.nama ?? "Mahasiswa Klien";
              const clientWa = normalizeWaNumber(
                ses.no_wa_klien || ses.klien?.no_wa
              );

              const counselorName =
                ses.konselor?.nama || displayCounselor.nama;
              const counselorKategori =
                ses.konselor?.kategori_konselor ?? displayCounselor.kategori;
              const counselorGender =
                ses.konselor?.jenis_kelamin ??
                profile?.jenis_kelamin ??
                (peerCounselors[0].gender === "male"
                  ? "Laki-laki"
                  : "Perempuan");

              const waHref = clientWa
                ? buildCounselorToClientWaUrl({
                    noWaKlien: clientWa,
                    namaKlien: clientName,
                    namaKonselor: counselorName,
                    kategoriKonselor: counselorKategori,
                    jenisKelaminKonselor: counselorGender,
                    tanggal: draft.tanggal || ses.tanggal,
                    jam: draft.jam || ses.jam,
                    metode: ses.metode,
                    lokasiAtauLink:
                      draft.lokasi_atau_link || ses.lokasi_atau_link,
                    status: ses.status,
                  })
                : null;

              const statusBadge =
                ses.status === "Menunggu"
                  ? "bg-amber-100 text-amber-900 border-amber-200"
                  : ses.status === "Disetujui"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                  : ses.status === "Selesai"
                  ? "bg-teal-100 text-teal-800 border-teal-200"
                  : "bg-sky-100 text-sky-900 border-sky-200";

              return (
                <div
                  key={ses.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5"
                >
                  {/* Header Row */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                        {ses.kode_tiket}
                      </span>
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full border ${statusBadge}`}
                      >
                        {ses.status}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                        {ses.metode === "Online" ? (
                          <Laptop className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <MapPin className="w-3.5 h-3.5 text-amber-600" />
                        )}
                        {ses.metode}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <CalendarClock className="w-3.5 h-3.5 text-emerald-600" />
                        {ses.tanggal} • {ses.jam}
                      </span>

                      {/* Badge Status Pembayaran (jika Berbayar) */}
                      {(ses.nominal_bayar ?? 0) > 0 ||
                      (ses.status_pembayaran &&
                        ses.status_pembayaran !== "Gratis") ? (
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                            ses.status_pembayaran === "Lunas"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : ses.status_pembayaran === "Ditolak"
                              ? "bg-rose-100 text-rose-800 border-rose-200"
                              : "bg-amber-100 text-amber-950 border-amber-300"
                          }`}
                        >
                          <Receipt className="w-3.5 h-3.5" />
                          {formatRupiah(ses.nominal_bayar ?? 0)} •{" "}
                          {ses.status_pembayaran ?? "Menunggu Verifikasi"}
                        </span>
                      ) : (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Gratis
                        </span>
                      )}
                    </div>

                    {/* Tombol Lihat Bukti Bayar & Konfirmasi via WhatsApp */}
                    <div className="flex flex-wrap items-center gap-2">
                      {((ses.nominal_bayar ?? 0) > 0 ||
                        Boolean(ses.bukti_bayar_url)) && (
                        <button
                          type="button"
                          onClick={() => setProofModalSes(ses)}
                          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs sm:text-sm font-extrabold shadow-2xs transition-colors cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                          Lihat Bukti Bayar
                        </button>
                      )}
                      {waHref ? (
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-green-600/20 transition-all hover:-translate-y-0.5"
                        >
                          <MessageCircle className="w-4 h-4 fill-white/20" />
                          Konfirmasi via WhatsApp
                          <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400 italic">
                          Nomor WA klien belum tersedia
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Client Details & Keluhan */}
                  <div className="space-y-2">
                    <h3 className="font-extrabold text-base text-emerald-950">
                      {clientName}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        • NIM {ses.klien?.nim_atau_nidn ?? "-"} (
                        {ses.klien?.gelar_atau_semester ?? "-"})
                        {clientWa ? ` • WA: ${clientWa}` : ""}
                      </span>
                    </h3>
                    <p className="text-sm text-slate-600 bg-slate-50 rounded-2xl p-4 border border-slate-100 leading-relaxed">
                      &ldquo;{ses.keluhan}&rdquo;
                    </p>
                  </div>

                  {/* Form Input Konselor: Jadwal, Lokasi/Link Meeting, & Catatan */}
                  <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50/50 border border-emerald-100 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Tanggal Sesi
                        </label>
                        <input
                          type="date"
                          value={draft.tanggal}
                          onChange={(e) =>
                            updateDraftField(ses.id, "tanggal", e.target.value)
                          }
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Jam Sesi
                        </label>
                        <input
                          type="text"
                          value={draft.jam}
                          onChange={(e) =>
                            updateDraftField(ses.id, "jam", e.target.value)
                          }
                          placeholder="13.30 WIB"
                          className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-6">
                        <label className="block text-xs font-bold text-emerald-950 mb-1">
                          <span className="inline-flex items-center gap-1">
                            {ses.metode === "Online" ? (
                              <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <MapPin className="w-3.5 h-3.5 text-amber-600" />
                            )}
                            {ses.metode === "Online"
                              ? "Link Meeting (GMeet / Zoom) *"
                              : "Lokasi Ruangan Konseling *"}
                          </span>
                        </label>
                        <input
                          type="text"
                          value={draft.lokasi_atau_link}
                          onChange={(e) =>
                            updateDraftField(
                              ses.id,
                              "lokasi_atau_link",
                              e.target.value
                            )
                          }
                          placeholder={
                            ses.metode === "Online"
                              ? "https://meet.google.com/xxx-yyyy-zzz"
                              : "Contoh: Ruang Konseling BKPI Lt. 2 Gedung FTK IBN"
                          }
                          className="w-full px-3.5 py-2 rounded-xl bg-white border border-emerald-200 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        Catatan Jadwal untuk Klien
                      </label>
                      <input
                        type="text"
                        value={draft.catatan_konselor}
                        onChange={(e) =>
                          updateDraftField(
                            ses.id,
                            "catatan_konselor",
                            e.target.value
                          )
                        }
                        placeholder="Contoh: Mohon bergabung 5 menit sebelum jadwal atau bawa catatan refleksi..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                      />
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveSession(ses, "Disetujui")}
                          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5 text-amber-300" />
                          Setujui Jadwal
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleSaveSession(ses, "Dijadwalkan Ulang")
                          }
                          className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-emerald-950 text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Jadwalkan Ulang
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveSession(ses, "Selesai")}
                          className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Tandai Selesai
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveSession(ses, ses.status)}
                          className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Simpan Catatan
                        </button>

                        {ses.status === "Selesai" && (
                          <button
                            type="button"
                            onClick={() => handleDeleteFinishedSession(ses)}
                            className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus Sesi
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {filteredSessions.length === 0 && (
              <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm text-slate-500">
                Belum ada sesi konseling dengan status{" "}
                <strong>{statusFilter}</strong>.
              </div>
            )}
          </div>
        )}
      </div>
      {/* Modal Preview Bukti Pembayaran */}
      <PaymentProofModal
        open={Boolean(proofModalSes)}
        onClose={() => setProofModalSes(null)}
        kodeTiket={proofModalSes?.kode_tiket ?? ""}
        studentName={proofModalSes?.klien?.nama ?? "Mahasiswa Klien"}
        nominalBayar={proofModalSes?.nominal_bayar ?? 0}
        statusPembayaran={
          proofModalSes?.status_pembayaran ?? "Menunggu Verifikasi"
        }
        buktiBayarUrl={proofModalSes?.bukti_bayar_url ?? null}
        onVerifyStatus={(st) => {
          if (proofModalSes) {
            handleVerifyPayment(proofModalSes.id, st);
          }
        }}
      />
    </div>
  );
}
