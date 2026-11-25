import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import { normalizeRole } from "@/lib/supabase/role";

/**
 * GET /api/auth/me
 * Mengambil data user & role terbaru secara real-time dari tabel `profiles` berdasarkan `user.id`.
 * Tidak di-cache agar perubahan role di Supabase langsung terbaca saat itu juga.
 */
export async function GET() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { user: null, profile: null, role: null, error: "Supabase belum dikonfigurasi." },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json(
      { user: null, profile: null, role: null, error: userError?.message ?? null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }

  // 1. Coba query langsung ke tabel profiles dengan client sesi user
  const { data: userProfile, error: profileError } = await supabase
    .from("profiles")
    .select("id, nama, email, role, is_active, kategori_konselor, foto_url")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[/api/auth/me] Gagal membaca tabel profiles (RLS/Query Error):", {
      code: profileError.code,
      message: profileError.message,
      details: profileError.details,
      hint: profileError.hint,
      userId: user.id,
    });
  }

  let resolvedProfile = userProfile;
  let resolvedRole = normalizeRole(userProfile?.role);

  // 2. Jika query langsung gagal (misal karena RLS) atau tidak mengembalikan baris,
  //    lakukan pembacaan langsung ke tabel profiles menggunakan Service Role di server
  //    agar role asli dari database tetap terbaca akurat & real-time.
  if (!resolvedRole) {
    const adminClient = createServiceRoleClient();
    if (adminClient) {
      const { data: srvProfile, error: srvError } = await adminClient
        .from("profiles")
        .select("id, nama, email, role, is_active, kategori_konselor, foto_url")
        .eq("id", user.id)
        .maybeSingle();

      if (srvError) {
        console.error("[/api/auth/me] Gagal membaca profiles via Service Role:", srvError);
      }

      if (srvProfile) {
        resolvedProfile = srvProfile;
        resolvedRole = normalizeRole(srvProfile.role);
      }
    }
  }

  // 3. Fallback metadata JWT hanya jika baris profiles memang belum ada sama sekali
  if (!resolvedRole) {
    resolvedRole =
      normalizeRole(user.app_metadata?.role) ??
      normalizeRole(user.user_metadata?.role) ??
      "klien";
  }

  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
      },
      profile: resolvedProfile,
      role: resolvedRole,
      profileQueryError: profileError
        ? {
            code: profileError.code,
            message: profileError.message,
          }
        : null,
    },
    {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}
