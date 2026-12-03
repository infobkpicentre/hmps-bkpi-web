import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";

/**
 * GET /api/brochure
 * Mengambil pengaturan Brosur Pendaftaran Kampus (PMB) untuk Beranda & Admin.
 */
export async function GET() {
  const serviceClient = createServiceRoleClient();
  const supabase = serviceClient ?? (await createServerSupabaseClient());

  if (!supabase) {
    return NextResponse.json(
      { brochure: null },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabase
    .from("campus_brochure")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { brochure: null, error: error.message },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  return NextResponse.json(
    { brochure: data ?? null },
    { headers: { "Cache-Control": "no-store" } }
  );
}
