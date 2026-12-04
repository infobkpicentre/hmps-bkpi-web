import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";

/**
 * GET /api/site-settings
 * Mengambil daftar FAQ aktif & link kontak (Maps, Instagram, WhatsApp) untuk Landing Page & Footer.
 */
export async function GET() {
  const serviceClient = createServiceRoleClient();
  const supabase = serviceClient ?? (await createServerSupabaseClient());

  if (!supabase) {
    return NextResponse.json(
      { faqs: [], kontak: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const [faqRes, orgRes] = await Promise.all([
    supabase
      .from("site_faqs")
      .select("id, pertanyaan, jawaban, urutan, is_active")
      .order("urutan", { ascending: true })
      .order("created_at", { ascending: true }),
    supabase
      .from("organization_content")
      .select("kontak")
      .eq("id", "main")
      .maybeSingle(),
  ]);

  return NextResponse.json(
    {
      faqs: faqRes.data ?? [],
      kontak: orgRes.data?.kontak ?? null,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
