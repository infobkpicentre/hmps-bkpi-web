-- ============================================================================
-- PERBAIKAN RLS TABEL PROFILES (Mencegah Infinite Recursion / Query Error)
-- Jalankan snippet ini di Supabase Dashboard -> SQL Editor jika Console menampilkan
-- error RLS saat membaca tabel profiles.
-- ============================================================================

-- 1. Pastikan format role di tabel profiles konsisten huruf kecil tanpa spasi
update public.profiles
set role = lower(trim(role)),
    is_active = coalesce(is_active, true)
where role is not null;

-- 2. Helper SECURITY DEFINER untuk mengecek relasi konselor-klien tanpa memicu RLS berantai
create or replace function public.is_counselor_of_client(target_klien_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.counseling_sessions cs
    where cs.klien_id = target_klien_id
      and cs.konselor_id = auth.uid()
  );
$$;

-- 3. Perbarui is_admin() agar case-insensitive (lower(trim(role)) = 'admin')
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and lower(trim(role)) = 'admin'
      and coalesce(is_active, true) = true
  );
$$;

-- 4. Ganti policy lintas tabel di profiles dengan fungsi SECURITY DEFINER agar bebas rekursi
drop policy if exists "Konselor dapat membaca profil kliennya" on public.profiles;
create policy "Konselor dapat membaca profil kliennya"
  on public.profiles for select
  to authenticated
  using (public.is_counselor_of_client(profiles.id));

-- 5. Pastikan user terautentikasi SELALU bisa membaca profilnya sendiri secara langsung
drop policy if exists "User dapat membaca profil sendiri" on public.profiles;
create policy "User dapat membaca profil sendiri"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);
