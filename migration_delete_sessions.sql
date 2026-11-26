-- ============================================================================
-- MIGRATION: Izinkan Klien & Konselor menghapus sesi Selesai / Menunggu di RLS
-- Jalankan di Supabase Dashboard -> SQL Editor
-- ============================================================================

drop policy if exists "Hanya admin dapat menghapus sesi konseling" on public.counseling_sessions;
drop policy if exists "Admin konselor dan klien dapat menghapus sesi tertentu" on public.counseling_sessions;

create policy "Admin konselor dan klien dapat menghapus sesi tertentu"
  on public.counseling_sessions for delete
  to authenticated
  using (
    public.is_admin()
    or (konselor_id = auth.uid() and status = 'Selesai')
    or (klien_id = auth.uid() and status in ('Selesai', 'Menunggu'))
  );
