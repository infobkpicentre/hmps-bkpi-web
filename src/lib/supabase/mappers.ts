import {
  createAvatarDataUrl,
  type PeerCounselor,
} from "@/data/mockData";
import type { ProfileRow } from "./types";

export function getInitialsFromName(fullName: string): string {
  const cleaned = fullName
    .replace(/^(Dr\.|H\.|Hj\.|M\.|Ir\.|Prof\.)\s*/gi, "")
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BK";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Mengubah baris `profiles` menjadi objek konselor.
 * Parameter `includePrivateContact` (default false) menjaga agar `no_wa` dan `email`
 * TIDAK terekspos pada state kartu konselor di halaman publik `/konseling`.
 */
export function mapProfileToCounselor(
  row: ProfileRow,
  includePrivateContact: boolean = false
): PeerCounselor {
  const kategori =
    row.kategori_konselor === "Dosen" ? "Dosen" : "Konselor Sebaya";
  const initials = getInitialsFromName(row.nama);
  const spesialisasi = row.spesialisasi || "Bimbingan & Konseling Umum";
  const focusAreas = spesialisasi
    .split(/[,&/]/)
    .map((s) => s.trim())
    .filter(Boolean);

  const gender: "male" | "female" =
    row.jenis_kelamin === "Laki-laki" ? "male" : "female";

  const fallbackAvatar = createAvatarDataUrl(
    initials,
    kategori === "Dosen" ? "#064e3b" : "#10b981",
    kategori === "Dosen" ? "#047857" : "#0d9488",
    "#fbbf24",
    gender,
    kategori === "Dosen"
  );

  return {
    id: row.id,
    name: row.nama,
    email: includePrivateContact ? row.email ?? "-" : "",
    no_wa: includePrivateContact ? row.no_wa ?? "" : undefined,
    kategori,
    foto_url: row.foto_url || fallbackAvatar,
    gelar_atau_semester:
      row.gelar_atau_semester ||
      (kategori === "Dosen" ? "Dosen BKPI" : "Mahasiswa BKPI"),
    semester:
      row.gelar_atau_semester ||
      (kategori === "Dosen" ? "Dosen BKPI" : "Mahasiswa BKPI"),
    spesialisasi,
    focusAreas: focusAreas.length > 0 ? focusAreas : [spesialisasi],
    bio:
      row.bio ||
      `Siap mendampingi mahasiswa Universitas IBN Tegal dalam fokus ${spesialisasi}.`,
    schedule: row.jadwal_ketersediaan || "Senin & Rabu • 13.00 – 16.00 WIB",
    methods: ["Online", "Offline"],
    is_active: row.is_active,
    available: row.is_active,
    sessionsCompleted: 0,
    avatarBg:
      kategori === "Dosen"
        ? "from-emerald-800 to-emerald-950"
        : "from-emerald-500 to-teal-600",
    initials,
    gender,
  };
}
