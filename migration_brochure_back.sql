-- ============================================================================
-- MIGRATION: Tambah kolom image_url_back (Brosur Belakang) pada campus_brochure
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ============================================================================

alter table public.campus_brochure
  add column if not exists image_url_back text;
