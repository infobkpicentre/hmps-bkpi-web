-- ============================================================================
-- MIGRATION: Tabel FAQ Dinamis (site_faqs) untuk Kontrol Admin
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.site_faqs (
  id uuid primary key default gen_random_uuid(),
  pertanyaan text not null,
  jawaban text not null,
  urutan int not null default 10,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_site_faqs_urutan
  on public.site_faqs (urutan asc, created_at asc);

drop trigger if exists trg_site_faqs_updated_at on public.site_faqs;
create trigger trg_site_faqs_updated_at
  before update on public.site_faqs
  for each row execute function public.set_updated_at();

alter table public.site_faqs enable row level security;

drop policy if exists "FAQ aktif dapat dibaca publik" on public.site_faqs;
create policy "FAQ aktif dapat dibaca publik"
  on public.site_faqs for select
  using (is_active = true or public.is_admin());

drop policy if exists "Hanya admin yang dapat mengelola site_faqs" on public.site_faqs;
create policy "Hanya admin yang dapat mengelola site_faqs"
  on public.site_faqs for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.site_faqs to anon, authenticated;
grant all on public.site_faqs to service_role;
