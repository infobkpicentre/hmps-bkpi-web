import { NextResponse } from "next/server";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "./server";
import { normalizeRole } from "./role";

export type RequireAdminResult =
  | {
      ok: false;
      response: NextResponse;
      user: null;
      supabase: null;
      db: null;
    }
  | {
      ok: true;
      response: null;
      user: User;
      supabase: SupabaseClient;
      /**
       * Client database & storage yang telah terotorisasi sebagai Admin di server.
       * Menggunakan Service Role Client (jika tersedia) agar aksi Admin tidak pernah
       * terblokir oleh inkonsistensi RLS, setelah identitas & role Admin diverifikasi ketat.
       */
      db: SupabaseClient;
    };

export async function requireAdmin(): Promise<RequireAdminResult> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase belum dikonfigurasi pada environment variables." },
        { status: 503 }
      ),
      user: null,
      supabase: null,
      db: null,
    };
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Sesi login tidak ditemukan. Silakan login kembali." },
        { status: 401 }
      ),
      user: null,
      supabase: null,
      db: null,
    };
  }

  // 1. Cek role dari tabel profiles via sesi user
  const { data: userProfile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error("[requireAdmin] Error membaca profiles via user session:", {
      code: profileError.code,
      message: profileError.message,
      userId: user.id,
    });
  }

  let role = normalizeRole(userProfile?.role);
  const serviceClient = createServiceRoleClient();

  // 2. Jika query user session gagal (misal karena RLS) atau kosong, cek langsung via Service Role
  if (!role && serviceClient) {
    const { data: srvProfile, error: srvError } = await serviceClient
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    if (srvError) {
      console.error("[requireAdmin] Error membaca profiles via Service Role:", {
        code: srvError.code,
        message: srvError.message,
        userId: user.id,
      });
    }
    role = normalizeRole(srvProfile?.role);
  }

  // 3. Fallback metadata JWT jika baris profiles belum ada
  if (!role) {
    role =
      normalizeRole(user.app_metadata?.role) ??
      normalizeRole(user.user_metadata?.role);
  }

  if (role !== "admin") {
    console.warn("[requireAdmin] Akses ditolak:", {
      userId: user.id,
      email: user.email,
      resolvedRole: role,
    });
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: `Akses ditolak. Hanya Admin yang diizinkan (role terbaca: ${role ?? "tidak ditemukan"}).`,
        },
        { status: 403 }
      ),
      user: null,
      supabase: null,
      db: null,
    };
  }

  return {
    ok: true,
    response: null,
    user,
    supabase,
    db: serviceClient ?? supabase,
  };
}
