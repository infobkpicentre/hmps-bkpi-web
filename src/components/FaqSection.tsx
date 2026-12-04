"use client";

import { useEffect, useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/supabase/config";

interface FaqItem {
  id: string;
  pertanyaan: string;
  jawaban: string;
  urutan: number;
  is_active: boolean;
}

export default function FaqSection() {
  const configured = isSupabaseConfigured();
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    if (!configured) return;

    const loadFaqs = async () => {
      try {
        const res = await fetch("/api/site-settings", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        const rows = (json.faqs ?? []) as FaqItem[];
        const activeRows = rows.filter((f) => f.is_active);
        setFaqs(activeRows);
        if (activeRows.length > 0) {
          setOpenId(activeRows[0].id);
        }
      } catch {
        // Biarkan kosong jika gagal memuat
      }
    };

    loadFaqs();
  }, [configured]);

  if (faqs.length === 0) {
    return null;
  }

  return (
    <section
      id="faq"
      className="py-16 sm:py-20 bg-emerald-50/40 border-t border-emerald-100/70"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-3 mb-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-4 h-4 text-emerald-600" />
            Pusat Bantuan
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 tracking-tight">
            Pertanyaan yang Sering Diajukan (FAQ)
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-2xl mx-auto">
            Informasi seputar layanan konseling, pendaftaran, dan kegiatan HMPS
            BKPI Universitas IBN Tegal.
          </p>
        </div>

        <div className="space-y-3">
          {faqs.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className={`bg-white rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? "border-emerald-300 shadow-sm"
                    : "border-emerald-100 hover:border-emerald-200"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : item.id)}
                  className="w-full px-5 sm:px-6 py-4 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-bold text-sm sm:text-base text-emerald-950">
                    {item.pertanyaan}
                  </span>
                  <ChevronDown
                    className={`w-5 h-5 text-emerald-600 shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 sm:px-6 pb-5 pt-0 text-sm text-slate-600 leading-relaxed border-t border-emerald-50 whitespace-pre-line">
                    <div className="pt-3">{item.jawaban}</div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
