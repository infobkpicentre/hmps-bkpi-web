"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  HeartHandshake,
  RotateCcw,
  Sparkles,
  Users,
  FileText,
} from "lucide-react";
import {
  initialQuestionnaires,
  LIKERT_OPTIONS,
  type Questionnaire,
} from "@/data/mockData";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function AngketPage() {
  const configured = isSupabaseConfigured();
  const [questionnairesList, setQuestionnairesList] = useState<Questionnaire[]>(
    initialQuestionnaires
  );
  const [activeQuestionnaire, setActiveQuestionnaire] =
    useState<Questionnaire | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);

  useEffect(() => {
    if (!configured) return;
    const supabase = createClient();
    if (!supabase) return;

    const loadQuestionnaires = async () => {
      const { data } = await supabase
        .from("questionnaires")
        .select("*, questions(id, aspek, pertanyaan, urutan)")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (data && data.length > 0) {
        const mapped: Questionnaire[] = data.map((q, idx) => ({
          id: q.id,
          title: q.judul,
          shortTitle: q.judul.slice(0, 28),
          category: q.kategori,
          description: q.deskripsi ?? "",
          estimatedMinutes: q.estimasi_menit ?? 4,
          respondentsCount: 0,
          isActive: q.is_active,
          badgeColor:
            idx % 3 === 1 ? "amber" : idx % 3 === 2 ? "teal" : "emerald",
          questions: Array.isArray(q.questions)
            ? [...q.questions]
                .sort((a, b) => (a.urutan ?? 0) - (b.urutan ?? 0))
                .map((qs) => ({
                  id: qs.id,
                  aspect: qs.aspek,
                  text: qs.pertanyaan,
                }))
            : [],
        }));
        setQuestionnairesList(mapped);
      }
    };

    loadQuestionnaires();
  }, [configured]);

  const handleStart = (q: Questionnaire) => {
    setActiveQuestionnaire(q);
    setAnswers({});
    setIsSubmitted(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSelectOption = (questionId: string, value: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  };

  const handleBackToList = () => {
    setActiveQuestionnaire(null);
    setAnswers({});
    setIsSubmitted(false);
  };

  const totalQuestions = activeQuestionnaire?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const progressPercent =
    totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  const calculateResult = () => {
    if (!activeQuestionnaire) return null;
    const totalScore = Object.values(answers).reduce((sum, v) => sum + v, 0);
    const maxScore = activeQuestionnaire.questions.length * 4;
    const percentage = Math.round((totalScore / maxScore) * 100);

    if (percentage >= 75) {
      return {
        totalScore,
        maxScore,
        percentage,
        level: "Sangat Baik & Seimbang",
        color: "emerald",
        message:
          "Kesejahteraan dan refleksi dirimu berada pada kategori yang sangat positif. Pertahankan kebiasaan sehat, ritme istirahat, dan lingkungan suportif yang sudah kamu bangun!",
      };
    }
    if (percentage >= 50) {
      return {
        totalScore,
        maxScore,
        percentage,
        level: "Cukup Stabil — Perlu Sedikit Jeda",
        color: "amber",
        message:
          "Secara umum kamu masih mampu mengelola dinamika perkuliahan dengan baik, namun ada beberapa aspek yang mulai butuh perhatian. Jangan ragu meluangkan waktu istirahat atau bercerita dengan teman dekat.",
      };
    }
    return {
      totalScore,
      maxScore,
      percentage,
      level: "Perlu Dukungan & Pendampingan",
      color: "rose",
      message:
        "Sepertinya akhir-akhir ini kamu sedang menghadapi tekanan yang cukup berat. Kamu tidak harus melewatinya sendirian — Dosen BKPI & Konselor Sebaya siap mendengarkan dengan hangat dan rahasia.",
    };
  };

  const handleSubmitAnswers = async () => {
    if (!activeQuestionnaire) return;
    const computed = calculateResult();

    if (configured && computed) {
      const supabase = createClient();
      if (supabase) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          await supabase.from("responses").insert({
            questionnaire_id: activeQuestionnaire.id,
            klien_id: user.id,
            jawaban: answers,
            skor_total: computed.totalScore,
            skor_maksimal: computed.maxScore,
            kategori_hasil: computed.level,
          });
        }
      }
    }

    setIsSubmitted(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const result = isSubmitted ? calculateResult() : null;

  return (
    <div className="bg-slate-50/60 min-h-screen pb-24">
      {/* Header */}
      <section className="bg-gradient-to-b from-emerald-50 via-white to-slate-50/60 border-b border-emerald-100/70 pt-12 pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          {!activeQuestionnaire ? (
            <div className="max-w-3xl space-y-3">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-900 text-xs font-bold uppercase tracking-wider">
                <ClipboardCheck className="w-4 h-4 text-amber-600" />
                Angket &amp; Kuesioner Reflektif
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-emerald-950 tracking-tight">
                Kenali Kondisi Dirimu Melalui Angket Skala Likert
              </h1>
              <p className="text-slate-600 text-base sm:text-lg leading-relaxed">
                Pilih instrumen angket yang tersedia di bawah ini. Pengisian
                menggunakan skala Likert 1–4 secara interaktif dan hasilnya
                langsung ditampilkan sebagai bahan refleksi pribadi.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <button
                type="button"
                onClick={handleBackToList}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-900 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Daftar Angket
              </button>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                  <span className="inline-block px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold mb-2">
                    {activeQuestionnaire.category}
                  </span>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-emerald-950">
                    {activeQuestionnaire.title}
                  </h1>
                </div>
                {!isSubmitted && (
                  <div className="bg-white px-4 py-2.5 rounded-2xl border border-emerald-200 shadow-xs shrink-0">
                    <div className="flex items-center justify-between gap-6 text-xs font-bold text-emerald-900 mb-1.5">
                      <span>Progres Pengerjaan</span>
                      <span>
                        {answeredCount}/{totalQuestions} Soal ({progressPercent}
                        %)
                      </span>
                    </div>
                    <div className="w-48 h-2 bg-emerald-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        {!activeQuestionnaire && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {questionnairesList.map((item) => {
              const badgeStyle =
                item.badgeColor === "amber"
                  ? "bg-amber-100 text-amber-900 border-amber-200"
                  : item.badgeColor === "teal"
                  ? "bg-teal-100 text-teal-900 border-teal-200"
                  : "bg-emerald-100 text-emerald-900 border-emerald-200";

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl p-6 border border-slate-200/80 hover:border-emerald-300 shadow-sm hover:shadow-xl hover:shadow-emerald-900/5 transition-all flex flex-col justify-between"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold border ${badgeStyle}`}
                      >
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                        <Clock className="w-3.5 h-3.5 text-emerald-600" />
                        ~{item.estimatedMinutes} menit
                      </span>
                    </div>

                    <h2 className="text-lg font-extrabold text-emerald-950 leading-snug">
                      {item.title}
                    </h2>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>

                  <div className="pt-6 mt-6 border-t border-slate-100 space-y-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5 text-emerald-600" />
                        {item.questions.length} Pertanyaan (Likert 1–4)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-amber-500" />
                        {item.respondentsCount} Responden
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleStart(item)}
                      className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      Mulai Kerjakan Angket
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {activeQuestionnaire && !isSubmitted && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="bg-amber-50/90 border border-amber-200/80 rounded-2xl p-4 sm:p-5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-amber-900 mb-3">
                <Sparkles className="w-4 h-4 text-amber-600" />
                Panduan Pilihan Skala Likert (1 – 4)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {LIKERT_OPTIONS.map((opt) => (
                  <div
                    key={opt.value}
                    className="bg-white rounded-xl px-3 py-2 border border-amber-200/70 flex items-center gap-2.5"
                  >
                    <span className="w-6 h-6 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      {opt.value}
                    </span>
                    <span className="text-xs font-semibold text-slate-700 leading-tight">
                      {opt.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              {activeQuestionnaire.questions.map((question, idx) => {
                const selectedVal = answers[question.id];
                return (
                  <div
                    key={question.id}
                    className={`bg-white rounded-3xl p-5 sm:p-6 border transition-all ${
                      selectedVal
                        ? "border-emerald-300 shadow-sm"
                        : "border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-start gap-3.5 mb-5">
                      <span
                        className={`w-8 h-8 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                          selectedVal
                            ? "bg-emerald-600 text-white"
                            : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="space-y-1">
                        <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-md">
                          {question.aspect}
                        </span>
                        <p className="text-sm sm:text-base font-semibold text-emerald-950 leading-relaxed">
                          {question.text}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                      {LIKERT_OPTIONS.map((opt) => {
                        const isChosen = selectedVal === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              handleSelectOption(question.id, opt.value)
                            }
                            className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-2.5 cursor-pointer ${
                              isChosen
                                ? "bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/20 scale-[1.01]"
                                : "bg-slate-50/70 hover:bg-emerald-50/70 border-slate-200 hover:border-emerald-300 text-slate-700"
                            }`}
                          >
                            <span
                              className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 ${
                                isChosen
                                  ? "bg-amber-400 text-emerald-950"
                                  : "bg-white text-emerald-700 border border-slate-200"
                              }`}
                            >
                              {opt.value}
                            </span>
                            <span className="text-xs font-semibold leading-tight">
                              {opt.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="bg-white rounded-3xl p-5 sm:p-6 border border-emerald-200 shadow-md flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-slate-600">
                {answeredCount === totalQuestions ? (
                  <span className="inline-flex items-center gap-2 font-bold text-emerald-700">
                    <CheckCircle2 className="w-5 h-5" />
                    Semua pertanyaan telah dijawab! Siap melihat hasil refleksi.
                  </span>
                ) : (
                  <span>
                    Masih ada{" "}
                    <strong className="text-amber-700">
                      {totalQuestions - answeredCount} pertanyaan
                    </strong>{" "}
                    yang belum dipilih.
                  </span>
                )}
              </div>
              <button
                type="button"
                disabled={answeredCount < totalQuestions}
                onClick={handleSubmitAnswers}
                className={`w-full sm:w-auto px-7 py-3.5 rounded-2xl font-bold text-sm transition-all flex items-center justify-center gap-2 ${
                  answeredCount === totalQuestions
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 cursor-pointer"
                    : "bg-slate-200 text-slate-400 cursor-not-allowed"
                }`}
              >
                Lihat Hasil Refleksi
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeQuestionnaire && isSubmitted && result && (
          <div className="max-w-3xl mx-auto">
            <div className="bg-white rounded-[2rem] p-7 sm:p-10 border border-emerald-200 shadow-xl space-y-6 text-center">
              <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" />
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Hasil Refleksi Pribadi
                </p>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-emerald-950 mt-1">
                  {result.level}
                </h2>
              </div>

              <div className="max-w-md mx-auto bg-emerald-50/80 border border-emerald-200/80 rounded-3xl p-6">
                <div className="text-4xl font-extrabold text-emerald-700">
                  {result.totalScore}{" "}
                  <span className="text-lg font-semibold text-slate-400">
                    / {result.maxScore}
                  </span>
                </div>
                <p className="text-xs font-semibold text-emerald-900 mt-1">
                  Indeks Kesejahteraan: {result.percentage}%
                </p>
                <div className="w-full h-3 bg-white rounded-full overflow-hidden mt-3 border border-emerald-100">
                  <div
                    className="h-full bg-gradient-to-r from-emerald-500 to-amber-400 rounded-full transition-all duration-500"
                    style={{ width: `${result.percentage}%` }}
                  />
                </div>
              </div>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-xl mx-auto">
                {result.message}
              </p>

              <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link
                  href="/konseling"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-md"
                >
                  <HeartHandshake className="w-4 h-4 text-amber-300" />
                  Bicara dengan Konselor
                </Link>
                <button
                  type="button"
                  onClick={handleBackToList}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 font-bold text-sm"
                >
                  <RotateCcw className="w-4 h-4" />
                  Coba Angket Lainnya
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
