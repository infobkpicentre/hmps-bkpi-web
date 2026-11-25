"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  CheckCircle2,
  Edit3,
  Loader2,
  Plus,
  Quote,
  RotateCcw,
  Save,
  Search,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { initialPengurusList, type PengurusItem } from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getInitialsFromName } from "@/lib/supabase/mappers";
import type { PengurusHmpsRow } from "@/lib/supabase/types";

const JABATAN_SUGGESTIONS = [
  "Ketua Umum",
  "Wakil Ketua Umum",
  "Sekretaris Umum",
  "Wakil Sekretaris",
  "Bendahara Umum",
  "Wakil Bendahara",
  "Ketua Divisi",
  "Sekretaris Divisi",
  "Anggota",
];

const DIVISI_SUGGESTIONS = [
  "BPH",
  "Divisi Konseling Sebaya",
  "Divisi PSDM & Riset",
  "Divisi Kominfo",
  "Divisi Humas & Jaringan",
  "Divisi Kerohanian & Pengabdian",
  "Divisi Kewirausahaan",
];

export default function AdminPengurusTab() {
  const configured = isSupabaseConfigured();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [pengurusList, setPengurusList] = useState<PengurusItem[]>(
    configured ? [] : initialPengurusList
  );
  const [loadingList, setLoadingList] = useState(configured);

  // Filter & Search di daftar Admin
  const [divisiFilter, setDivisiFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  // Form CRUD State
  const [editingId, setEditingId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [jabatan, setJabatan] = useState("");
  const [divisi, setDivisi] = useState("BPH");
  const [motto, setMotto] = useState("");
  const [urutan, setUrutan] = useState<number>(1);
  const [fotoPreviewUrl, setFotoPreviewUrl] = useState<string | null>(null);
  const [selectedFotoFile, setSelectedFotoFile] = useState<File | null>(null);
  const [removeExistingFoto, setRemoveExistingFoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sortByUrutan = (items: PengurusItem[]) =>
    [...items].sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama));

  useEffect(() => {
    if (!configured) {
      setUrutan(initialPengurusList.length + 1);
      return;
    }

    const supabase = createClient();
    if (!supabase) return;

    const loadPengurus = async () => {
      setLoadingList(true);
      const { data, error } = await supabase
        .from("pengurus_hmps")
        .select("*")
        .order("urutan", { ascending: true })
        .order("created_at", { ascending: true });

      if (!error && data) {
        const rows = data as PengurusHmpsRow[];
        setPengurusList(rows);
        const maxUrutan = rows.reduce(
          (max, r) => (r.urutan > max ? r.urutan : max),
          0
        );
        setUrutan(maxUrutan + 1);
      }
      setLoadingList(false);
    };

    loadPengurus();
  }, [configured]);

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const getNextUrutan = (list: PengurusItem[]) => {
    const max = list.reduce((m, item) => (item.urutan > m ? item.urutan : m), 0);
    return max + 1;
  };

  const resetForm = (updatedList?: PengurusItem[]) => {
    const refList = updatedList ?? pengurusList;
    setEditingId(null);
    setNama("");
    setJabatan("");
    setDivisi("BPH");
    setMotto("");
    setUrutan(getNextUrutan(refList));
    setFotoPreviewUrl(null);
    setSelectedFotoFile(null);
    setRemoveExistingFoto(false);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleStartAdd = () => {
    resetForm();
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleStartEdit = (item: PengurusItem) => {
    setEditingId(item.id);
    setNama(item.nama);
    setJabatan(item.jabatan);
    setDivisi(item.divisi);
    setMotto(item.motto ?? "");
    setUrutan(item.urutan);
    setFotoPreviewUrl(item.foto_url);
    setSelectedFotoFile(null);
    setRemoveExistingFoto(false);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setErrorMsg("Ukuran foto maksimal 5 MB.");
      return;
    }

    setSelectedFotoFile(file);
    setRemoveExistingFoto(false);
    setErrorMsg(null);

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setFotoPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemovePhotoPreview = () => {
    setFotoPreviewUrl(null);
    setSelectedFotoFile(null);
    if (editingId) {
      setRemoveExistingFoto(true);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!nama.trim() || !jabatan.trim() || !divisi.trim()) {
      setErrorMsg("Nama lengkap, jabatan, dan divisi wajib diisi.");
      return;
    }

    if (configured) {
      setSubmitting(true);
      try {
        const formData = new FormData();
        formData.append("nama", nama.trim());
        formData.append("jabatan", jabatan.trim());
        formData.append("divisi", divisi.trim());
        formData.append("motto", motto.trim());
        formData.append("urutan", String(urutan || 1));

        if (selectedFotoFile) {
          formData.append("foto", selectedFotoFile);
        }

        if (editingId) {
          const existingItem = pengurusList.find((p) => p.id === editingId);
          formData.append("id", editingId);
          formData.append("existing_foto_url", existingItem?.foto_url ?? "");
          formData.append("remove_foto", String(removeExistingFoto));

          const res = await fetch("/api/admin/pengurus", {
            method: "PATCH",
            body: formData,
          });
          const json = await res.json();
          if (!res.ok) {
            setErrorMsg(json.error ?? "Gagal memperbarui data pengurus.");
            return;
          }

          const updatedRow = json.pengurus as PengurusHmpsRow;
          const nextList = sortByUrutan(
            pengurusList.map((p) => (p.id === editingId ? updatedRow : p))
          );
          setPengurusList(nextList);
          resetForm(nextList);
          showSuccess(`Data pengurus "${updatedRow.nama}" berhasil diperbarui!`);
        } else {
          const res = await fetch("/api/admin/pengurus", {
            method: "POST",
            body: formData,
          });
          const json = await res.json();
          if (!res.ok) {
            setErrorMsg(json.error ?? "Gagal menambahkan pengurus.");
            return;
          }

          const createdRow = json.pengurus as PengurusHmpsRow;
          const nextList = sortByUrutan([...pengurusList, createdRow]);
          setPengurusList(nextList);
          resetForm(nextList);
          showSuccess(
            `Pengurus "${createdRow.nama}" berhasil disimpan ke tabel pengurus_hmps!`
          );
        }
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menyimpan pengurus.");
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Fallback Mode Simulasi
    if (editingId) {
      const nextList = sortByUrutan(
        pengurusList.map((p) =>
          p.id === editingId
            ? {
                ...p,
                nama: nama.trim(),
                jabatan: jabatan.trim(),
                divisi: divisi.trim(),
                motto: motto.trim() || null,
                urutan: Number(urutan) || 1,
                foto_url: removeExistingFoto ? null : fotoPreviewUrl,
              }
            : p
        )
      );
      setPengurusList(nextList);
      resetForm(nextList);
      showSuccess(`Data pengurus "${nama.trim()}" diperbarui (Mode Simulasi).`);
    } else {
      const newItem: PengurusItem = {
        id: `pg-${Date.now()}`,
        nama: nama.trim(),
        jabatan: jabatan.trim(),
        divisi: divisi.trim(),
        motto: motto.trim() || null,
        urutan: Number(urutan) || 1,
        foto_url: fotoPreviewUrl,
      };
      const nextList = sortByUrutan([...pengurusList, newItem]);
      setPengurusList(nextList);
      resetForm(nextList);
      showSuccess(`Pengurus "${newItem.nama}" ditambahkan (Mode Simulasi).`);
    }
  };

  const handleDelete = async (id: string, memberName: string) => {
    setErrorMsg(null);
    if (configured) {
      const res = await fetch(
        `/api/admin/pengurus?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error ?? "Gagal menghapus pengurus.");
        return;
      }
    }

    const nextList = pengurusList.filter((p) => p.id !== id);
    setPengurusList(nextList);
    if (editingId === id) {
      resetForm(nextList);
    }
    showSuccess(`Pengurus "${memberName}" berhasil dihapus.`);
  };

  const uniqueDivisions = [
    "Semua",
    ...Array.from(new Set(pengurusList.map((p) => p.divisi))),
  ];

  const filteredList = pengurusList.filter((item) => {
    if (divisiFilter !== "Semua" && item.divisi !== divisiFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.nama.toLowerCase().includes(q) ||
      item.jabatan.toLowerCase().includes(q) ||
      item.divisi.toLowerCase().includes(q)
    );
  });

  const liveInitials = getInitialsFromName(nama || "Pengurus HMPS");

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950 flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            Manajemen Struktur Pengurus HMPS BKPI (<code>pengurus_hmps</code>)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola seluruh pengurus tanpa batas jumlah beserta urutan tampil,
            foto asli di bucket <code>avatars</code>, dan kata-kata/motto.
          </p>
        </div>
        <button
          type="button"
          onClick={handleStartAdd}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-sm shadow-emerald-600/20 transition-all shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-amber-300" />
          Tambah Pengurus Baru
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: FORM TAMBAH / EDIT PENGURUS */}
        <div
          ref={formRef}
          className="lg:col-span-5 bg-white rounded-3xl border border-emerald-200/80 shadow-md overflow-hidden"
        >
          <div
            className={`p-5 sm:p-6 text-white ${
              editingId
                ? "bg-gradient-to-r from-amber-600 to-emerald-700"
                : "bg-gradient-to-r from-emerald-700 to-teal-700"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                {editingId ? (
                  <>
                    <Edit3 className="w-3.5 h-3.5" />
                    Mode Edit Pengurus
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    Form Tambah Pengurus
                  </>
                )}
              </span>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="text-xs font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  Batal Edit
                </button>
              )}
            </div>
            <h3 className="text-lg font-extrabold mt-1">
              {editingId ? `Perbarui: ${nama}` : "Input Data & Foto Pengurus"}
            </h3>
          </div>

          <form onSubmit={handleSave} className="p-5 sm:p-6 space-y-4">
            {/* Upload Foto Asli Pengurus + Preview Proporsional / Fallback Inisial */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80">
              <label className="block text-xs font-bold text-emerald-950 mb-2.5">
                Foto Asli Pengurus{" "}
                <span className="font-normal text-slate-500">
                  (Opsional — Bucket <code>avatars</code>)
                </span>
              </label>

              <div className="flex items-center gap-4">
                <div className="relative w-20 h-24 rounded-2xl overflow-hidden border-2 border-white shadow-sm shrink-0 bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center">
                  {fotoPreviewUrl ? (
                    <img
                      src={fotoPreviewUrl}
                      alt="Preview Pengurus"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-xl font-extrabold text-white tracking-tight select-none">
                      {liveInitials}
                    </span>
                  )}
                </div>

                <div className="flex-1 min-w-0 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                    id="pengurus-photo-upload"
                  />
                  <div className="flex flex-wrap gap-2">
                    <label
                      htmlFor="pengurus-photo-upload"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold cursor-pointer shadow-2xs transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5 text-emerald-600" />
                      Pilih Foto Asli
                    </label>
                    {fotoPreviewUrl && (
                      <button
                        type="button"
                        onClick={handleRemovePhotoPreview}
                        className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        Hapus Foto
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    {fotoPreviewUrl
                      ? "Foto siap ditampilkan dengan bingkai proporsional."
                      : "Jika belum ada foto, otomatis tampil inisial nama."}
                  </p>
                </div>
              </div>
            </div>

            {/* Nama Lengkap */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nama Lengkap Pengurus *
              </label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Muhammad Faiz Al-Ghifari"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Jabatan & Nomor Urut Tampil */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Jabatan *
                </label>
                <input
                  type="text"
                  required
                  list="jabatan-options"
                  value={jabatan}
                  onChange={(e) => setJabatan(e.target.value)}
                  placeholder="Ketua Umum / Ketua Divisi / Anggota"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
                <datalist id="jabatan-options">
                  {JABATAN_SUGGESTIONS.map((j) => (
                    <option key={j} value={j} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <ArrowUpDown className="w-3.5 h-3.5 text-emerald-600" />
                    No. Urut *
                  </span>
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  value={urutan}
                  onChange={(e) => setUrutan(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-emerald-950 focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {/* Divisi */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Divisi *
              </label>
              <input
                type="text"
                required
                list="divisi-options"
                value={divisi}
                onChange={(e) => setDivisi(e.target.value)}
                placeholder="Contoh: BPH, Divisi Kominfo, Divisi Konseling Sebaya"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
              />
              <datalist id="divisi-options">
                {DIVISI_SUGGESTIONS.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
              <p className="text-[11px] text-slate-400 mt-1">
                Tip: Gunakan angka urut kecil (1–6) untuk BPH agar tampil paling
                atas di halaman utama.
              </p>
            </div>

            {/* Kata-kata / Motto Singkat (Opsional) */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Kata-kata / Motto Singkat{" "}
                <span className="font-normal text-slate-400">(Opsional)</span>
              </label>
              <textarea
                rows={2}
                value={motto}
                onChange={(e) => setMotto(e.target.value)}
                placeholder="Kutipan singkat atau kalimat perkenalan (boleh dikosongkan)..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500 resize-none"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="flex-1 py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-amber-300" />
                    {editingId ? "Simpan Perubahan" : "Simpan Pengurus"}
                  </>
                )}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="px-4 py-3.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: DAFTAR SELURUH PENGURUS */}
        <div className="lg:col-span-7 space-y-4">
          {/* Filter & Search Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <span className="text-sm font-extrabold text-emerald-950">
                Daftar Struktur Pengurus ({filteredList.length} dari{" "}
                {pengurusList.length})
              </span>
              <div className="relative sm:w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, jabatan, divisi..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            {uniqueDivisions.length > 1 && (
              <div className="flex flex-wrap gap-1.5">
                {uniqueDivisions.map((div) => (
                  <button
                    key={div}
                    type="button"
                    onClick={() => setDivisiFilter(div)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      divisiFilter === div
                        ? "bg-emerald-700 text-white"
                        : "bg-slate-100 text-slate-600 hover:bg-emerald-50"
                    }`}
                  >
                    {div}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loadingList ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 text-sm font-semibold text-emerald-700">
              Memuat daftar pengurus dari Supabase...
            </div>
          ) : filteredList.length === 0 ? (
            <div className="bg-white rounded-3xl p-10 text-center border border-slate-200 space-y-2">
              <p className="text-sm font-bold text-emerald-950">
                {pengurusList.length === 0
                  ? "Belum ada data pengurus di tabel pengurus_hmps."
                  : "Tidak ada pengurus yang cocok dengan filter pencarian."}
              </p>
              <p className="text-xs text-slate-500">
                {pengurusList.length === 0
                  ? "Gunakan formulir di sebelah kiri untuk menambahkan Ketua Umum, BPH, hingga seluruh anggota divisi."
                  : "Coba ubah kata kunci atau pilih divisi Semua."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredList.map((member) => {
                const isBeingEdited = editingId === member.id;
                const initials = getInitialsFromName(member.nama);

                return (
                  <div
                    key={member.id}
                    className={`bg-white rounded-3xl p-4 sm:p-5 border transition-all ${
                      isBeingEdited
                        ? "border-amber-400 ring-2 ring-amber-400/30 shadow-md"
                        : "border-slate-200/80 hover:border-emerald-200 shadow-xs"
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        {/* Foto atau Fallback Inisial */}
                        <div className="relative w-14 h-16 rounded-2xl overflow-hidden shrink-0 border border-emerald-100 bg-gradient-to-br from-emerald-600 to-teal-700 flex items-center justify-center shadow-2xs">
                          {member.foto_url ? (
                            <img
                              src={member.foto_url}
                              alt={member.nama}
                              className="w-full h-full object-cover object-top"
                            />
                          ) : (
                            <span className="text-sm font-extrabold text-white">
                              {initials}
                            </span>
                          )}
                          <span className="absolute top-1 left-1 px-1.5 py-0.2 rounded-md bg-emerald-950/80 text-amber-300 text-[10px] font-extrabold">
                            #{member.urutan}
                          </span>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-700 text-white">
                              {member.jabatan}
                            </span>
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-950 border border-amber-200">
                              {member.divisi}
                            </span>
                          </div>

                          <h4 className="font-extrabold text-sm sm:text-base text-emerald-950 truncate">
                            {member.nama}
                          </h4>

                          {member.motto ? (
                            <p className="text-xs text-slate-600 italic flex items-start gap-1 line-clamp-2">
                              <Quote className="w-3 h-3 text-amber-500 shrink-0 mt-0.5" />
                              <span>&ldquo;{member.motto}&rdquo;</span>
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-400">
                              Tanpa motto (disembunyikan di halaman utama)
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Edit & Hapus */}
                      <div className="flex items-center justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleStartEdit(member)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-800 hover:text-white border border-emerald-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(member.id, member.nama)}
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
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
