-- ============================================================================
-- MIGRATION: Tambah kolom jenis_kelamin pada profiles & perbarui RPC riwayat klien
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ============================================================================

alter table public.profiles
  add column if not exists jenis_kelamin text
  check (jenis_kelamin in ('Laki-laki', 'Perempuan') or jenis_kelamin is null);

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
  konselor_jenis_kelamin text,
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
    p.jenis_kelamin as konselor_jenis_kelamin,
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
