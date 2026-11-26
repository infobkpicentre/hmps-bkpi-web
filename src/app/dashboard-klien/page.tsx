"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  ClipboardList,
  ExternalLink,
  GraduationCap,
  HeartHandshake,
  Laptop,
  Link2,
  Lock,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type {
  ClientSessionHistoryItem,
  CounselingSessionRow,
} from "@/lib/supabase/types";
import { buildClientToCounselorWaUrl, normalizeWaNumber } from "@/lib/whatsapp";
import { formatRupiah } from "@/lib/pricing";
import { initialCounselingRequests, peerCounselors } from "@/data/mockData";

export default function DashboardKlienPage() {
  const configured = isSupabaseConfigured();

  const [clientName, setClientName] = useState("Mahasiswa");
  const [sessions, setSessions] = useState<ClientSessionHistoryItem[]>([]);
  const [loading, setLoading] = useState(configured);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) {
      // Fallback simulasi jika .env.local belum diatur
      const mockItems: ClientSessionHistoryItem[] =
        initialCounselingRequests.map((r) => ({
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
          konselor_nama: r.counselorName,
          konselor_kategori: r.counselorCategory ?? "Konselor Sebaya",
          konselor_jenis_kelamin:
            peerCounselors.find((c) => c.id === r.counselorId)?.gender === "male"
              ? "Laki-laki"
              : "Perempuan",
          konselor_gelar: "BKPI IBN Tegal",
          konselor_foto_url:
            peerCounselors.find((c) => c.id === r.counselorId)?.foto_url ??
            peerCounselors[0].foto_url,
          konselor_no_wa: r.status === "Disetujui" ? r.noWaKonselor ?? null : null,
        }));
      setSessions(mockItems);
      return;
    }

    const loadClientHistory = async () => {
      const supabase = createClient();
      if (!supabase) return;

      setLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: myProf } = await supabase
          .from("profiles")
          .select("nama")
          .eq("id", user.id)
          .single();

        if (myProf?.nama) setClientName(myProf.nama);

        // Utama: Panggil fungsi RPC aman yang menyembunyikan no_wa konselor kecuali status === 'Disetujui'
        const { data: rpcData, error: rpcError } = await supabase.rpc(
          "get_client_counseling_history"
        );

        if (!rpcError && Array.isArray(rpcData)) {
          setSessions(rpcData as ClientSessionHistoryItem[]);
        } else {
          // Fallback query langsung jika RPC belum dijalankan, tetap menjaga privasi di sisi aplikasi
          const { data: directRows } = await supabase
            .from("counseling_sessions")
            .select(
              "*, konselor:profiles!counseling_sessions_konselor_id_fkey(id, nama, kategori_konselor, jenis_kelamin, gelar_atau_semester, foto_url, no_wa)"
            )
            .eq("klien_id", user.id)
            .order("created_at", { ascending: false });

          if (directRows) {
            const mapped: ClientSessionHistoryItem[] = (
              directRows as CounselingSessionRow[]
            ).map((s) => ({
              id: s.id,
              kode_tiket: s.kode_tiket,
              klien_id: s.klien_id,
              konselor_id: s.konselor_id,
              no_wa_klien: s.no_wa_klien,
              tanggal: s.tanggal,
              jam: s.jam,
              metode: s.metode,
              topik: s.topik,
              keluhan: s.keluhan,
              lokasi_atau_link: s.lokasi_atau_link,
              catatan_konselor: s.catatan_konselor,
              status: s.status,
              created_at: s.created_at,
              konselor_nama: s.konselor?.nama ?? "Konselor BKPI",
              konselor_kategori: s.konselor?.kategori_konselor ?? null,
              konselor_jenis_kelamin: s.konselor?.jenis_kelamin ?? null,
              konselor_gelar: s.konselor?.gelar_atau_semester ?? null,
              konselor_foto_url: s.konselor?.foto_url ?? null,
              konselor_no_wa:
                s.status === "Disetujui" ? s.konselor?.no_wa ?? null : null,
            }));
            setSessions(mapped);
          }
        }
      }

      setLoading(false);
    };

    loadClientHistory();
  }, [configured]);

  const handleDeleteSession = async (ses: ClientSessionHistoryItem) => {
    const label =
      ses.status === "Menunggu"
        ? `batalkan & hapus pengajuan tiket ${ses.kode_tiket}`
        : `hapus riwayat konseling tiket ${ses.kode_tiket}`;
    if (!window.confirm(`Yakin ingin ${label}? Data & bukti bayar (jika ada) akan dihapus permanen.`)) {
      return;
    }

    setActionError(null);
    if (configured) {
      setDeletingId(ses.id);
      try {
        const res = await fetch(
          `/api/sessions?id=${encodeURIComponent(ses.id)}`,
          { method: "DELETE" }
        );
        const json = await res.json();
        if (!res.ok) {
          setActionError(json.error ?? "Gagal menghapus riwayat konseling.");
          return;
        }
      } catch {
        setActionError("Terjadi gangguan jaringan saat menghapus riwayat.");
        return;
      } finally {
        setDeletingId(null);
      }
    }

    setSessions((prev) => prev.filter((item) => item.id !== ses.id));
  };

  return (
    <div className="bg-slate-50/70 min-h-screen pb-24">
      <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50/70 border-b border-emerald-100 pt-10 pb-8">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
                <ClipboardList className="w-3.5 h-3.5 text-emerald-600" />
                Dashboard Konseli
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
                Riwayat &amp; Status Pengajuan Konseling
              </h1>
              <p className="text-sm text-slate-600">
                Halo, <strong className="text-emerald-900">{clientName}</strong>
                . Pantau persetujuan jadwal, lokasi/link meeting, dan konfirmasi
                WhatsApp dengan konselormu di sini.
              </p>
            </div>

            <Link
              href="/konseling"
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-emerald-600/20 transition-all shrink-0"
            >
              <Plus className="w-4 h-4 text-amber-300" />
              Ajukan Sesi Baru
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-5">
        {/* Privacy Notice */}
        <div className="p-4 rounded-2xl bg-white border border-emerald-100 shadow-2xs flex items-start gap-3 text-xs sm:text-sm text-slate-600">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <p>
            Demi menjaga privasi dan kenyamanan bersama, tombol{" "}
            <strong className="text-emerald-900">
              &ldquo;Hubungi Konselor via WA&rdquo;
            </strong>{" "}
            beserta detail ruangan/link meeting akan aktif secara otomatis
            setelah pengajuan jadwal Anda berstatus{" "}
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-xs">
              Disetujui
            </span>
            .
          </p>
        </div>

        {actionError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs sm:text-sm font-bold text-rose-700">
            {actionError}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm font-semibold text-emerald-700">
            Memuat riwayat pengajuan konseling Anda...
          </div>
        ) : sessions.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-4">
            <p className="text-base font-bold text-emerald-950">
              Belum ada riwayat pengajuan konseling.
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Pilih Dosen BKPI atau Konselor Sebaya di halaman Layanan Konseling
              untuk menjadwalkan sesi pertamamu.
            </p>
            <Link
              href="/konseling"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold"
            >
              Pilih Konselor Sekarang
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {sessions.map((ses) => {
              const isApproved = ses.status === "Disetujui";
              const cleanCounselorWa = normalizeWaNumber(ses.konselor_no_wa);
              const canContactWa = isApproved && Boolean(cleanCounselorWa);

              const waLink = canContactWa
                ? buildClientToCounselorWaUrl({
                    noWaKonselor: cleanCounselorWa,
                    namaKonselor: ses.konselor_nama,
                    kategoriKonselor: ses.konselor_kategori,
                    jenisKelaminKonselor: ses.konselor_jenis_kelamin,
                    namaKlien: clientName,
                    kodeTiket: ses.kode_tiket,
                    tanggal: ses.tanggal,
                    jam: ses.jam,
                    metode: ses.metode,
                  })
                : null;

              const statusBadge =
                ses.status === "Menunggu"
                  ? "bg-amber-100 text-amber-900 border-amber-200"
                  : ses.status === "Disetujui"
                  ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                  : ses.status === "Selesai"
                  ? "bg-teal-100 text-teal-800 border-teal-200"
                  : "bg-sky-100 text-sky-900 border-sky-200";

              const isUrl =
                ses.lokasi_atau_link?.startsWith("http://") ||
                ses.lokasi_atau_link?.startsWith("https://");

              return (
                <div
                  key={ses.id}
                  className={`bg-white rounded-3xl p-6 border transition-all shadow-xs space-y-4 ${
                    isApproved
                      ? "border-emerald-300 ring-1 ring-emerald-500/15"
                      : "border-slate-200/80"
                  }`}
                >
                  {/* Top Meta & Status Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                        {ses.kode_tiket}
                      </span>
                      <span
                        className={`text-xs font-extrabold px-3 py-1 rounded-full border ${statusBadge}`}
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
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                        <CalendarClock className="w-3.5 h-3.5 text-emerald-600" />
                        {ses.tanggal} • {ses.jam}
                      </span>
                      {(ses.nominal_bayar ?? 0) > 0 ||
                      (ses.status_pembayaran &&
                        ses.status_pembayaran !== "Gratis") ? (
                        <span
                          className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${
                            ses.status_pembayaran === "Lunas"
                              ? "bg-emerald-100 text-emerald-800 border-emerald-300"
                              : ses.status_pembayaran === "Ditolak"
                              ? "bg-rose-100 text-rose-800 border-rose-200"
                              : "bg-amber-100 text-amber-950 border-amber-300"
                          }`}
                        >
                          {formatRupiah(ses.nominal_bayar ?? 0)} •{" "}
                          {ses.status_pembayaran ?? "Menunggu Verifikasi"}
                        </span>
                      ) : (
                        <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Gratis
                        </span>
                      )}
                    </div>

                    {/* Tombol Hubungi Konselor via WA & Hapus Riwayat (jika Selesai / Menunggu) */}
                    <div className="flex flex-wrap items-center gap-2">
                      {isApproved ? (
                        waLink ? (
                          <a
                            href={waLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-green-600 hover:bg-green-700 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-green-600/20 transition-all hover:-translate-y-0.5"
                          >
                            <MessageCircle className="w-4 h-4 fill-white/20" />
                            Hubungi Konselor via WA
                            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                          </a>
                        ) : (
                          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                            Disetujui (Kontak WA belum diatur admin)
                          </span>
                        )
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200/80">
                          <Lock className="w-3.5 h-3.5" />
                          Kontak WA terbuka saat Disetujui
                        </span>
                      )}

                      {(ses.status === "Selesai" ||
                        ses.status === "Menunggu") && (
                        <button
                          type="button"
                          disabled={deletingId === ses.id}
                          onClick={() => handleDeleteSession(ses)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-rose-50 disabled:opacity-50 text-rose-600 border border-rose-200 text-xs font-bold transition-colors cursor-pointer"
                          title={
                            ses.status === "Menunggu"
                              ? "Batalkan & hapus pengajuan"
                              : "Hapus riwayat selesai"
                          }
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          {deletingId === ses.id
                            ? "Menghapus..."
                            : ses.status === "Menunggu"
                            ? "Batalkan"
                            : "Hapus Riwayat"}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Counselor Info */}
                  <div className="flex items-center gap-3.5">
                    <img
                      src={
                        ses.konselor_foto_url || peerCounselors[0].foto_url
                      }
                      alt={ses.konselor_nama}
                      className="w-13 h-13 rounded-2xl object-cover shrink-0 ring-2 ring-emerald-100"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            ses.konselor_kategori === "Dosen"
                              ? "bg-emerald-800 text-white"
                              : "bg-amber-400 text-emerald-950"
                          }`}
                        >
                          {ses.konselor_kategori === "Dosen" ? (
                            <GraduationCap className="w-3 h-3 text-amber-300" />
                          ) : (
                            <HeartHandshake className="w-3 h-3" />
                          )}
                          {ses.konselor_kategori ?? "Konselor"}
                        </span>
                        {ses.konselor_gelar && (
                          <span className="text-xs font-bold text-emerald-700">
                            {ses.konselor_gelar}
                          </span>
                        )}
                      </div>
                      <h3 className="font-extrabold text-base text-emerald-950 mt-0.5">
                        {ses.konselor_nama}
                      </h3>
                    </div>
                  </div>

                  {/* Detail Lokasi / Link Meeting & Catatan dari Konselor */}
                  {(ses.lokasi_atau_link || ses.catatan_konselor) && (
                    <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                      {ses.lokasi_atau_link && (
                        <div className="flex items-start gap-2 text-xs sm:text-sm">
                          {ses.metode === "Online" ? (
                            <Link2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                          ) : (
                            <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <span className="font-bold text-emerald-950">
                              {ses.metode === "Online"
                                ? "Link Meeting Konseling: "
                                : "Lokasi Ruangan Konseling: "}
                            </span>
                            {isUrl ? (
                              <a
                                href={ses.lokasi_atau_link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="font-bold text-emerald-700 underline break-all"
                              >
                                {ses.lokasi_atau_link}
                              </a>
                            ) : (
                              <span className="font-semibold text-emerald-900">
                                {ses.lokasi_atau_link}
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {ses.catatan_konselor && (
                        <p className="text-xs sm:text-sm text-slate-700 pt-1 border-t border-emerald-200/60">
                          <strong className="text-emerald-950">
                            Catatan Konselor:
                          </strong>{" "}
                          {ses.catatan_konselor}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Keluhan Singkat Klien */}
                  <div className="text-xs sm:text-sm text-slate-600 bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                    <span className="font-bold text-slate-700">
                      Topik / Keluhan yang diajukan:
                    </span>{" "}
                    &ldquo;{ses.keluhan}&rdquo;
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
