-- ============================================================================
-- MIGRASI TABEL GALERI DOKUMENTASI (organization_galleries)
-- Jalankan snippet ini di Supabase Dashboard -> SQL Editor (aman untuk data lama)
-- ============================================================================

create table if not exists public.organization_galleries (
  id uuid primary key default gen_random_uuid(),
  image_urls text[] not null default '{}'::text[],
  judul text,
  deskripsi text,
  tanggal_kegiatan date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_org_galleries_created_at
  on public.organization_galleries (created_at desc);

-- Aktifkan Row Level Security (RLS)
alter table public.organization_galleries enable row level security;

-- Publik / Klien dapat membaca seluruh dokumentasi galeri untuk Auto-Slider di Landing Page (/)
drop policy if exists "Galeri dokumentasi dapat dibaca publik" on public.organization_galleries;
create policy "Galeri dokumentasi dapat dibaca publik"
  on public.organization_galleries for select
  using (true);

-- Hanya Admin yang dapat menambah, mengubah, dan menghapus galeri dokumentasi
drop policy if exists "Hanya admin yang dapat mengelola galeri dokumentasi" on public.organization_galleries;
create policy "Hanya admin yang dapat mengelola galeri dokumentasi"
  on public.organization_galleries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
