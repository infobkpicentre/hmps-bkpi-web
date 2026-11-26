/**
 * Menghasilkan daftar pilihan jam konseling (interval 30 menit) berdasarkan
 * teks `jadwal_ketersediaan` konselor, misalnya:
 * - "Senin & Rabu • 13.00 – 16.00 WIB" -> ["13.00 WIB", "13.30 WIB", ..., "15.30 WIB"]
 * - "Senin & Kamis • 10.00 – 14.00 WIB" -> ["10.00 WIB", "10.30 WIB", ..., "13.30 WIB"]
 * Jika jadwal tidak mencantumkan rentang jam eksplisit, fallback ke jam layanan 08.00 – 20.00 WIB.
 */
export function generateTimeSlotsFromSchedule(
  schedule?: string | null
): string[] {
  const slots = new Set<string>();

  if (schedule) {
    const rangeRegex =
      /(\d{1,2})[.:](\d{2})\s*(?:–|—|-|s\.?d\.?|sampai)\s*(\d{1,2})[.:](\d{2})/gi;

    let match: RegExpExecArray | null;
    while ((match = rangeRegex.exec(schedule)) !== null) {
      const startHour = Number(match[1]);
      const startMin = Number(match[2]);
      const endHour = Number(match[3]);
      const endMin = Number(match[4]);

      if (
        startHour > 23 ||
        endHour > 23 ||
        startMin > 59 ||
        endMin > 59
      ) {
        continue;
      }

      const startTotal = startHour * 60 + startMin;
      const endTotal = endHour * 60 + endMin;

      if (endTotal < startTotal) continue;

      if (endTotal - startTotal < 30) {
        slots.add(formatMinutesToWib(startTotal));
      } else {
        for (let m = startTotal; m <= endTotal - 30; m += 30) {
          slots.add(formatMinutesToWib(m));
        }
      }
    }
  }

  if (slots.size === 0) {
    // Fallback jam layanan lengkap 08.00 - 20.00 WIB
    for (let m = 8 * 60; m <= 20 * 60; m += 30) {
      slots.add(formatMinutesToWib(m));
    }
  }

  return Array.from(slots).sort();
}

function formatMinutesToWib(totalMinutes: number): string {
  const hh = String(Math.floor(totalMinutes / 60)).padStart(2, "0");
  const mm = String(totalMinutes % 60).padStart(2, "0");
  return `${hh}.${mm} WIB`;
}

/**
 * Mengubah nilai input HTML `<input type="time">` (mis. "14:30") menjadi "14.30 WIB".
 */
export function formatTimeInputToWib(timeValue: string): string {
  const cleaned = timeValue.trim();
  if (!cleaned) return "";
  const match = cleaned.match(/^(\d{1,2})[:.](\d{2})$/);
  if (!match) {
    return cleaned.toUpperCase().includes("WIB") ? cleaned : `${cleaned} WIB`;
  }
  const hh = match[1].padStart(2, "0");
  const mm = match[2].padStart(2, "0");
  return `${hh}.${mm} WIB`;
}
