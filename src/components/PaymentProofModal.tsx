"use client";

import {
  CheckCircle2,
  ExternalLink,
  Receipt,
  X,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/pricing";
import type { PaymentStatus } from "@/lib/supabase/types";

interface PaymentProofModalProps {
  open: boolean;
  onClose: () => void;
  kodeTiket: string;
  studentName: string;
  nominalBayar: number;
  statusPembayaran: PaymentStatus;
  buktiBayarUrl: string | null;
  onVerifyStatus?: (nextStatus: PaymentStatus) => void;
}

export default function PaymentProofModal({
  open,
  onClose,
  kodeTiket,
  studentName,
  nominalBayar,
  statusPembayaran,
  buktiBayarUrl,
  onVerifyStatus,
}: PaymentProofModalProps) {
  if (!open) return null;

  const badgeStyle =
    statusPembayaran === "Lunas"
      ? "bg-emerald-100 text-emerald-800 border-emerald-200"
      : statusPembayaran === "Ditolak"
      ? "bg-rose-100 text-rose-800 border-rose-200"
      : "bg-amber-100 text-amber-900 border-amber-200";

  return (
    <div
      className="fixed inset-0 z-50 bg-emerald-950/60 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-lg w-full border border-emerald-100 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-800 px-6 py-4 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-extrabold text-base">
                Bukti Pembayaran Konseling
              </h3>
              <p className="text-xs text-emerald-100">
                {kodeTiket} • {studentName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Summary Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-100">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Nominal Tarif Sesi
              </p>
              <p className="text-lg font-extrabold text-emerald-950">
                {formatRupiah(nominalBayar)}
              </p>
            </div>
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold border ${badgeStyle}`}
            >
              {statusPembayaran}
            </span>
          </div>

          {/* Image Preview */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 overflow-hidden flex items-center justify-center min-h-[240px] max-h-[58vh]">
            {buktiBayarUrl ? (
              <img
                src={buktiBayarUrl}
                alt={`Bukti Bayar ${kodeTiket}`}
                className="max-h-[56vh] w-auto object-contain"
              />
            ) : (
              <p className="text-sm text-slate-400 p-8 text-center">
                Gambar bukti pembayaran tidak ditemukan.
              </p>
            )}
          </div>

          {buktiBayarUrl && (
            <div className="text-right">
              <a
                href={buktiBayarUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 hover:underline"
              >
                Buka Gambar Ukuran Penuh
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {/* Verification Actions */}
          {onVerifyStatus && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onVerifyStatus("Lunas")}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-amber-300" />
                  Verifikasi Lunas
                </button>
                <button
                  type="button"
                  onClick={() => onVerifyStatus("Ditolak")}
                  className="px-4 py-2.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                  Tolak Bukti
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Tutup
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
