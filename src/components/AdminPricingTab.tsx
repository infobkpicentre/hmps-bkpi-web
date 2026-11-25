"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  HeartHandshake,
  Loader2,
  QrCode,
  Save,
  Upload,
  Wallet,
  X,
} from "lucide-react";
import {
  DEFAULT_COUNSELING_SETTINGS,
  formatRupiah,
  type CounselingSettingsData,
} from "@/lib/pricing";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CounselingSettingsRow } from "@/lib/supabase/types";

export default function AdminPricingTab() {
  const configured = isSupabaseConfigured();
  const qrisInputRef = useRef<HTMLInputElement>(null);

  const [settings, setSettings] = useState<CounselingSettingsData>(
    DEFAULT_COUNSELING_SETTINGS
  );
  const [qrisPreview, setQrisPreview] = useState<string | null>(null);
  const [selectedQrisFile, setSelectedQrisFile] = useState<File | null>(null);
  const [removeExistingQris, setRemoveExistingQris] = useState(false);
  const [loading, setLoading] = useState(configured);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadSettings = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("counseling_settings")
        .select("*")
        .eq("id", 1)
        .single();

      if (!error && data) {
        const row = data as CounselingSettingsRow;
        setSettings({
          id: 1,
          is_dosen_paid: row.is_dosen_paid,
          tarif_dosen: row.tarif_dosen,
          is_sebaya_paid: row.is_sebaya_paid,
          tarif_sebaya: row.tarif_sebaya,
          payment_info: row.payment_info,
          qris_url: row.qris_url,
        });
        setQrisPreview(row.qris_url);
      }
      setLoading(false);
    };

    loadSettings();
  }, [configured]);

  const handleQrisFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Ukuran gambar QRIS maksimal 5 MB.");
      return;
    }

    setSelectedQrisFile(file);
    setRemoveExistingQris(false);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setQrisPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveQris = () => {
    setQrisPreview(null);
    setSelectedQrisFile(null);
    setRemoveExistingQris(true);
    if (qrisInputRef.current) {
      qrisInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (configured) {
      setSaving(true);
      try {
        const formData = new FormData();
        formData.append("is_dosen_paid", String(settings.is_dosen_paid));
        formData.append("tarif_dosen", String(settings.tarif_dosen));
        formData.append("is_sebaya_paid", String(settings.is_sebaya_paid));
        formData.append("tarif_sebaya", String(settings.tarif_sebaya));
        formData.append("payment_info", settings.payment_info);
        formData.append("existing_qris_url", settings.qris_url ?? "");
        formData.append("remove_qris", String(removeExistingQris));

        if (selectedQrisFile) {
          formData.append("qris", selectedQrisFile);
        }

        const res = await fetch("/api/admin/pricing", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menyimpan pengaturan tarif.");
          return;
        }

        const saved = json.settings as CounselingSettingsRow;
        setSettings({
          id: 1,
          is_dosen_paid: saved.is_dosen_paid,
          tarif_dosen: saved.tarif_dosen,
          is_sebaya_paid: saved.is_sebaya_paid,
          tarif_sebaya: saved.tarif_sebaya,
          payment_info: saved.payment_info,
          qris_url: saved.qris_url,
        });
        setQrisPreview(saved.qris_url);
        setSelectedQrisFile(null);
        setRemoveExistingQris(false);
        setToast(
          "Pengaturan tarif konseling & info pembayaran berhasil disimpan ke counseling_settings!"
        );
        setTimeout(() => setToast(null), 4000);
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menyimpan tarif.");
      } finally {
        setSaving(false);
      }
      return;
    }

    // Mode Simulasi
    setSettings((prev) => ({
      ...prev,
      qris_url: removeExistingQris ? null : qrisPreview,
    }));
    setToast("Pengaturan tarif konseling disimpan (Mode Simulasi)!");
    setTimeout(() => setToast(null), 3500);
  };

  if (loading) {
    return (
      <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm font-semibold text-emerald-700">
        Memuat pengaturan tarif konseling dari Supabase...
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {/* Header */}
      <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-600" />
            Pengaturan Layanan Konseling Berbayar / Gratis
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Atur status berbayar dan nominal tarif secara terpisah untuk{" "}
            <strong>Konselor Dosen</strong> dan{" "}
            <strong>Konselor Mahasiswa (Sebaya)</strong> pada tabel{" "}
            <code>counseling_settings</code>.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-xs sm:text-sm font-extrabold shadow-sm shadow-emerald-600/20 inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 text-amber-300" />
              Simpan Pengaturan Tarif
            </>
          )}
        </button>
      </div>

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

      {/* Dua Bagian Terpisah: Dosen vs Konselor Sebaya */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* 1. Layanan Konselor Dosen */}
        <div className="bg-white rounded-3xl p-6 border border-emerald-200/80 shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-900 text-amber-300 flex items-center justify-center shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                  Kategori 1
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-emerald-950">
                  Layanan Konselor Dosen
                </h3>
              </div>
            </div>

            {/* Live Badge Preview */}
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                settings.is_dosen_paid
                  ? "bg-amber-100 text-amber-950 border-amber-300"
                  : "bg-emerald-100 text-emerald-800 border-emerald-200"
              }`}
            >
              {settings.is_dosen_paid
                ? `${formatRupiah(settings.tarif_dosen)} / sesi`
                : "Gratis"}
            </span>
          </div>

          {/* Toggle Switch */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <p className="text-xs sm:text-sm font-bold text-emerald-950">
                Mode Berbayar Konselor Dosen
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {settings.is_dosen_paid
                  ? "Aktif — Klien wajib mengunggah bukti transfer"
                  : "Nonaktif — Layanan tampil Gratis untuk mahasiswa"}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.is_dosen_paid}
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  is_dosen_paid: !prev.is_dosen_paid,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.is_dosen_paid ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  settings.is_dosen_paid ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Input Nominal Biaya Dosen */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Nominal Biaya Konselor Dosen (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">
                Rp
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                value={settings.tarif_dosen}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    tarif_dosen: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                disabled={!settings.is_dosen_paid}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-emerald-950 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>

        {/* 2. Layanan Konselor Mahasiswa (Sebaya) */}
        <div className="bg-white rounded-3xl p-6 border border-amber-200/90 shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-emerald-950 flex items-center justify-center shrink-0">
                <HeartHandshake className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                  Kategori 2
                </span>
                <h3 className="text-base sm:text-lg font-extrabold text-emerald-950">
                  Layanan Konselor Mahasiswa (Sebaya)
                </h3>
              </div>
            </div>

            {/* Live Badge Preview */}
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${
                settings.is_sebaya_paid
                  ? "bg-amber-100 text-amber-950 border-amber-300"
                  : "bg-emerald-100 text-emerald-800 border-emerald-200"
              }`}
            >
              {settings.is_sebaya_paid
                ? `${formatRupiah(settings.tarif_sebaya)} / sesi`
                : "Gratis"}
            </span>
          </div>

          {/* Toggle Switch */}
          <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
            <div>
              <p className="text-xs sm:text-sm font-bold text-emerald-950">
                Mode Berbayar Konselor Sebaya
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {settings.is_sebaya_paid
                  ? "Aktif — Klien wajib mengunggah bukti transfer"
                  : "Nonaktif — Layanan tampil Gratis untuk mahasiswa"}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.is_sebaya_paid}
              onClick={() =>
                setSettings((prev) => ({
                  ...prev,
                  is_sebaya_paid: !prev.is_sebaya_paid,
                }))
              }
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                settings.is_sebaya_paid ? "bg-emerald-600" : "bg-slate-300"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition ${
                  settings.is_sebaya_paid ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {/* Input Nominal Biaya Sebaya */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Nominal Biaya Konselor Sebaya (Rp)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-extrabold text-slate-400">
                Rp
              </span>
              <input
                type="number"
                min={0}
                step={1000}
                value={settings.tarif_sebaya}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    tarif_sebaya: Math.max(0, Number(e.target.value) || 0),
                  }))
                }
                disabled={!settings.is_sebaya_paid}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-emerald-950 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Bagian Info Rekening / E-Wallet & Upload Gambar QRIS */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-3">
          <label className="block text-sm font-extrabold text-emerald-950">
            <span className="inline-flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-600" />
              Info Pembayaran (Nomor Rekening / E-Wallet Bendahara HMPS)
            </span>
          </label>
          <p className="text-xs text-slate-500">
            Informasi ini akan ditampilkan kepada mahasiswa pada formulir{" "}
            <code>/konseling</code> ketika memilih kategori konselor yang sedang
            berstatus berbayar.
          </p>
          <textarea
            rows={4}
            value={settings.payment_info}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                payment_info: e.target.value,
              }))
            }
            placeholder="Contoh: Bank BRI 0092-01-088123-53-1 a.n. Bendahara HMPS BKPI / DANA 0857-4200-8812"
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
          />
        </div>

        {/* Upload Gambar QRIS Opsional */}
        <div className="lg:col-span-5 space-y-3">
          <label className="block text-sm font-extrabold text-emerald-950">
            <span className="inline-flex items-center gap-2">
              <QrCode className="w-4 h-4 text-amber-500" />
              Upload Gambar QRIS{" "}
              <span className="text-xs font-normal text-slate-400">
                (Opsional)
              </span>
            </span>
          </label>

          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 flex items-center gap-4">
            <div className="w-24 h-24 rounded-2xl bg-white border border-emerald-200 overflow-hidden flex items-center justify-center shrink-0">
              {qrisPreview ? (
                <img
                  src={qrisPreview}
                  alt="Preview QRIS"
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <QrCode className="w-10 h-10 text-slate-300" />
              )}
            </div>

            <div className="space-y-2 flex-1 min-w-0">
              <input
                ref={qrisInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleQrisFileChange}
                className="hidden"
                id="qris-upload-input"
              />
              <div className="flex flex-wrap gap-2">
                <label
                  htmlFor="qris-upload-input"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold cursor-pointer shadow-2xs"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600" />
                  Pilih QRIS
                </label>
                {qrisPreview && (
                  <button
                    type="button"
                    onClick={handleRemoveQris}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    Hapus
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-snug">
                Disimpan ke bucket <code>avatars</code> dan tampil otomatis di
                form pendaftaran berbayar.
              </p>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
