"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Image as ImageIcon,
  Link2,
  Loader2,
  Megaphone,
  Save,
  Trash2,
  Upload,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CampusBrochureRow } from "@/lib/supabase/types";

export default function AdminBrochureTab() {
  const configured = isSupabaseConfigured();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isActive, setIsActive] = useState(false);
  const [judul, setJudul] = useState(
    "Penerimaan Mahasiswa Baru Universitas IBN Tegal"
  );
  const [deskripsi, setDeskripsi] = useState(
    "Bergabunglah bersama Program Studi Bimbingan dan Konseling Pendidikan Islam (BKPI) Universitas Islam Bakti Negara (IBN) Tegal."
  );
  const [buttonText, setButtonText] = useState("Daftar Sekarang");
  const [registrationUrl, setRegistrationUrl] = useState("");
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeImage, setRemoveImage] = useState(false);

  const [loading, setLoading] = useState(configured);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    const loadBrochure = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/brochure", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (json.brochure) {
            const row = json.brochure as CampusBrochureRow;
            setIsActive(row.is_active);
            setJudul(row.judul);
            setDeskripsi(row.deskripsi);
            setButtonText(row.button_text || "Daftar Sekarang");
            setRegistrationUrl(row.registration_url || "");
            setExistingImageUrl(row.image_url);
            setImagePreview(row.image_url);
          }
        }
      } catch {
        // Gunakan nilai default jika gagal memuat
      } finally {
        setLoading(false);
      }
    };

    loadBrochure();
  }, [configured]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Ukuran gambar brosur maksimal 5 MB.");
      return;
    }

    setErrorMsg(null);
    setSelectedFile(file);
    setRemoveImage(false);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setImagePreview(null);
    setSelectedFile(null);
    setRemoveImage(true);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const submitBrochureData = async (nextActive: boolean) => {
    setErrorMsg(null);
    setToast(null);

    if (!judul.trim()) {
      setErrorMsg("Judul brosur wajib diisi.");
      return;
    }

    if (configured) {
      setSaving(true);
      try {
        const formData = new FormData();
        formData.append("is_active", String(nextActive));
        formData.append("judul", judul.trim());
        formData.append("deskripsi", deskripsi.trim());
        formData.append(
          "button_text",
          buttonText.trim() || "Daftar Sekarang"
        );
        formData.append("registration_url", registrationUrl.trim());
        formData.append("existing_image_url", existingImageUrl ?? "");
        formData.append("remove_image", String(removeImage));
        if (selectedFile) {
          formData.append("image", selectedFile);
        }

        const res = await fetch("/api/admin/brochure", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();

        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menyimpan pengaturan brosur.");
          return;
        }

        const saved = json.brochure as CampusBrochureRow;
        setIsActive(saved.is_active);
        setExistingImageUrl(saved.image_url);
        setImagePreview(saved.image_url);
        setSelectedFile(null);
        setRemoveImage(false);
        setToast(
          saved.is_active
            ? "Brosur pendaftaran kampus disimpan & AKTIF ditampilkan di Halaman Utama!"
            : "Pengaturan brosur disimpan (status: Nonaktif / Disembunyikan)."
        );
        setTimeout(() => setToast(null), 4000);
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menyimpan brosur.");
      } finally {
        setSaving(false);
      }
      return;
    }

    setIsActive(nextActive);
    setToast("Pengaturan brosur disimpan (Mode Simulasi).");
    setTimeout(() => setToast(null), 3500);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitBrochureData(isActive);
  };

  const handleToggleActive = async () => {
    const nextActive = !isActive;
    setIsActive(nextActive);
    await submitBrochureData(nextActive);
  };

  const normalizedHref = registrationUrl.trim()
    ? /^https?:\/\//i.test(registrationUrl.trim())
      ? registrationUrl.trim()
      : `https://${registrationUrl.trim()}`
    : "";

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-emerald-600" />
            Brosur Pendaftaran Kampus (PMB)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Unggah poster brosur pendaftaran mahasiswa baru &amp; atur tombol
            link pendaftaran yang tampil di Halaman Utama.
          </p>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleToggleActive}
          className={`px-4 py-2.5 rounded-2xl text-xs font-extrabold border transition-all cursor-pointer disabled:opacity-60 shrink-0 ${
            isActive
              ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
              : "bg-slate-100 text-slate-600 border-slate-200 hover:border-emerald-300"
          }`}
        >
          {isActive
            ? "Status: AKTIF (Tampil di Beranda)"
            : "Status: NONAKTIF (Disembunyikan)"}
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
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm font-semibold text-emerald-700">
          Memuat pengaturan brosur pendaftaran...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form Pengaturan */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200/80 shadow-sm space-y-5"
          >
            {/* Upload Gambar Brosur */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-3">
              <label className="block text-xs font-bold text-emerald-950">
                Gambar / Poster Brosur (Maks. 5 MB • JPG/PNG/WebP)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="hidden"
                id="brochure-image-upload"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <label
                  htmlFor="brochure-image-upload"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                >
                  <Upload className="w-4 h-4 text-emerald-600" />
                  {imagePreview ? "Ganti Gambar Brosur" : "Pilih Gambar Brosur"}
                </label>

                {imagePreview && (
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Hapus Gambar
                  </button>
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Judul Bagian Brosur *
              </label>
              <input
                type="text"
                required
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Misal: Penerimaan Mahasiswa Baru Universitas IBN Tegal"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Deskripsi Singkat
              </label>
              <textarea
                rows={3}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Informasi singkat tentang pendaftaran, gelombang, atau keunggulan prodi..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Teks Tombol Pendaftaran
                </label>
                <input
                  type="text"
                  value={buttonText}
                  onChange={(e) => setButtonText(e.target.value)}
                  placeholder="Daftar Sekarang"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Link2 className="w-3.5 h-3.5 text-emerald-600" />
                    Link Pendaftaran (URL)
                  </span>
                </label>
                <input
                  type="text"
                  value={registrationUrl}
                  onChange={(e) => setRegistrationUrl(e.target.value)}
                  placeholder="https://pmb.ibntegal.ac.id"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-amber-300" />
                    Simpan Pengaturan Brosur
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Live Preview */}
          <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
                Preview Tampilan Beranda
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  isActive
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-500"
                }`}
              >
                {isActive ? "Aktif" : "Disembunyikan"}
              </span>
            </div>

            {imagePreview ? (
              <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                <img
                  src={imagePreview}
                  alt="Preview Brosur Kampus"
                  className="w-full max-h-80 object-contain mx-auto"
                />
              </div>
            ) : (
              <div className="h-44 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 flex flex-col items-center justify-center text-slate-400 text-xs gap-2">
                <ImageIcon className="w-8 h-8 opacity-60" />
                <span>Belum ada gambar brosur diunggah</span>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="font-extrabold text-base text-emerald-950">
                {judul || "Judul Brosur Pendaftaran"}
              </h3>
              {deskripsi && (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {deskripsi}
                </p>
              )}
            </div>

            {normalizedHref ? (
              <a
                href={normalizedHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-xs sm:text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                {buttonText || "Daftar Sekarang"}
                <ExternalLink className="w-4 h-4" />
              </a>
            ) : (
              <div className="py-2.5 px-4 rounded-xl bg-slate-100 text-slate-500 text-xs text-center font-medium">
                Isi Link Pendaftaran untuk mengaktifkan tombol daftar
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
