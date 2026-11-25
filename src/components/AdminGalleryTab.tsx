"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Calendar,
  Camera,
  CheckCircle2,
  ImagePlus,
  Loader2,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { initialGalleries, type GalleryItem } from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { OrganizationGalleryRow } from "@/lib/supabase/types";

interface SelectedPhoto {
  file: File;
  previewUrl: string;
}

export default function AdminGalleryTab() {
  const configured = isSupabaseConfigured();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [galleries, setGalleries] = useState<GalleryItem[]>(initialGalleries);
  const [selectedPhotos, setSelectedPhotos] = useState<SelectedPhoto[]>([]);
  const [judul, setJudul] = useState("");
  const [tanggalKegiatan, setTanggalKegiatan] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadGalleries = async () => {
      const { data, error } = await supabase
        .from("organization_galleries")
        .select("*")
        .order("created_at", { ascending: false });

      if (!error && data) {
        setGalleries(data as OrganizationGalleryRow[]);
      }
    };

    loadGalleries();
  }, [configured]);

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setErrorMsg(null);

    const validPhotos: SelectedPhoto[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setErrorMsg(`File "${file.name}" melebihi batas maksimal 5 MB.`);
        continue;
      }
      validPhotos.push({
        file,
        previewUrl: URL.createObjectURL(file),
      });
    }

    setSelectedPhotos((prev) => [...prev, ...validPhotos]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleRemoveSelectedPhoto = (index: number) => {
    setSelectedPhotos((prev) => {
      const target = prev[index];
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== index);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (selectedPhotos.length === 0) {
      setErrorMsg("Pilih minimal 1 foto dokumentasi terlebih dahulu.");
      return;
    }

    if (configured) {
      setUploading(true);
      try {
        const formData = new FormData();
        selectedPhotos.forEach((p) => {
          formData.append("images", p.file);
        });
        if (judul.trim()) formData.append("judul", judul.trim());
        if (tanggalKegiatan.trim())
          formData.append("tanggal_kegiatan", tanggalKegiatan.trim());
        if (deskripsi.trim()) formData.append("deskripsi", deskripsi.trim());

        const res = await fetch("/api/admin/galleries", {
          method: "POST",
          body: formData,
        });
        const json = await res.json();

        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal mengunggah foto dokumentasi.");
          return;
        }

        const created = json.gallery as OrganizationGalleryRow;
        setGalleries((prev) => [created, ...prev]);

        selectedPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
        setSelectedPhotos([]);
        setJudul("");
        setTanggalKegiatan("");
        setDeskripsi("");
        showSuccess(
          `${created.image_urls.length} foto dokumentasi berhasil diunggah ke bucket avatars & tampil di Auto-Slider!`
        );
      } catch {
        setErrorMsg("Terjadi kesalahan jaringan saat mengunggah dokumentasi.");
      } finally {
        setUploading(false);
      }
      return;
    }

    // Mode Simulasi jika .env.local belum diatur
    const createdMock: GalleryItem = {
      id: `gal-${Date.now()}`,
      image_urls: selectedPhotos.map((p) => p.previewUrl),
      judul: judul.trim() || null,
      deskripsi: deskripsi.trim() || null,
      tanggal_kegiatan: tanggalKegiatan.trim() || null,
      created_at: new Date().toISOString(),
    };
    setGalleries((prev) => [createdMock, ...prev]);
    setSelectedPhotos([]);
    setJudul("");
    setTanggalKegiatan("");
    setDeskripsi("");
    showSuccess(
      `${createdMock.image_urls.length} foto berhasil ditambahkan ke daftar galeri (Mode Simulasi).`
    );
  };

  const handleDeleteGallery = async (id: string) => {
    setErrorMsg(null);
    if (configured) {
      const res = await fetch(
        `/api/admin/galleries?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal menghapus dokumentasi galeri.");
        return;
      }
    }
    setGalleries((prev) => prev.filter((g) => g.id !== id));
    showSuccess("Dokumentasi galeri beserta file fotonya berhasil dihapus.");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs">
        <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 flex items-center gap-2">
          <Camera className="w-5 h-5 text-emerald-600" />
          Manajemen Galeri Dokumentasi (Auto-Slider Beranda)
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Unggah beberapa foto sekaligus ke bucket <code>avatars</code> dan
          tabel <code>organization_galleries</code>. Kolom teks bersifat
          opsional — kosongkan jika ingin menampilkan foto murni tanpa overlay
          teks.
        </p>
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: FORM MULTI-UPLOAD */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-emerald-200/80 shadow-md overflow-hidden"
        >
          <div className="bg-gradient-to-r from-emerald-700 to-teal-700 p-5 sm:p-6 text-white">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
              <ImagePlus className="w-4 h-4" />
              Form Multi-Upload Foto
            </span>
            <h3 className="text-lg font-extrabold mt-1">
              Unggah Dokumentasi Kegiatan
            </h3>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {/* Multi File Upload Box (Wajib) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Pilih Foto Dokumentasi (Bisa Lebih dari 1 Foto) *
              </label>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/svg+xml"
                onChange={handleFilesSelected}
                className="hidden"
                id="gallery-multi-upload"
              />
              <label
                htmlFor="gallery-multi-upload"
                className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 cursor-pointer transition-colors text-center"
              >
                <div className="w-11 h-11 rounded-2xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-2xs">
                  <Upload className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-emerald-950">
                    Klik untuk memilih beberapa foto sekaligus
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Format JPG, PNG, WebP (Maks. 5 MB per foto)
                  </p>
                </div>
              </label>

              {/* Selected Thumbnails Preview */}
              {selectedPhotos.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-bold text-emerald-800">
                    {selectedPhotos.length} foto siap diunggah:
                  </p>
                  <div className="grid grid-cols-3 gap-2.5">
                    {selectedPhotos.map((photo, idx) => (
                      <div
                        key={photo.previewUrl}
                        className="relative aspect-[4/3] rounded-xl overflow-hidden border border-emerald-200 bg-slate-100 group"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSelectedPhoto(idx)}
                          title="Hapus dari pilihan"
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center shadow-sm hover:bg-rose-700 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Divider Optional Info */}
            <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-200/80 text-[11px] text-amber-950 leading-relaxed">
              <strong>Keterangan Bersifat Opsional:</strong> Kosongkan seluruh
              kolom teks di bawah jika Anda ingin foto tampil penuh dan bersih
              di slider tanpa kotak teks.
            </div>

            {/* Nama Kegiatan (Opsional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nama Kegiatan{" "}
                <span className="font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={judul}
                onChange={(e) => setJudul(e.target.value)}
                placeholder="Misal: Seminar Kesehatan Mental Mahasiswa 2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Tanggal Kegiatan (Opsional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Tanggal Kegiatan{" "}
                <span className="font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="date"
                value={tanggalKegiatan}
                onChange={(e) => setTanggalKegiatan(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Deskripsi Singkat (Opsional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Deskripsi Singkat{" "}
                <span className="font-normal text-slate-400">(Opsional)</span>
              </label>
              <textarea
                rows={3}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Ceritakan singkat momen kegiatan ini (boleh dikosongkan)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || selectedPhotos.length === 0}
              className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {uploading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Mengunggah ke Bucket avatars...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4 text-amber-300" />
                  Unggah &amp; Tampilkan di Slider
                </>
              )}
            </button>
          </div>
        </form>

        {/* RIGHT: DAFTAR DOKUMENTASI TERUNGGAH */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 flex items-center justify-between">
            <span className="text-sm font-extrabold text-emerald-950">
              Daftar Dokumentasi Terunggah ({galleries.length})
            </span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              Total{" "}
              {galleries.reduce((acc, g) => acc + g.image_urls.length, 0)} Slide
              Foto
            </span>
          </div>

          {galleries.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm text-slate-500">
              Belum ada dokumentasi galeri yang diunggah.
            </div>
          ) : (
            <div className="space-y-4">
              {galleries.map((item) => {
                const isPurePhoto =
                  !item.judul?.trim() &&
                  !item.tanggal_kegiatan?.trim() &&
                  !item.deskripsi?.trim();

                return (
                  <div
                    key={item.id}
                    className="bg-white rounded-3xl p-5 border border-slate-200/80 shadow-xs space-y-4"
                  >
                    {/* Thumbnail Strip */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {item.image_urls.map((url, idx) => (
                        <div
                          key={`${item.id}-thumb-${idx}`}
                          className="aspect-[16/10] rounded-2xl overflow-hidden border border-emerald-100 bg-slate-100"
                        >
                          <img
                            src={url}
                            alt={item.judul || `Foto ${idx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ))}
                    </div>

                    {/* Metadata & Delete Button */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pt-2 border-t border-slate-100">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
                            {item.image_urls.length} Foto
                          </span>
                          {item.tanggal_kegiatan && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-950">
                              <Calendar className="w-3 h-3" />
                              {item.tanggal_kegiatan}
                            </span>
                          )}
                          {isPurePhoto && (
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                              Foto Murni (Tanpa Teks)
                            </span>
                          )}
                        </div>

                        {item.judul && (
                          <h4 className="font-extrabold text-sm sm:text-base text-emerald-950">
                            {item.judul}
                          </h4>
                        )}
                        {item.deskripsi && (
                          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                            {item.deskripsi}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteGallery(item.id)}
                        className="px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Hapus
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
