import type { JenisKelamin, KategoriKonselor } from "@/lib/supabase/types";

/**
 * Menormalkan nomor WhatsApp Indonesia menjadi format digit bersih berawalan `62`
 * Contoh: "0857-4200-8812" -> "6285742008812", "+62 812 3456" -> "628123456"
 */
export function normalizeWaNumber(raw: string | null | undefined): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("8")) {
    return `62${digits}`;
  }
  return digits;
}

/**
 * Membangun URL wa.me dari Konselor ke Klien dengan teks template otomatis:
 * "Halo [Nama Klien], pengajuan konseling Anda bersama [Nama Konselor] telah DISETUJUI
 *  untuk jadwal [Tanggal & Jam] secara [Online/Offline] di [Lokasi/Link]. Mohon konfirmasi kehadirannya ya."
 */
export function buildCounselorToClientWaUrl(params: {
  noWaKlien: string;
  namaKlien: string;
  namaKonselor: string;
  kategoriKonselor?: KategoriKonselor | string | null;
  jenisKelaminKonselor?: JenisKelamin | string | null;
  tanggal: string;
  jam: string;
  metode: "Online" | "Offline";
  lokasiAtauLink?: string | null;
  status?: string;
}): string {
  const cleanPhone = normalizeWaNumber(params.noWaKlien);
  const jadwal = `${params.tanggal} pukul ${params.jam}`;
  const lokasi =
    params.lokasiAtauLink?.trim() ||
    (params.metode === "Online"
      ? "Link Meeting (menyusul)"
      : "Ruang Konseling BKPI Kampus IBN");

  const statusLabel =
    params.status === "Dijadwalkan Ulang" ? "DIJADWALKAN ULANG" : "DISETUJUI";

  const sapaan = getCounselorSalutation({
    kategori: params.kategoriKonselor,
    jenisKelamin: params.jenisKelaminKonselor,
    nama: params.namaKonselor,
  });
  const addressedCounselor = sapaan
    ? `${sapaan} ${params.namaKonselor}`
    : params.namaKonselor;

  const message = `Halo ${params.namaKlien}, pengajuan konseling Anda bersama ${addressedCounselor} telah ${statusLabel} untuk jadwal ${jadwal} secara ${params.metode} di ${lokasi}. Mohon konfirmasi kehadirannya ya.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Menentukan sapaan konselor berdasarkan kategori (Dosen vs Konselor Sebaya/Mahasiswa)
 * dan jenis kelaminnya:
 * - Dosen: Laki-laki -> "Bapak", Perempuan -> "Ibu", belum diatur -> "Bapak/Ibu"
 * - Konselor Sebaya (Mahasiswa): Laki-laki -> "Mas", Perempuan -> "Mba", belum diatur -> "Mas/Mba"
 */
export function getCounselorSalutation(params: {
  kategori?: KategoriKonselor | string | null;
  jenisKelamin?: JenisKelamin | string | null;
  nama?: string | null;
}): string {
  const trimmedName = (params.nama ?? "").trim();
  if (/^(bapak|ibu|mas|mba|mbak)\b/i.test(trimmedName)) {
    return "";
  }

  const isDosen = params.kategori === "Dosen";
  if (params.jenisKelamin === "Laki-laki") {
    return isDosen ? "Bapak" : "Mas";
  }
  if (params.jenisKelamin === "Perempuan") {
    return isDosen ? "Ibu" : "Mba";
  }
  return isDosen ? "Bapak/Ibu" : "Mas/Mba";
}

/**
 * Membangun URL wa.me dari Klien ke Konselor (Hanya dipanggil saat status === 'Disetujui')
 */
export function buildClientToCounselorWaUrl(params: {
  noWaKonselor: string;
  namaKonselor: string;
  kategoriKonselor?: KategoriKonselor | string | null;
  jenisKelaminKonselor?: JenisKelamin | string | null;
  namaKlien: string;
  kodeTiket: string;
  tanggal: string;
  jam: string;
  metode: "Online" | "Offline";
}): string {
  const cleanPhone = normalizeWaNumber(params.noWaKonselor);
  const sapaan = getCounselorSalutation({
    kategori: params.kategoriKonselor,
    jenisKelamin: params.jenisKelaminKonselor,
    nama: params.namaKonselor,
  });
  const addressedName = sapaan
    ? `${sapaan} ${params.namaKonselor}`
    : params.namaKonselor;

  const message = `Assalamu'alaikum / Halo ${addressedName}, saya ${params.namaKlien} (Tiket: ${params.kodeTiket}). Terima kasih telah menyetujui sesi konseling saya untuk jadwal ${params.tanggal} pukul ${params.jam} (${params.metode}). Saya mengonfirmasi siap hadir pada jadwal tersebut.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
