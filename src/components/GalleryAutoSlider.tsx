"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import {
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
} from "lucide-react";
import { initialGalleries, type GalleryItem } from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { OrganizationGalleryRow } from "@/lib/supabase/types";

interface SlideItem {
  key: string;
  imageUrl: string;
  judul: string | null;
  deskripsi: string | null;
  tanggal_kegiatan: string | null;
}

function formatIndonesianDate(dateStr: string | null): string | null {
  if (!dateStr) return null;
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function flattenGalleries(items: GalleryItem[]): SlideItem[] {
  const result: SlideItem[] = [];
  items.forEach((item) => {
    const urls = Array.isArray(item.image_urls) ? item.image_urls : [];
    urls.forEach((url, idx) => {
      if (url) {
        result.push({
          key: `${item.id}-${idx}`,
          imageUrl: url,
          judul: item.judul ?? null,
          deskripsi: item.deskripsi ?? null,
          tanggal_kegiatan: item.tanggal_kegiatan ?? null,
        });
      }
    });
  });
  return result;
}

export default function GalleryAutoSlider() {
  const configured = isSupabaseConfigured();
  const [slides, setSlides] = useState<SlideItem[]>(() =>
    flattenGalleries(initialGalleries)
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Touch swipe tracking
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadGalleries = async () => {
      const { data, error } = await supabase
        .from("organization_galleries")
        .select("id, image_urls, judul, deskripsi, tanggal_kegiatan, created_at")
        .order("created_at", { ascending: false });

      if (!error && data && data.length > 0) {
        const liveSlides = flattenGalleries(data as OrganizationGalleryRow[]);
        if (liveSlides.length > 0) {
          setSlides(liveSlides);
          setCurrentIndex(0);
        }
      }
    };

    loadGalleries();
  }, [configured]);

  const totalSlides = slides.length;

  const goNext = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % totalSlides);
  }, [totalSlides]);

  const goPrev = useCallback(() => {
    if (totalSlides <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
  }, [totalSlides]);

  // Auto-play setiap 4 detik, berhenti sementara saat di-hover / disentuh
  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % totalSlides);
    }, 4000);
    return () => clearInterval(timer);
  }, [isPaused, totalSlides]);

  const handleTouchStart = (e: React.TouchEvent) => {
    setIsPaused(true);
    touchStartX.current = e.targetTouches[0].clientX;
    touchEndX.current = null;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current !== null && touchEndX.current !== null) {
      const distance = touchStartX.current - touchEndX.current;
      if (distance > 40) {
        goNext();
      } else if (distance < -40) {
        goPrev();
      }
    }
    touchStartX.current = null;
    touchEndX.current = null;
    setIsPaused(false);
  };

  if (totalSlides === 0) return null;

  return (
    <section
      id="dokumentasi"
      className="py-20 bg-gradient-to-b from-white via-emerald-50/40 to-white border-t border-emerald-100/70"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
              <Camera className="w-3.5 h-3.5 text-emerald-600" />
              Galeri HMPS BKPI
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
              Dokumentasi &amp; Kegiatan HMPS BKPI
            </h2>
            <p className="mt-2 text-slate-600">
              Momen kebersamaan, seminar, pelatihan konselor sebaya, dan
              pengabdian masyarakat mahasiswa BKPI Universitas IBN Tegal.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 bg-white px-3.5 py-2 rounded-full border border-emerald-200/80 shadow-2xs w-fit">
            {isPaused ? (
              <>
                <Pause className="w-3.5 h-3.5 text-amber-500" />
                <span>Slider Dijeda</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-emerald-600 fill-emerald-600" />
                <span>Auto-Play • 4 Detik</span>
              </>
            )}
            <span className="text-slate-300">|</span>
            <span className="text-emerald-700">
              {currentIndex + 1} / {totalSlides}
            </span>
          </div>
        </div>

        {/* Carousel Container */}
        <div
          className="relative rounded-[2rem] overflow-hidden bg-white border-2 border-emerald-100 shadow-xl shadow-emerald-900/5 select-none group"
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Slides Track */}
          <div
            className="flex transition-transform duration-700 ease-out"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
          >
            {slides.map((slide) => {
              const formattedDate = formatIndonesianDate(slide.tanggal_kegiatan);
              const hasJudul = Boolean(slide.judul && slide.judul.trim());
              const hasTanggal = Boolean(formattedDate);
              const hasDeskripsi = Boolean(
                slide.deskripsi && slide.deskripsi.trim()
              );
              const hasCaption = hasJudul || hasTanggal || hasDeskripsi;

              return (
                <div
                  key={slide.key}
                  className="relative w-full shrink-0 aspect-[16/10] sm:aspect-[16/8.5] lg:aspect-[16/7.5] bg-emerald-950/5 overflow-hidden"
                >
                  <img
                    src={slide.imageUrl}
                    alt={slide.judul || "Dokumentasi Kegiatan HMPS BKPI"}
                    className="w-full h-full object-cover"
                    draggable={false}
                  />

                  {/* Keterangan Dinamis: HANYA tampil jika minimal ada Nama Kegiatan, Tanggal, atau Deskripsi */}
                  {hasCaption && (
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-emerald-950/90 via-emerald-950/60 to-transparent pt-16 pb-6 sm:pb-8 px-5 sm:px-10 text-white">
                      <div className="max-w-3xl space-y-2">
                        {hasTanggal && (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 text-emerald-950 text-[11px] sm:text-xs font-extrabold shadow-xs">
                            <Calendar className="w-3.5 h-3.5" />
                            {formattedDate}
                          </span>
                        )}
                        {hasJudul && (
                          <h3 className="text-lg sm:text-2xl lg:text-3xl font-extrabold tracking-tight leading-snug drop-shadow-xs">
                            {slide.judul}
                          </h3>
                        )}
                        {hasDeskripsi && (
                          <p className="text-xs sm:text-sm lg:text-base text-emerald-50/90 leading-relaxed line-clamp-2 sm:line-clamp-3">
                            {slide.deskripsi}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Left & Right Arrow Navigation */}
          {totalSlides > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Foto sebelumnya"
                className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 hover:bg-amber-400 text-emerald-950 shadow-lg border border-emerald-100 flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>

              <button
                type="button"
                onClick={goNext}
                aria-label="Foto berikutnya"
                className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/90 hover:bg-amber-400 text-emerald-950 shadow-lg border border-emerald-100 flex items-center justify-center transition-all hover:scale-105 cursor-pointer"
              >
                <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </>
          )}
        </div>

        {/* Indicator Dots */}
        {totalSlides > 1 && (
          <div className="flex items-center justify-center gap-2 mt-5">
            {slides.map((s, idx) => {
              const isActive = idx === currentIndex;
              return (
                <button
                  key={s.key}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={`Tampilkan foto ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? "w-8 bg-emerald-600 ring-2 ring-amber-300"
                      : "w-2.5 bg-emerald-200 hover:bg-emerald-400"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
