"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Edit3,
  ExternalLink,
  HelpCircle,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { initialOrgProfile } from "@/data/mockData";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface FaqItem {
  id: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  is_active: boolean;
}

export default function AdminFaqContactTab() {
  const configured = isSupabaseConfigured();

  // State Link Kontak (Maps, Instagram, WA, Email)
  const [address, setAddress] = useState(initialOrgProfile.contact.address);
  const [mapsUrl, setMapsUrl] = useState("");
  const [email, setEmail] = useState(initialOrgProfile.contact.email);
  const [instagram, setInstagram] = useState(initialOrgProfile.contact.instagram);
  const [instagramUrl, setInstagramUrl] = useState("");
  const [whatsapp, setWhatsapp] = useState(initialOrgProfile.contact.whatsapp);
  const [whatsappUrl, setWhatsappUrl] = useState("");
  const [savingContact, setSavingContact] = useState(false);

  // State FAQ
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [pertanyaan, setPertanyaan] = useState("");
  const [jawaban, setJawaban] = useState("");
  const [urutan, setUrutan] = useState(10);
  const [faqActive, setFaqActive] = useState(true);
  const [savingFaq, setSavingFaq] = useState(false);

  const [loading, setLoading] = useState(configured);
  const [toast, setToast] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setErrorMsg(null);
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    if (!configured) return;

    const loadAll = async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/site-settings", { cache: "no-store" });
        if (res.ok) {
          const json = await res.json();
          if (Array.isArray(json.faqs)) {
            setFaqs(json.faqs as FaqItem[]);
          }
          if (json.kontak && typeof json.kontak === "object") {
            const k = json.kontak as Record<string, string>;
            if (k.address) setAddress(k.address);
            if (k.maps_url !== undefined) setMapsUrl(k.maps_url);
            if (k.email) setEmail(k.email);
            if (k.instagram) setInstagram(k.instagram);
            if (k.instagram_url !== undefined) setInstagramUrl(k.instagram_url);
            if (k.whatsapp) setWhatsapp(k.whatsapp);
            if (k.whatsapp_url !== undefined) setWhatsappUrl(k.whatsapp_url);
          }
        }
      } catch {
        // Gunakan nilai awal jika gagal
      } finally {
        setLoading(false);
      }
    };

    loadAll();
  }, [configured]);

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (configured) {
      setSavingContact(true);
      try {
        const res = await fetch("/api/admin/site-settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_contact",
            address,
            maps_url: mapsUrl,
            email,
            instagram,
            instagram_url: instagramUrl,
            whatsapp,
            whatsapp_url: whatsappUrl,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menyimpan link kontak.");
          return;
        }
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menyimpan link kontak.");
        return;
      } finally {
        setSavingContact(false);
      }
    }

    showNotice("Link Maps, Instagram, & WhatsApp berhasil disimpan!");
  };

  const resetFaqForm = () => {
    setEditingFaqId(null);
    setPertanyaan("");
    setJawaban("");
    setUrutan(faqs.length > 0 ? (faqs.length + 1) * 10 : 10);
    setFaqActive(true);
  };

  const handleEditFaq = (item: FaqItem) => {
    setEditingFaqId(item.id);
    setPertanyaan(item.pertanyaan);
    setJawaban(item.jawaban);
    setUrutan(item.urutan);
    setFaqActive(item.is_active);
    setErrorMsg(null);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!pertanyaan.trim() || !jawaban.trim()) {
      setErrorMsg("Pertanyaan dan jawaban FAQ wajib diisi.");
      return;
    }

    if (configured) {
      setSavingFaq(true);
      try {
        const res = await fetch("/api/admin/site-settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: editingFaqId ? "update_faq" : "create_faq",
            id: editingFaqId,
            pertanyaan: pertanyaan.trim(),
            jawaban: jawaban.trim(),
            urutan,
            is_active: faqActive,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menyimpan FAQ.");
          return;
        }

        const savedFaq = json.faq as FaqItem;
        if (editingFaqId) {
          setFaqs((prev) =>
            prev
              .map((f) => (f.id === editingFaqId ? savedFaq : f))
              .sort((a, b) => a.urutan - b.urutan)
          );
          showNotice("FAQ berhasil diperbarui!");
        } else {
          setFaqs((prev) =>
            [...prev, savedFaq].sort((a, b) => a.urutan - b.urutan)
          );
          showNotice("FAQ baru berhasil ditambahkan!");
        }
        resetFaqForm();
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menyimpan FAQ.");
      } finally {
        setSavingFaq(false);
      }
      return;
    }

    const mockItem: FaqItem = {
      id: editingFaqId ?? `faq-${Date.now()}`,
      pertanyaan: pertanyaan.trim(),
      jawaban: jawaban.trim(),
      urutan,
      is_active: faqActive,
    };
    setFaqs((prev) =>
      editingFaqId
        ? prev.map((f) => (f.id === editingFaqId ? mockItem : f))
        : [...prev, mockItem]
    );
    resetFaqForm();
    showNotice("FAQ disimpan (Mode Simulasi).");
  };

  const handleDeleteFaq = async (id: string) => {
    if (!window.confirm("Hapus pertanyaan FAQ ini?")) return;
    setErrorMsg(null);

    if (configured) {
      try {
        const res = await fetch("/api/admin/site-settings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "delete_faq", id }),
        });
        const json = await res.json();
        if (!res.ok) {
          setErrorMsg(json.error ?? "Gagal menghapus FAQ.");
          return;
        }
      } catch {
        setErrorMsg("Terjadi gangguan jaringan saat menghapus FAQ.");
        return;
      }
    }

    setFaqs((prev) => prev.filter((f) => f.id !== id));
    if (editingFaqId === id) resetFaqForm();
    showNotice("FAQ berhasil dihapus.");
  };

  return (
    <div className="space-y-8">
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
          Memuat pengaturan FAQ &amp; Kontak...
        </div>
      ) : (
        <>
          {/* BAGIAN 1: LINK MAPS, INSTAGRAM & WHATSAPP DI FOOTER */}
          <form
            onSubmit={handleSaveContact}
            className="bg-white rounded-3xl p-6 sm:p-8 border border-emerald-200/80 shadow-sm space-y-5"
          >
            <div className="border-b border-slate-100 pb-4">
              <h2 className="text-lg font-extrabold text-emerald-950 flex items-center gap-2">
                <MapPin className="w-5 h-5 text-emerald-600" />
                Link Google Maps, Instagram &amp; WhatsApp (Footer)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Atur alamat, link Google Maps kampus, link Instagram, dan link
                WhatsApp agar bisa diklik langsung oleh pengunjung di bagian
                bawah website.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    Teks Alamat Sekretariat
                  </span>
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    Link Google Maps (URL)
                  </span>
                </label>
                <input
                  type="text"
                  value={mapsUrl}
                  onChange={(e) => setMapsUrl(e.target.value)}
                  placeholder="https://maps.google.com/?q=Universitas+IBN+Tegal"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <AtSign className="w-3.5 h-3.5 text-emerald-600" />
                    Username Instagram (Teks Tampil)
                  </span>
                </label>
                <input
                  type="text"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@hmpsbkpi.ibntegal"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    Link Instagram (URL)
                  </span>
                </label>
                <input
                  type="text"
                  value={instagramUrl}
                  onChange={(e) => setInstagramUrl(e.target.value)}
                  placeholder="https://www.instagram.com/hmpsbkpi.ibntegal/"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    Nomor WhatsApp (Teks Tampil)
                  </span>
                </label>
                <input
                  type="text"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="+62 857-4200-8812"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
                    Link WhatsApp (URL / wa.me)
                  </span>
                </label>
                <input
                  type="text"
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                  placeholder="https://wa.me/6285742008812"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-emerald-600" />
                    Alamat Email HMPS
                  </span>
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingContact}
              className="px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              {savingContact ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 text-amber-300" />
                  Simpan Link Kontak &amp; Sosmed
                </>
              )}
            </button>
          </form>

          {/* BAGIAN 2: KELOLA FAQ DINAMIS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleSaveFaq}
              className="lg:col-span-5 bg-white rounded-3xl border border-emerald-200/80 shadow-sm overflow-hidden"
            >
              <div
                className={`p-5 text-white flex items-center justify-between ${
                  editingFaqId
                    ? "bg-gradient-to-r from-amber-600 to-emerald-700"
                    : "bg-gradient-to-r from-emerald-700 to-teal-700"
                }`}
              >
                <div className="flex items-center gap-2 font-extrabold text-sm">
                  {editingFaqId ? (
                    <>
                      <Edit3 className="w-4 h-4 text-amber-300" />
                      Edit Pertanyaan FAQ
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 text-amber-300" />
                      Tambah FAQ Baru
                    </>
                  )}
                </div>
                {editingFaqId && (
                  <button
                    type="button"
                    onClick={resetFaqForm}
                    className="text-xs font-bold bg-white/15 hover:bg-white/25 px-2.5 py-1 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Batal
                  </button>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Pertanyaan *
                  </label>
                  <input
                    type="text"
                    required
                    value={pertanyaan}
                    onChange={(e) => setPertanyaan(e.target.value)}
                    placeholder="Contoh: Apakah layanan konseling bersifat rahasia?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Jawaban *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={jawaban}
                    onChange={(e) => setJawaban(e.target.value)}
                    placeholder="Tulis jawaban lengkap dan jelas untuk mahasiswa..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Urutan Tampil
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={urutan}
                      onChange={(e) => setUrutan(Number(e.target.value) || 10)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      Status Tampil
                    </label>
                    <button
                      type="button"
                      onClick={() => setFaqActive((prev) => !prev)}
                      className={`w-full py-2.5 px-3 rounded-xl border text-xs font-bold cursor-pointer ${
                        faqActive
                          ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                          : "bg-slate-100 border-slate-200 text-slate-500"
                      }`}
                    >
                      {faqActive ? "Aktif (Tampil)" : "Disembunyikan"}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={savingFaq}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                >
                  {savingFaq ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4 text-amber-300" />
                      {editingFaqId ? "Simpan Perubahan FAQ" : "Tambah ke FAQ"}
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Daftar FAQ Tersimpan */}
            <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="font-extrabold text-base text-emerald-950 flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-emerald-600" />
                  Daftar FAQ ({faqs.length})
                </h3>
                <span className="text-xs text-slate-500">
                  Tampil di Beranda jika minimal 1 FAQ aktif
                </span>
              </div>

              {faqs.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-500">
                  Belum ada FAQ. Bagian FAQ di Beranda otomatis tersembunyi
                  sampai Anda menambahkan FAQ aktif.
                </div>
              ) : (
                <div className="space-y-3">
                  {faqs.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/80 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800">
                              #{item.urutan}
                            </span>
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                                item.is_active
                                  ? "bg-emerald-100 text-emerald-800"
                                  : "bg-slate-200 text-slate-600"
                              }`}
                            >
                              {item.is_active ? "Aktif" : "Nonaktif"}
                            </span>
                          </div>
                          <h4 className="font-bold text-sm text-emerald-950">
                            {item.pertanyaan}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                            {item.jawaban}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditFaq(item)}
                            className="p-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-slate-200 cursor-pointer"
                            title="Edit FAQ"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteFaq(item.id)}
                            className="p-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
                            title="Hapus FAQ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
