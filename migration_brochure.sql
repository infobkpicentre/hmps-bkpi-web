-- ============================================================================
-- MIGRATION: Tabel Brosur Pendaftaran Kampus (campus_brochure)
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ============================================================================

create table if not exists public.campus_brochure (
  id int primary key default 1 check (id = 1),
  is_active boolean not null default false,
  judul text not null default 'Penerimaan Mahasiswa Baru Universitas IBN Tegal',
  deskripsi text not null default 'Bergabunglah bersama Program Studi Bimbingan dan Konseling Pendidikan Islam (BKPI) Universitas Islam Bakti Negara (IBN) Tegal.',
  image_url text,
  button_text text not null default 'Daftar Sekarang',
  registration_url text not null default '',
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_campus_brochure_updated_at on public.campus_brochure;
create trigger trg_campus_brochure_updated_at
  before update on public.campus_brochure
  for each row execute function public.set_updated_at();

insert into public.campus_brochure (id, is_active)
values (1, false)
on conflict (id) do nothing;

alter table public.campus_brochure enable row level security;

drop policy if exists "Brosur kampus dapat dibaca publik" on public.campus_brochure;
create policy "Brosur kampus dapat dibaca publik"
  on public.campus_brochure for select
  using (true);

drop policy if exists "Hanya admin yang dapat mengelola campus_brochure" on public.campus_brochure;
create policy "Hanya admin yang dapat mengelola campus_brochure"
  on public.campus_brochure for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select on public.campus_brochure to anon, authenticated;
grant all on public.campus_brochure to service_role;
