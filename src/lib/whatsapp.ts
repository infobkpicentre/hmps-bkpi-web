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

  const message = `Halo ${params.namaKlien}, pengajuan konseling Anda bersama ${params.namaKonselor} telah ${statusLabel} untuk jadwal ${jadwal} secara ${params.metode} di ${lokasi}. Mohon konfirmasi kehadirannya ya.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

/**
 * Membangun URL wa.me dari Klien ke Konselor (Hanya dipanggil saat status === 'Disetujui')
 */
export function buildClientToCounselorWaUrl(params: {
  noWaKonselor: string;
  namaKonselor: string;
  namaKlien: string;
  kodeTiket: string;
  tanggal: string;
  jam: string;
  metode: "Online" | "Offline";
}): string {
  const cleanPhone = normalizeWaNumber(params.noWaKonselor);
  const message = `Assalamu'alaikum / Halo ${params.namaKonselor}, saya ${params.namaKlien} (Tiket: ${params.kodeTiket}). Terima kasih telah menyetujui sesi konseling saya untuk jadwal ${params.tanggal} pukul ${params.jam} (${params.metode}). Saya mengonfirmasi siap hadir pada jadwal tersebut.`;

  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
