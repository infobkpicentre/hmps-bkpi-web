"use client";

import { useEffect, useState } from "react";
import { Quote, Users } from "lucide-react";
import {
  initialOrgProfile,
  initialPengurusList,
  type PengurusItem,
} from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getInitialsFromName } from "@/lib/supabase/mappers";
import type { PengurusHmpsRow } from "@/lib/supabase/types";

const FALLBACK_GRADIENTS = [
  "from-emerald-600 via-emerald-700 to-teal-800",
  "from-teal-600 via-emerald-600 to-green-800",
  "from-emerald-700 via-teal-700 to-emerald-900",
  "from-amber-500 via-emerald-600 to-teal-800",
];

export default function BoardStructureSection() {
  const configured = isSupabaseConfigured();
  const [members, setMembers] = useState<PengurusItem[]>(initialPengurusList);
  const [selectedDivisi, setSelectedDivisi] = useState<string>("Semua");

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadPengurus = async () => {
      // Ambil SEMUA pengurus tanpa batas jumlah (tanpa .limit / .slice), urut berdasarkan urutan ascending
      const { data, error } = await supabase
        .from("pengurus_hmps")
        .select("id, nama, jabatan, divisi, motto, urutan, foto_url")
        .order("urutan", { ascending: true })
        .order("created_at", { ascending: true });

      if (!error && data && data.length > 0) {
        setMembers(data as PengurusHmpsRow[]);
      }
    };

    loadPengurus();
  }, [configured]);

  // Daftar divisi unik sesuai urutan kemunculan (sehingga BPH otomatis di urutan pertama)
  const divisions = Array.from(new Set(members.map((m) => m.divisi)));

  const filteredMembers =
    selectedDivisi === "Semua"
      ? members
      : members.filter((m) => m.divisi === selectedDivisi);

  return (
    <section id="pengurus" className="py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading & Division Filter */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-bold uppercase tracking-wider">
              <Users className="w-3.5 h-3.5" />
              Struktur Organisasi
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
              Struktur Pengurus HMPS BKPI
            </h2>
            <p className="mt-2 text-slate-600 text-sm sm:text-base">
              Mengenal seluruh jajaran pengurus yang berdedikasi menggerakkan
              program kerja dan layanan pendampingan di{" "}
              {initialOrgProfile.period}.
            </p>
          </div>

          <div className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-3.5 py-2 rounded-full w-fit">
            Total {members.length} Pengurus • {divisions.length} Divisi
          </div>
        </div>

        {/* Interactive Division Filter Pills (nyaman di-swipe horizontal di layar HP) */}
        {divisions.length > 1 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-8 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedDivisi("Semua")}
              className={`shrink-0 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
                selectedDivisi === "Semua"
                  ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/20"
                  : "bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800"
              }`}
            >
              <span>Semua Divisi</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                  selectedDivisi === "Semua"
                    ? "bg-amber-400 text-emerald-950"
                    : "bg-white text-slate-600"
                }`}
              >
                {members.length}
              </span>
            </button>

            {divisions.map((div) => {
              const count = members.filter((m) => m.divisi === div).length;
              const isActive = selectedDivisi === div;
              return (
                <button
                  key={div}
                  type="button"
                  onClick={() => setSelectedDivisi(div)}
                  className={`shrink-0 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold transition-all cursor-pointer flex items-center gap-2 ${
                    isActive
                      ? "bg-emerald-800 text-white shadow-sm"
                      : "bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800"
                  }`}
                >
                  <span>{div}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
                      isActive
                        ? "bg-amber-400 text-emerald-950"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Responsive Grid (2 kolom proporsional di HP agar tetap ringkas walau pengurus banyak, 4 kolom di Desktop) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6">
          {filteredMembers.map((member, index) => {
            const initials = getInitialsFromName(member.nama);
            const hasFoto = Boolean(member.foto_url && member.foto_url.trim());
            const hasMotto = Boolean(member.motto && member.motto.trim());
            const gradient =
              FALLBACK_GRADIENTS[index % FALLBACK_GRADIENTS.length];
            const isBph =
              member.divisi.toUpperCase() === "BPH" ||
              member.divisi.toLowerCase().includes("pengurus harian");

            return (
              <div
                key={member.id}
                className="group bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 hover:border-emerald-300 shadow-xs hover:shadow-xl hover:shadow-emerald-900/5 transition-all duration-300 overflow-hidden flex flex-col"
              >
                {/* Bingkai Foto Proporsional (Portrait 4:4.3) */}
                <div className="relative aspect-[4/4.3] w-full overflow-hidden bg-slate-100">
                  {hasFoto ? (
                    <img
                      src={member.foto_url!}
                      alt={member.nama}
                      className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                      loading="lazy"
                    />
                  ) : (
                    /* Fallback Inisial Nama Estetik jika foto belum diunggah */
                    <div
                      className={`w-full h-full bg-gradient-to-br ${gradient} flex flex-col items-center justify-center relative select-none`}
                    >
                      <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-amber-300/20 blur-xl" />
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/25 flex items-center justify-center shadow-inner">
                        <span className="text-xl sm:text-2xl font-extrabold text-white tracking-wider">
                          {initials}
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Badge Divisi di Pojok Atas Foto */}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1 pointer-events-none">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] sm:text-[11px] font-extrabold shadow-xs backdrop-blur-md truncate ${
                        isBph
                          ? "bg-amber-400/95 text-emerald-950"
                          : "bg-emerald-950/80 text-white"
                      }`}
                    >
                      {member.divisi}
                    </span>
                  </div>
                </div>

                {/* Detail Pengurus & Motto */}
                <div className="p-3.5 sm:p-5 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <span className="inline-block px-2 py-0.5 rounded-md text-[10px] sm:text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-100 mb-1.5">
                      {member.jabatan}
                    </span>
                    <h3 className="font-extrabold text-xs sm:text-base text-emerald-950 leading-snug group-hover:text-emerald-700 transition-colors line-clamp-2">
                      {member.nama}
                    </h3>
                  </div>

                  {/* Kata-kata / Motto: Tampil estetik jika diisi, disembunyikan sepenuhnya jika kosong */}
                  {hasMotto && (
                    <div className="pt-2.5 border-t border-slate-100">
                      <p className="text-[11px] sm:text-xs text-slate-600 italic leading-relaxed flex items-start gap-1.5">
                        <Quote className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-500 shrink-0 mt-0.5 fill-amber-100" />
                        <span className="line-clamp-3">
                          &ldquo;{member.motto}&rdquo;
                        </span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
