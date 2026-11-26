-- ============================================================================
-- MIGRASI PENGATURAN TARIF KONSELING BERBAYAR / GRATIS (counseling_settings)
-- & BUKTI PEMBAYARAN PADA counseling_sessions
-- Jalankan snippet ini di Supabase Dashboard -> SQL Editor (aman untuk data lama)
-- ============================================================================

-- 1. Tabel counseling_settings (Singleton id = 1)
create table if not exists public.counseling_settings (
  id int primary key default 1 check (id = 1),
  is_dosen_paid boolean not null default false,
  tarif_dosen int not null default 50000 check (tarif_dosen >= 0),
  is_sebaya_paid boolean not null default false,
  tarif_sebaya int not null default 15000 check (tarif_sebaya >= 0),
  payment_info text not null default 'Bank BRI 0092-01-088123-53-1 a.n. Bendahara HMPS BKPI / DANA 0857-4200-8812',
  qris_url text,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Pastikan semua kolom tersedia jika tabel counseling_settings sebelumnya sudah ada
alter table public.counseling_settings
  add column if not exists is_dosen_paid boolean not null default false,
  add column if not exists tarif_dosen int not null default 50000,
  add column if not exists is_sebaya_paid boolean not null default false,
  add column if not exists tarif_sebaya int not null default 15000,
  add column if not exists payment_info text not null default 'Bank BRI 0092-01-088123-53-1 a.n. Bendahara HMPS BKPI / DANA 0857-4200-8812',
  add column if not exists qris_url text,
  add column if not exists updated_by uuid references public.profiles(id) on delete set null,
  add column if not exists updated_at timestamptz not null default now();

drop trigger if exists trg_counseling_settings_updated_at on public.counseling_settings;
create trigger trg_counseling_settings_updated_at
  before update on public.counseling_settings
  for each row execute function public.set_updated_at();

-- Seed baris pengaturan default (id = 1)
insert into public.counseling_settings (
  id,
  is_dosen_paid,
  tarif_dosen,
  is_sebaya_paid,
  tarif_sebaya,
  payment_info
)
values (
  1,
  false,
  50000,
  false,
  15000,
  'Bank BRI 0092-01-088123-53-1 a.n. Bendahara HMPS BKPI / DANA 0857-4200-8812'
)
on conflict (id) do nothing;

alter table public.counseling_settings enable row level security;

-- Publik & Klien dapat membaca pengaturan tarif & QRIS di halaman /konseling
drop policy if exists "Pengaturan tarif konseling dapat dibaca publik" on public.counseling_settings;
create policy "Pengaturan tarif konseling dapat dibaca publik"
  on public.counseling_settings for select
  using (true);

-- Hanya Admin yang dapat mengubah pengaturan tarif & QRIS
drop policy if exists "Hanya admin yang dapat mengelola counseling_settings" on public.counseling_settings;
create policy "Hanya admin yang dapat mengelola counseling_settings"
  on public.counseling_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 2. Tambahkan kolom pembayaran pada tabel counseling_sessions
alter table public.counseling_sessions
  add column if not exists nominal_bayar int not null default 0,
  add column if not exists bukti_bayar_url text,
  add column if not exists status_pembayaran text not null default 'Gratis';

alter table public.counseling_sessions
  drop constraint if exists counseling_sessions_status_pembayaran_check;

alter table public.counseling_sessions
  add constraint counseling_sessions_status_pembayaran_check
  check (status_pembayaran in ('Gratis', 'Menunggu Verifikasi', 'Lunas', 'Ditolak'));

-- 3. Izinkan Klien Terautentikasi mengunggah Bukti Pembayaran ke bucket `avatars`
--    khusus di dalam folder pribadinya: `payment-proofs/<user_uid>/...`
drop policy if exists "Klien dapat mengunggah bukti bayar ke folder sendiri" on storage.objects;
create policy "Klien dapat mengunggah bukti bayar ke folder sendiri"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'payment-proofs'
    and (storage.foldername(name))[2] = auth.uid()::text
  );

-- 4. Perbarui fungsi RPC get_client_counseling_history agar ikut mengembalikan info pembayaran
drop function if exists public.get_client_counseling_history();

create or replace function public.get_client_counseling_history()
returns table (
  id uuid,
  kode_tiket text,
  klien_id uuid,
  konselor_id uuid,
  no_wa_klien text,
  tanggal date,
  jam text,
  metode text,
  topik text,
  keluhan text,
  lokasi_atau_link text,
  catatan_konselor text,
  status text,
  nominal_bayar int,
  bukti_bayar_url text,
  status_pembayaran text,
  created_at timestamptz,
  konselor_nama text,
  konselor_kategori text,
  konselor_gelar text,
  konselor_foto_url text,
  konselor_no_wa text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cs.id,
    cs.kode_tiket,
    cs.klien_id,
    cs.konselor_id,
    cs.no_wa_klien,
    cs.tanggal,
    cs.jam,
    cs.metode,
    cs.topik,
    cs.keluhan,
    cs.lokasi_atau_link,
    cs.catatan_konselor,
    cs.status,
    cs.nominal_bayar,
    cs.bukti_bayar_url,
    cs.status_pembayaran,
    cs.created_at,
    p.nama as konselor_nama,
    p.kategori_konselor as konselor_kategori,
    p.gelar_atau_semester as konselor_gelar,
    p.foto_url as konselor_foto_url,
    case
      when cs.status = 'Disetujui' then p.no_wa
      else null
    end as konselor_no_wa
  from public.counseling_sessions cs
  join public.profiles p on p.id = cs.konselor_id
  where cs.klien_id = auth.uid()
  order by cs.created_at desc;
$$;

grant execute on function public.get_client_counseling_history() to authenticated;
