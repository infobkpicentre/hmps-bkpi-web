import type { CounselorCategory } from "@/data/mockData";

export interface CounselingSettingsData {
  id: number;
  is_dosen_paid: boolean;
  tarif_dosen: number;
  is_sebaya_paid: boolean;
  tarif_sebaya: number;
  payment_info: string;
  qris_url: string | null;
}

export const DEFAULT_COUNSELING_SETTINGS: CounselingSettingsData = {
  id: 1,
  is_dosen_paid: false,
  tarif_dosen: 50000,
  is_sebaya_paid: false,
  tarif_sebaya: 15000,
  payment_info:
    "Bank BRI: 0092-01-088123-53-1 (a.n. Bendahara HMPS BKPI)\nDANA / GoPay: 0857-4200-8812",
  qris_url: null,
};

export function formatRupiah(nominal: number | null | undefined): string {
  const num = Math.max(0, Number(nominal ?? 0));
  return `Rp ${new Intl.NumberFormat("id-ID").format(num)}`;
}

export function getCounselorPricing(
  kategori: CounselorCategory,
  settings: CounselingSettingsData
): {
  isPaid: boolean;
  nominal: number;
  badgeText: string;
} {
  if (kategori === "Dosen") {
    const active = Boolean(settings.is_dosen_paid && settings.tarif_dosen > 0);
    return {
      isPaid: active,
      nominal: active ? settings.tarif_dosen : 0,
      badgeText: active ? `${formatRupiah(settings.tarif_dosen)} / sesi` : "Gratis",
    };
  }

  const active = Boolean(settings.is_sebaya_paid && settings.tarif_sebaya > 0);
  return {
    isPaid: active,
    nominal: active ? settings.tarif_sebaya : 0,
    badgeText: active ? `${formatRupiah(settings.tarif_sebaya)} / sesi` : "Gratis",
  };
}
