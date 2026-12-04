-- ============================================================================
-- SCHEMA SQL: WEBSITE ORGANISASI MAHASISWA HMPS BKPI (UNIVERSITAS IBN TEGAL)
-- Jalankan seluruh script ini di Supabase Dashboard -> SQL Editor
-- ============================================================================

-- Aktifkan ekstensi UUID / kriptografi jika belum tersedia
create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TABEL PROFILES (Terhubung ke auth.users)
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  nama text not null,
  nim_atau_nidn text,
  no_wa text,
  role text not null default 'klien'
    check (role in ('admin', 'konselor', 'klien')),
  kategori_konselor text
    check (kategori_konselor in ('Dosen', 'Konselor Sebaya') or kategori_konselor is null),
  gelar_atau_semester text,
  spesialisasi text,
  jadwal_ketersediaan text default 'Senin & Rabu • 13.00 – 16.00 WIB',
  bio text,
  foto_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role_active
  on public.profiles (role, is_active);

-- ============================================================================
-- 2. TABEL ORGANIZATION_CONTENT (Konten Profil & Pengurus HMPS)
-- ============================================================================
create table if not exists public.organization_content (
  id text primary key default 'main',
  nama_organisasi text not null default 'HMPS BKPI',
  nama_lengkap text not null default 'Himpunan Mahasiswa Program Studi Bimbingan dan Konseling Pendidikan Islam',
  universitas text not null default 'Universitas Islam Bakti Negara (IBN) Tegal',
  periode_kabinet text not null default 'Kabinet Sinergi Harmoni • 2026/2027',
  tagline text not null default 'Ruang Aman, Tumbuh Bersama, Berdaya dengan Nilai Islami',
  deskripsi text not null,
  visi text not null,
  misi jsonb not null default '[]'::jsonb,
  pengurus_inti jsonb not null default '[]'::jsonb,
  kontak jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

-- Seed baris awal konten organisasi jika belum ada
insert into public.organization_content (
  id,
  deskripsi,
  visi,
  misi
)
values (
  'main',
  'HMPS BKPI Universitas IBN Tegal hadir sebagai wadah pengembangan intelektual, kepemimpinan, dan kepedulian psikologis mahasiswa berbasis nilai-nilai konseling Islami.',
  'Menjadikan HMPS BKPI Universitas IBN Tegal sebagai organisasi mahasiswa yang progresif, empatik, dan profesional dalam membangun ekosistem kampus yang sehat mental serta berkarakter Islami.',
  '["Menghadirkan layanan Konseling Dosen & Konseling Sebaya yang ramah, rahasia, dan mudah diakses.", "Mengembangkan kapasitas akademik dan praktik konseling mahasiswa BKPI.", "Menyelenggarakan pemetaan kesejahteraan psikologis mahasiswa melalui angket refleksi diri."]'::jsonb
)
on conflict (id) do nothing;

-- ============================================================================
-- 3. TABEL COUNSELING_SESSIONS (Jadwal & Sesi Konseling)
-- ============================================================================
create table if not exists public.counseling_sessions (
  id uuid primary key default gen_random_uuid(),
  kode_tiket text unique not null default ('BKPI-' || upper(substr(md5(random()::text), 1, 6))),
  klien_id uuid not null references public.profiles(id) on delete cascade,
  konselor_id uuid not null references public.profiles(id) on delete restrict,
  no_wa_klien text not null default '',
  tanggal date not null,
  jam text not null,
  metode text not null check (metode in ('Online', 'Offline')),
  topik text,
  keluhan text not null,
  lokasi_atau_link text,
  catatan_konselor text,
  status text not null default 'Menunggu'
    check (status in ('Menunggu', 'Disetujui', 'Dijadwalkan Ulang', 'Selesai')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_counseling_klien on public.counseling_sessions (klien_id);
create index if not exists idx_counseling_konselor on public.counseling_sessions (konselor_id);
create index if not exists idx_counseling_status on public.counseling_sessions (status);

-- ============================================================================
-- 4. TABEL QUESTIONNAIRES, QUESTIONS, DAN RESPONSES (Angket Skala Likert)
-- ============================================================================
create table if not exists public.questionnaires (
  id uuid primary key default gen_random_uuid(),
  judul text not null,
  kategori text not null default 'Kesehatan Mental',
  deskripsi text,
  estimasi_menit int not null default 4,
  is_active boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  questionnaire_id uuid not null references public.questionnaires(id) on delete cascade,
  urutan int not null default 1,
  aspek text not null default 'Refleksi Umum',
  pertanyaan text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_questions_questionnaire
  on public.questions (questionnaire_id, urutan);

create table if not exists public.responses (
  id uuid primary key default gen_random_uuid(),
  questionnaire_id uuid not null references public.questionnaires(id) on delete cascade,
  klien_id uuid not null references public.profiles(id) on delete cascade,
  jawaban jsonb not null default '{}'::jsonb, -- Format: {"question_uuid": 1..4}
  skor_total int not null,
  skor_maksimal int not null,
  kategori_hasil text,
  created_at timestamptz not null default now()
);

create index if not exists idx_responses_klien on public.responses (klien_id);
create index if not exists idx_responses_questionnaire on public.responses (questionnaire_id);

-- ============================================================================
-- 5. TRIGGER UPDATED_AT & TRIGGER OTOMATIS PENDAFTARAN USER BARU
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_org_content_updated_at on public.organization_content;
create trigger trg_org_content_updated_at
  before update on public.organization_content
  for each row execute function public.set_updated_at();

drop trigger if exists trg_counseling_updated_at on public.counseling_sessions;
create trigger trg_counseling_updated_at
  before update on public.counseling_sessions
  for each row execute function public.set_updated_at();

drop trigger if exists trg_questionnaires_updated_at on public.questionnaires;
create trigger trg_questionnaires_updated_at
  before update on public.questionnaires
  for each row execute function public.set_updated_at();

-- Trigger otomatis saat user mendaftar di auth.users -> masuk ke public.profiles
-- Keamanan: role hanya bisa diset ke selain 'klien' melalui raw_app_meta_data (Service Role / Admin API),
-- sehingga registrasi mandiri dari sisi klien selalu otomatis ber-role 'klien'.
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

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- 6. HELPER FUNCTIONS UNTUK ROW LEVEL SECURITY (Mencegah Infinite Recursion)
-- ============================================================================
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_active = true
  );
$$;

-- ============================================================================
-- 7. KEBIJAKAN ROW LEVEL SECURITY (RLS) KETAT UNTUK SETIAP TABEL
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.organization_content enable row level security;
alter table public.counseling_sessions enable row level security;
alter table public.questionnaires enable row level security;
alter table public.questions enable row level security;
alter table public.responses enable row level security;

-- ----------------------------------------------------------------------------
-- RLS: profiles
-- ----------------------------------------------------------------------------
-- 1. Publik & klien bisa membaca profil konselor yang aktif
drop policy if exists "Profil konselor aktif dapat dibaca publik" on public.profiles;
create policy "Profil konselor aktif dapat dibaca publik"
  on public.profiles for select
  using (role = 'konselor' and is_active = true);

-- 2. User dapat membaca profil dirinya sendiri
drop policy if exists "User dapat membaca profil sendiri" on public.profiles;
create policy "User dapat membaca profil sendiri"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- 3. Konselor dapat membaca profil klien yang ditugaskan kepadanya
drop policy if exists "Konselor dapat membaca profil kliennya" on public.profiles;
create policy "Konselor dapat membaca profil kliennya"
  on public.profiles for select
  to authenticated
  using (
    exists (
      select 1 from public.counseling_sessions cs
      where cs.klien_id = profiles.id
        and cs.konselor_id = auth.uid()
    )
  );

-- 4. Admin memiliki akses penuh ke semua profil
drop policy if exists "Admin kelola penuh semua profil" on public.profiles;
create policy "Admin kelola penuh semua profil"
  on public.profiles for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- 5. User dapat memperbarui profil sendiri tanpa mengubah role
drop policy if exists "User dapat update profil sendiri tanpa ubah role" on public.profiles;
create policy "User dapat update profil sendiri tanpa ubah role"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_role());

-- ----------------------------------------------------------------------------
-- RLS: organization_content
-- ----------------------------------------------------------------------------
drop policy if exists "Konten organisasi dapat dibaca publik" on public.organization_content;
create policy "Konten organisasi dapat dibaca publik"
  on public.organization_content for select
  using (true);

drop policy if exists "Hanya admin yang dapat mengelola konten organisasi" on public.organization_content;
create policy "Hanya admin yang dapat mengelola konten organisasi"
  on public.organization_content for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS: counseling_sessions
-- ----------------------------------------------------------------------------
-- Hanya klien ybs, konselor yang ditugaskan, dan admin yang bisa melihat sesi
drop policy if exists "Akses baca sesi konseling terbatas" on public.counseling_sessions;
create policy "Akses baca sesi konseling terbatas"
  on public.counseling_sessions for select
  to authenticated
  using (
    klien_id = auth.uid()
    or konselor_id = auth.uid()
    or public.is_admin()
  );

-- Klien yang login dapat mengajukan sesi konseling untuk dirinya sendiri (konselor harus aktif)
drop policy if exists "Klien dapat membuat pengajuan konseling" on public.counseling_sessions;
create policy "Klien dapat membuat pengajuan konseling"
  on public.counseling_sessions for insert
  to authenticated
  with check (
    (klien_id = auth.uid() and exists (
      select 1 from public.profiles p
      where p.id = konselor_id and p.role = 'konselor' and p.is_active = true
    ))
    or public.is_admin()
  );

-- Konselor yang ditugaskan & Admin dapat memperbarui status/catatan sesi
drop policy if exists "Konselor ditugaskan atau admin dapat update sesi" on public.counseling_sessions;
create policy "Konselor ditugaskan atau admin dapat update sesi"
  on public.counseling_sessions for update
  to authenticated
  using (konselor_id = auth.uid() or public.is_admin())
  with check (konselor_id = auth.uid() or public.is_admin());

-- Klien dapat meminta penjadwalan ulang / pembatalan selama masih Menunggu
drop policy if exists "Klien dapat membatalkan sesi menunggu" on public.counseling_sessions;
create policy "Klien dapat membatalkan sesi menunggu"
  on public.counseling_sessions for update
  to authenticated
  using (klien_id = auth.uid() and status = 'Menunggu')
  with check (klien_id = auth.uid() and status = 'Dijadwalkan Ulang');

drop policy if exists "Hanya admin dapat menghapus sesi konseling" on public.counseling_sessions;
create policy "Hanya admin dapat menghapus sesi konseling"
  on public.counseling_sessions for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS: questionnaires & questions
-- ----------------------------------------------------------------------------
drop policy if exists "Angket aktif dapat dibaca publik" on public.questionnaires;
create policy "Angket aktif dapat dibaca publik"
  on public.questionnaires for select
  using (is_active = true or public.is_admin());

drop policy if exists "Admin kelola penuh angket" on public.questionnaires;
create policy "Admin kelola penuh angket"
  on public.questionnaires for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Pertanyaan dari angket aktif dapat dibaca publik" on public.questions;
create policy "Pertanyaan dari angket aktif dapat dibaca publik"
  on public.questions for select
  using (
    exists (
      select 1 from public.questionnaires q
      where q.id = questions.questionnaire_id
        and (q.is_active = true or public.is_admin())
    )
  );

drop policy if exists "Admin kelola penuh pertanyaan angket" on public.questions;
create policy "Admin kelola penuh pertanyaan angket"
  on public.questions for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ----------------------------------------------------------------------------
-- RLS: responses
-- ----------------------------------------------------------------------------
drop policy if exists "Klien melihat respon sendiri dan admin melihat semua" on public.responses;
create policy "Klien melihat respon sendiri dan admin melihat semua"
  on public.responses for select
  to authenticated
  using (klien_id = auth.uid() or public.is_admin());

drop policy if exists "Klien terautentikasi dapat mengirim jawaban angket" on public.responses;
create policy "Klien terautentikasi dapat mengirim jawaban angket"
  on public.responses for insert
  to authenticated
  with check (klien_id = auth.uid());

drop policy if exists "Hanya admin dapat menghapus respon angket" on public.responses;
create policy "Hanya admin dapat menghapus respon angket"
  on public.responses for delete
  to authenticated
  using (public.is_admin());

-- ============================================================================
-- 8. KONFIGURASI SUPABASE STORAGE: BUCKET PUBLIK "avatars" & RLS POLICIES
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880, -- Maksimal 5 MB per file
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/svg+xml'];

-- Publik dapat melihat / mengunduh foto di bucket avatars
drop policy if exists "Foto avatars dapat dilihat publik" on storage.objects;
create policy "Foto avatars dapat dilihat publik"
  on storage.objects for select
  using (bucket_id = 'avatars');

-- Admin dapat mengunggah foto baru ke bucket avatars
drop policy if exists "Admin dapat mengunggah foto ke avatars" on storage.objects;
create policy "Admin dapat mengunggah foto ke avatars"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and public.is_admin()
  );

-- Admin dapat memperbarui foto di bucket avatars
drop policy if exists "Admin dapat memperbarui foto di avatars" on storage.objects;
create policy "Admin dapat memperbarui foto di avatars"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and public.is_admin()
  )
  with check (
    bucket_id = 'avatars'
    and public.is_admin()
  );

-- Admin dapat menghapus foto dari bucket avatars
drop policy if exists "Admin dapat menghapus foto dari avatars" on storage.objects;
create policy "Admin dapat menghapus foto dari avatars"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and public.is_admin()
  );


-- ============================================================================
-- 9. RPC PRIVASI RIWAYAT KONSELING KLIEN (no_wa konselor hanya saat Disetujui)
-- ============================================================================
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


-- ============================================================================
-- 10. TABEL ORGANIZATION_GALLERIES (Galeri Dokumentasi Auto-Slider)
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

alter table public.organization_galleries enable row level security;

drop policy if exists "Galeri dokumentasi dapat dibaca publik" on public.organization_galleries;
create policy "Galeri dokumentasi dapat dibaca publik"
  on public.organization_galleries for select
  using (true);

drop policy if exists "Hanya admin yang dapat mengelola galeri dokumentasi" on public.organization_galleries;
create policy "Hanya admin yang dapat mengelola galeri dokumentasi"
  on public.organization_galleries for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================================
-- 11. TABEL PENGURUS_HMPS (Struktur Pengurus Dinamis Tanpa Batas Jumlah)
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

alter table public.pengurus_hmps enable row level security;

drop policy if exists "Struktur pengurus dapat dibaca publik" on public.pengurus_hmps;
create policy "Struktur pengurus dapat dibaca publik"
  on public.pengurus_hmps for select
  using (true);

drop policy if exists "Hanya admin yang dapat mengelola pengurus_hmps" on public.pengurus_hmps;
create policy "Hanya admin yang dapat mengelola pengurus_hmps"
  on public.pengurus_hmps for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());


-- ============================================================================
-- 12. TABEL COUNSELING_SETTINGS & PEMBAYARAN KONSELING
-- ============================================================================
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

drop trigger if exists trg_counseling_settings_updated_at on public.counseling_settings;
create trigger trg_counseling_settings_updated_at
  before update on public.counseling_settings
  for each row execute function public.set_updated_at();

insert into public.counseling_settings (
  id, is_dosen_paid, tarif_dosen, is_sebaya_paid, tarif_sebaya, payment_info
)
values (
  1, false, 50000, false, 15000,
  'Bank BRI 0092-01-088123-53-1 a.n. Bendahara HMPS BKPI / DANA 0857-4200-8812'
)
on conflict (id) do nothing;

alter table public.counseling_settings enable row level security;

drop policy if exists "Pengaturan tarif konseling dapat dibaca publik" on public.counseling_settings;
create policy "Pengaturan tarif konseling dapat dibaca publik"
  on public.counseling_settings for select
  using (true);

drop policy if exists "Hanya admin yang dapat mengelola counseling_settings" on public.counseling_settings;
create policy "Hanya admin yang dapat mengelola counseling_settings"
  on public.counseling_settings for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

alter table public.counseling_sessions
  add column if not exists nominal_bayar int not null default 0,
  add column if not exists bukti_bayar_url text,
  add column if not exists status_pembayaran text not null default 'Gratis'
    check (status_pembayaran in ('Gratis', 'Menunggu Verifikasi', 'Lunas', 'Ditolak'));

drop policy if exists "Klien dapat mengunggah bukti bayar ke folder sendiri" on storage.objects;
create policy "Klien dapat mengunggah bukti bayar ke folder sendiri"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = 'payment-proofs'
    and (storage.foldername(name))[2] = auth.uid()::text
  );


-- ============================================================================
-- 13. TABEL CAMPUS_BROCHURE (Brosur Pendaftaran Kampus / PMB)
-- ============================================================================
create table if not exists public.campus_brochure (
  id int primary key default 1 check (id = 1),
  is_active boolean not null default false,
  judul text not null default 'Penerimaan Mahasiswa Baru Universitas IBN Tegal',
  deskripsi text not null default 'Bergabunglah bersama Program Studi Bimbingan dan Konseling Pendidikan Islam (BKPI) Universitas Islam Bakti Negara (IBN) Tegal.',
  image_url text,
  image_url_back text,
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


-- ============================================================================
-- 14. TABEL SITE_FAQS (FAQ Dinamis Kontrol Admin)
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
