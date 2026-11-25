-- ============================================================================
-- MIGRASI TABEL STRUKTUR PENGURUS DINAMIS (pengurus_hmps)
-- Jalankan snippet ini di Supabase Dashboard -> SQL Editor (aman untuk data lama)
-- ============================================================================

create table if not exists public.pengurus_hmps (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  jabatan text not null,
  divisi text not null,
  motto text,
  urutan int not null default 10,
  foto_url text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_pengurus_hmps_urutan
  on public.pengurus_hmps (urutan asc, created_at asc);

drop trigger if exists trg_pengurus_hmps_updated_at on public.pengurus_hmps;
create trigger trg_pengurus_hmps_updated_at
  before update on public.pengurus_hmps
  for each row execute function public.set_updated_at();

-- Aktifkan Row Level Security (RLS)
alter table public.pengurus_hmps enable row level security;

-- Publik dapat membaca seluruh struktur pengurus di Landing Page (/)
drop policy if exists "Struktur pengurus dapat dibaca publik" on public.pengurus_hmps;
create policy "Struktur pengurus dapat dibaca publik"
  on public.pengurus_hmps for select
  using (true);

-- Hanya Admin yang dapat menambah, mengedit, dan menghapus data pengurus
drop policy if exists "Hanya admin yang dapat mengelola pengurus_hmps" on public.pengurus_hmps;
create policy "Hanya admin yang dapat mengelola pengurus_hmps"
  on public.pengurus_hmps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
