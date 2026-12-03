"use client";

import { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  GraduationCap,
  Megaphone,
  X,
  ZoomIn,
} from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { CampusBrochureRow } from "@/lib/supabase/types";

export default function CampusBrochureSection() {
  const configured = isSupabaseConfigured();
  const [brochure, setBrochure] = useState<CampusBrochureRow | null>(null);
  const [slideIndex, setSlideIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  useEffect(() => {
    if (!configured) return;

    const loadBrochure = async () => {
      try {
        const res = await fetch("/api/brochure", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (json.brochure) {
          setBrochure(json.brochure as CampusBrochureRow);
        }
      } catch {
        // Abaikan jika jaringan gagal
      }
    };

    loadBrochure();
  }, [configured]);

  const slides = brochure
    ? [
        brochure.image_url
          ? { label: "Halaman Depan", url: brochure.image_url }
          : null,
        brochure.image_url_back
          ? { label: "Halaman Belakang", url: brochure.image_url_back }
          : null,
      ].filter((item): item is { label: string; url: string } => Boolean(item))
    : [];

  useEffect(() => {
    if (slides.length <= 1 || zoomOpen) return;
    const timer = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, zoomOpen]);

  if (!brochure || !brochure.is_active) {
    return null;
  }

  const safeIndex = slides.length > 0 ? slideIndex % slides.length : 0;
  const activeSlide = slides[safeIndex];

  const handlePrev = () => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev - 1 + slides.length) % slides.length);
  };

  const handleNext = () => {
    if (slides.length <= 1) return;
    setSlideIndex((prev) => (prev + 1) % slides.length);
  };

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
            {/* Poster Brosur 2 Slide (Depan & Belakang) */}
            {activeSlide && (
              <div className="lg:col-span-6 bg-emerald-50/50 p-5 sm:p-8 flex flex-col items-center justify-center gap-4 border-b lg:border-b-0 lg:border-r border-emerald-100">
                <div className="relative w-full max-w-md">
                  <button
                    type="button"
                    onClick={() => setZoomOpen(true)}
                    className="group relative rounded-2xl overflow-hidden border border-emerald-200/80 bg-white shadow-md cursor-zoom-in w-full block"
                    title="Klik untuk memperbesar brosur"
                  >
                    <img
                      src={activeSlide.url}
                      alt={`${brochure.judul} - ${activeSlide.label}`}
                      className="w-full max-h-[460px] object-contain mx-auto transition-transform duration-300 group-hover:scale-[1.02]"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-emerald-900/80 text-white text-[11px] font-bold backdrop-blur-xs">
                      {activeSlide.label}
                    </span>
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-950/80 text-white text-xs font-bold shadow-sm backdrop-blur-xs">
                      <ZoomIn className="w-3.5 h-3.5 text-amber-300" />
                      Perbesar
                    </span>
                  </button>

                  {slides.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={handlePrev}
                        aria-label="Slide brosur sebelumnya"
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-emerald-900 shadow-md border border-emerald-200 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={handleNext}
                        aria-label="Slide brosur berikutnya"
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white text-emerald-900 shadow-md border border-emerald-200 flex items-center justify-center cursor-pointer transition-transform hover:scale-105"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {slides.length > 1 && (
                  <div className="flex items-center gap-2">
                    {slides.map((s, idx) => (
                      <button
                        key={s.label}
                        type="button"
                        onClick={() => setSlideIndex(idx)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          idx === safeIndex
                            ? "bg-emerald-700 text-white border-emerald-700 shadow-xs"
                            : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300"
                        }`}
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Informasi & Tombol Pendaftaran */}
            <div
              className={`${
                activeSlide ? "lg:col-span-6" : "lg:col-span-12"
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
      {zoomOpen && activeSlide && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomOpen(false)}
        >
          <div
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col items-center gap-3"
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

            <div className="relative flex items-center justify-center w-full">
              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={handlePrev}
                  aria-label="Sebelumnya"
                  className="absolute left-2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-emerald-900 shadow-lg flex items-center justify-center cursor-pointer z-10"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <img
                src={activeSlide.url}
                alt={`${brochure.judul} - ${activeSlide.label}`}
                className="max-h-[80vh] w-auto object-contain rounded-2xl shadow-2xl bg-white"
              />

              {slides.length > 1 && (
                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Berikutnya"
                  className="absolute right-2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-emerald-900 shadow-lg flex items-center justify-center cursor-pointer z-10"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {slides.length > 1 && (
              <div className="flex items-center gap-2">
                {slides.map((s, idx) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                      idx === safeIndex
                        ? "bg-amber-400 text-emerald-950"
                        : "bg-white/20 text-white hover:bg-white/30"
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
