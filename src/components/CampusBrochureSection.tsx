"use client";

import { useEffect, useState } from "react";
import {
  ExternalLink,
  GraduationCap,
  Megaphone,
  X,
  ZoomIn,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CampusBrochureRow } from "@/lib/supabase/types";

export default function CampusBrochureSection() {
  const configured = isSupabaseConfigured();
  const [brochure, setBrochure] = useState<CampusBrochureRow | null>(null);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadBrochure = async () => {
      const { data, error } = await supabase
        .from("campus_brochure")
        .select("*")
        .eq("id", 1)
        .maybeSingle();

      if (!error && data) {
        setBrochure(data as CampusBrochureRow);
      }
    };

    loadBrochure();
  }, [configured]);

  if (!brochure || !brochure.is_active) {
    return null;
  }

  const rawUrl = brochure.registration_url?.trim() ?? "";
  const registrationHref = rawUrl
    ? /^https?:\/\//i.test(rawUrl)
      ? rawUrl
      : `https://${rawUrl}`
    : "";

  return (
    <section className="py-16 sm:py-20 bg-gradient-to-b from-white to-emerald-50/40 border-t border-emerald-100/70">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-[2rem] border border-emerald-200/80 shadow-xl shadow-emerald-900/5 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
            {/* Poster Brosur */}
            {brochure.image_url && (
              <div className="lg:col-span-6 bg-emerald-50/50 p-5 sm:p-8 flex items-center justify-center border-b lg:border-b-0 lg:border-r border-emerald-100">
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  className="group relative rounded-2xl overflow-hidden border border-emerald-200/80 bg-white shadow-md cursor-zoom-in w-full max-w-md"
                  title="Klik untuk memperbesar brosur"
                >
                  <img
                    src={brochure.image_url}
                    alt={brochure.judul}
                    className="w-full max-h-[460px] object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 text-white text-xs font-bold shadow-sm backdrop-blur-xs">
                    <ZoomIn className="w-3.5 h-3.5 text-amber-300" />
                    Perbesar Brosur
                  </span>
                </button>
              </div>
            )}

            {/* Informasi & Tombol Pendaftaran */}
            <div
              className={`${
                brochure.image_url ? "lg:col-span-6" : "lg:col-span-12"
              } p-8 sm:p-10 lg:p-12 space-y-5`}
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 border border-amber-200 text-amber-950 text-xs font-extrabold uppercase tracking-wider">
                <Megaphone className="w-4 h-4 text-amber-600" />
                Informasi Pendaftaran Kampus
              </div>

              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-emerald-950 leading-tight">
                {brochure.judul}
              </h2>

              {brochure.deskripsi && (
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed whitespace-pre-line">
                  {brochure.deskripsi}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2">
                {registrationHref ? (
                  <a
                    href={registrationHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-2xl bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold text-sm sm:text-base shadow-lg shadow-amber-400/25 transition-all hover:-translate-y-0.5"
                  >
                    <GraduationCap className="w-5 h-5 text-emerald-950" />
                    {brochure.button_text || "Daftar Sekarang"}
                    <ExternalLink className="w-4 h-4" />
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-bold">
                    <GraduationCap className="w-4 h-4 text-emerald-600" />
                    Pendaftaran Mahasiswa Baru Universitas IBN Tegal
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Perbesar Brosur */}
      {zoomOpen && brochure.image_url && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              className="absolute -top-3 -right-3 w-10 h-10 rounded-full bg-white text-slate-800 hover:bg-rose-50 hover:text-rose-600 shadow-lg flex items-center justify-center cursor-pointer z-10"
              aria-label="Tutup preview brosur"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={brochure.image_url}
              alt={brochure.judul}
              className="max-h-[85vh] w-auto object-contain rounded-2xl shadow-2xl bg-white"
            />
          </div>
        </div>
      )}
    </section>
  );
}
