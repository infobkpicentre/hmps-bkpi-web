import type { UserRole } from "./types";

/**
 * Menormalkan string role menjadi huruf kecil konsisten ('admin' | 'konselor' | 'klien').
 * Mengembalikan null jika nilai kosong atau tidak valid (tidak diam-diam memaksa 'klien').
 */
export function normalizeRole(raw: unknown): UserRole | null {
  if (typeof raw !== "string") return null;
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === "admin" || cleaned === "konselor" || cleaned === "klien") {
    return cleaned;
  }
  return null;
}

/**
 * Menentukan halaman tujuan otomatis berdasarkan role pengguna.
 */
export function getDashboardPathByRole(role: UserRole): string {
  if (role === "admin") return "/admin";
  if (role === "konselor") return "/konselor";
  return "/konseling";
}
