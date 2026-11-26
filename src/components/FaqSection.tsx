"use client";

import { useState } from "react";
import { ChevronDown, HelpCircle } from "lucide-react";

interface FaqItem {
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Apakah layanan konseling di HMPS BKPI terjaga kerahasiaannya?",
    answer:
      "Ya, 100% rahasia. Seluruh sesi konseling bersama Dosen BKPI maupun Konselor Sebaya berpegang pada kode etik bimbingan dan konseling, serta data pengajuan dilindungi Row Level Security (RLS) sehingga hanya dapat diakses oleh klien, konselor terpilih, dan admin.",
  },
  {
    question: "Apa perbedaan Konselor Dosen BKPI dan Konselor Sebaya?",
    answer:
      "Dosen BKPI mendampingi kasus akademik mendalam, perencanaan karir, dan asesmen psikologis profesional. Konselor Sebaya adalah mahasiswa terlatih yang siap menjadi teman cerita sesama mahasiswa untuk isu manajemen waktu, adaptasi kampus, overthinking, maupun dinamika perkuliahan.",
  },
  {
    question: "Apakah layanan konseling ini gratis atau berbayar?",
    answer:
      "Status gratis atau berbayar dapat dilihat langsung pada badge masing-masing kategori konselor di halaman Layanan Konseling (/konseling). Jika sedang dalam mode gratis, Anda dapat langsung mengajukan jadwal tanpa biaya apa pun.",
  },
  {
    question: "Bagaimana cara mendapatkan konfirmasi jadwal dan menghubungi konselor?",
    answer:
      "Setelah mengajukan jadwal di halaman /konseling, pantau status pengajuan Anda di halaman Riwayat Saya (/dashboard-klien). Jika status sudah berubah menjadi Disetujui, detail lokasi/link meeting serta tombol Hubungi Konselor via WA akan aktif secara otomatis.",
  },
  {
    question: "Siapa pembuat website ini?",
    answer:
      "Website ini dikembangkan dan dikelola oleh Izang_kml selaku Web Developer.",
  },
];

export default function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggleItem = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="faq"
      className="py-20 bg-slate-50/70 border-t border-emerald-100/70"
    >
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5 text-emerald-600" />
            Pertanyaan Umum (FAQ)
          </span>
          <h2 className="mt-3 text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
            Sering Ditanyakan Mahasiswa
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-slate-600">
            Informasi singkat seputar layanan konseling, privasi data, dan
            penggunaan portal HMPS BKPI Universitas IBN Tegal.
          </p>
        </div>

        <div className="space-y-3.5">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={item.question}
                className={`rounded-3xl bg-white border transition-all duration-200 overflow-hidden ${
                  isOpen
                    ? "border-emerald-300 shadow-md shadow-emerald-900/5"
                    : "border-slate-200/80 hover:border-emerald-200 shadow-2xs"
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggleItem(idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className="font-bold text-sm sm:text-base text-emerald-950 leading-snug">
                    {item.question}
                  </span>
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all duration-200 ${
                      isOpen
                        ? "bg-emerald-600 text-white rotate-180"
                        : "bg-emerald-50 text-emerald-700"
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>

                {isOpen && (
                  <div className="px-6 pb-5 pt-0 text-sm text-slate-600 leading-relaxed border-t border-emerald-50">
                    <p className="pt-3.5">{item.answer}</p>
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
