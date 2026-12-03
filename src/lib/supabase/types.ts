export type UserRole = "admin" | "konselor" | "klien";
export type KategoriKonselor = "Dosen" | "Konselor Sebaya";
export type JenisKelamin = "Laki-laki" | "Perempuan";
export type SessionStatus =
  | "Menunggu"
  | "Disetujui"
  | "Dijadwalkan Ulang"
  | "Selesai";

export type PaymentStatus =
  | "Gratis"
  | "Menunggu Verifikasi"
  | "Lunas"
  | "Ditolak";

export interface CounselingSettingsRow {
  id: number;
  is_dosen_paid: boolean;
  tarif_dosen: number;
  is_sebaya_paid: boolean;
  tarif_sebaya: number;
  payment_info: string;
  qris_url: string | null;
  updated_by?: string | null;
  updated_at?: string;
}

export interface ProfileRow {
  id: string;
  email: string | null;
  nama: string;
  nim_atau_nidn: string | null;
  no_wa?: string | null;
  role: UserRole;
  kategori_konselor: KategoriKonselor | null;
  jenis_kelamin?: JenisKelamin | null;
  gelar_atau_semester: string | null;
  spesialisasi: string | null;
  jadwal_ketersediaan: string | null;
  bio: string | null;
  foto_url: string | null;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CounselingSessionRow {
  id: string;
  kode_tiket: string;
  klien_id: string;
  konselor_id: string;
  no_wa_klien: string;
  tanggal: string;
  jam: string;
  metode: "Online" | "Offline";
  topik: string | null;
  keluhan: string;
  lokasi_atau_link: string | null;
  catatan_konselor: string | null;
  status: SessionStatus;
  nominal_bayar?: number;
  bukti_bayar_url?: string | null;
  status_pembayaran?: PaymentStatus;
  created_at: string;
  updated_at?: string;
  klien?: Pick<
    ProfileRow,
    "id" | "nama" | "nim_atau_nidn" | "gelar_atau_semester" | "email" | "no_wa"
  > | null;
  konselor?: Pick<
    ProfileRow,
    | "id"
    | "nama"
    | "kategori_konselor"
    | "jenis_kelamin"
    | "gelar_atau_semester"
    | "foto_url"
    | "no_wa"
  > | null;
}

export interface ClientSessionHistoryItem {
  id: string;
  kode_tiket: string;
  klien_id: string;
  konselor_id: string;
  no_wa_klien: string;
  tanggal: string;
  jam: string;
  metode: "Online" | "Offline";
  topik: string | null;
  keluhan: string;
  lokasi_atau_link: string | null;
  catatan_konselor: string | null;
  status: SessionStatus;
  nominal_bayar?: number;
  bukti_bayar_url?: string | null;
  status_pembayaran?: PaymentStatus;
  created_at: string;
  konselor_nama: string;
  konselor_kategori: KategoriKonselor | null;
  konselor_jenis_kelamin?: JenisKelamin | null;
  konselor_gelar: string | null;
  konselor_foto_url: string | null;
  /** Hanya terisi dari RPC database jika status === 'Disetujui' */
  konselor_no_wa: string | null;
}

export interface OrganizationGalleryRow {
  id: string;
  image_urls: string[];
  judul: string | null;
  deskripsi: string | null;
  tanggal_kegiatan: string | null;
  created_by?: string | null;
  created_at: string;
}

export interface PengurusHmpsRow {
  id: string;
  nama: string;
  jabatan: string;
  divisi: string;
  motto: string | null;
  urutan: number;
  foto_url: string | null;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface CampusBrochureRow {
  id: number;
  is_active: boolean;
  judul: string;
  deskripsi: string;
  image_url: string | null;
  image_url_back?: string | null;
  button_text: string;
  registration_url: string;
  updated_by?: string | null;
  updated_at?: string;
}
