-- ============================================================================
-- MIGRASI FITUR KONFIRMASI JANJI TEMU & INTEGRASI WHATSAPP DUA ARAH
-- Jalankan snippet ini di Supabase Dashboard -> SQL Editor (aman untuk data yang sudah ada)
-- ============================================================================

-- 1. Tambahkan kolom no_wa pada tabel profiles (untuk nomor WA konselor/klien)
alter table public.profiles
  add column if not exists no_wa text;

-- 2. Tambahkan kolom no_wa_klien dan lokasi_atau_link pada tabel counseling_sessions
alter table public.counseling_sessions
  add column if not exists no_wa_klien text not null default '',
  add column if not exists lokasi_atau_link text;

-- 3. Konversi status lama 'Terjadwal' (jika ada) menjadi 'Disetujui',
--    lalu perbarui constraint status menjadi:
--    ('Menunggu', 'Disetujui', 'Dijadwalkan Ulang', 'Selesai')
update public.counseling_sessions
set status = 'Disetujui'
where status = 'Terjadwal';

update public.counseling_sessions
set status = 'Dijadwalkan Ulang'
where status not in ('Menunggu', 'Disetujui', 'Dijadwalkan Ulang', 'Selesai');

alter table public.counseling_sessions
  drop constraint if exists counseling_sessions_status_check;

alter table public.counseling_sessions
  add constraint counseling_sessions_status_check
  check (status in ('Menunggu', 'Disetujui', 'Dijadwalkan Ulang', 'Selesai'));

-- 4. Perbarui trigger handle_new_user agar mendukung penyimpanan no_wa saat pembuatan akun
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_app_role text;
  v_final_role text;
  v_kategori text;
begin
  v_app_role := new.raw_app_meta_data ->> 'role';
  if v_app_role in ('admin', 'konselor', 'klien') then
    v_final_role := v_app_role;
  else
    v_final_role := 'klien';
  end if;

  v_kategori := new.raw_user_meta_data ->> 'kategori_konselor';
  if v_kategori not in ('Dosen', 'Konselor Sebaya') then
    v_kategori := null;
  end if;

  insert into public.profiles (
    id,
    email,
    nama,
    nim_atau_nidn,
    no_wa,
    role,
    kategori_konselor,
    gelar_atau_semester,
    spesialisasi,
    jadwal_ketersediaan,
    bio,
    foto_url,
    is_active
  )
  values (
    new.id,
    new.email,
    coalesce(nullif(new.raw_user_meta_data ->> 'nama', ''), split_part(new.email, '@', 1)),
    new.raw_user_meta_data ->> 'nim_atau_nidn',
    new.raw_user_meta_data ->> 'no_wa',
    v_final_role,
    v_kategori,
    new.raw_user_meta_data ->> 'gelar_atau_semester',
    new.raw_user_meta_data ->> 'spesialisasi',
    coalesce(new.raw_user_meta_data ->> 'jadwal_ketersediaan', 'Senin & Rabu • 13.00 – 16.00 WIB'),
    new.raw_user_meta_data ->> 'bio',
    new.raw_user_meta_data ->> 'foto_url',
    coalesce((new.raw_user_meta_data ->> 'is_active')::boolean, true)
  )
  on conflict (id) do update set
    email = excluded.email,
    nama = coalesce(excluded.nama, public.profiles.nama),
    no_wa = coalesce(excluded.no_wa, public.profiles.no_wa);

  return new;
end;
$$;

-- 5. Fungsi RPC Aman (Privacy-Preserving) untuk Riwayat Konseling Klien:
--    Nomor WA Konselor HANYA dikembalikan dari database jika status sesi = 'Disetujui'!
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
