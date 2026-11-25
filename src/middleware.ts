import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/config";
import { getDashboardPathByRole, normalizeRole } from "@/lib/supabase/role";
import type { UserRole } from "@/lib/supabase/types";

export async function middleware(request: NextRequest) {
  const { url, anonKey, serviceRoleKey, isConfigured } = getSupabaseEnv();

  // Jika variabel environment Supabase belum dikonfigurasi di .env.local,
  // izinkan akses dalam mode simulasi UI agar aplikasi tetap dapat dipratinjau.
  if (!isConfigured) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Validasi token JWT pengguna langsung ke Supabase Auth server
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && authError.message !== "Auth session missing!") {
    console.error("[Middleware] Error auth.getUser():", authError.message);
  }

  const pathname = request.nextUrl.pathname;
  const isAdminRoute = pathname === "/admin" || pathname.startsWith("/admin/");
  const isKonselorRoute =
    pathname === "/konselor" || pathname.startsWith("/konselor/");
  const isClientDashboardRoute =
    pathname === "/dashboard-klien" ||
    pathname.startsWith("/dashboard-klien/");
  const isAuthPage = pathname === "/login" || pathname === "/register";

  // 1. Jika belum login dan mencoba masuk ke rute terproteksi -> arahkan ke /login
  if (!user && (isAdminRoute || isKonselorRoute || isClientDashboardRoute)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Jika sudah login dan mengakses rute terproteksi atau halaman /login -> cek role real-time di tabel profiles
  if (user && (isAdminRoute || isKonselorRoute || isAuthPage)) {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error(
        "[Middleware] Error membaca tabel profiles untuk user",
        user.id,
        {
          code: profileError.code,
          message: profileError.message,
          details: profileError.details,
          hint: profileError.hint,
        }
      );
    }

    let role: UserRole | null = normalizeRole(profile?.role);

    // Jika query langsung ke profiles gagal (misal karena RLS) atau kosong,
    // baca langsung secara real-time dari tabel profiles menggunakan Service Role Key di server
    if (!role && serviceRoleKey && serviceRoleKey !== "your-service-role-secret-key") {
      const adminSupabase = createSupabaseJsClient(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data: srvProfile, error: srvError } = await adminSupabase
        .from("profiles")
        .select("role, is_active")
        .eq("id", user.id)
        .maybeSingle();

      if (srvError) {
        console.error(
          "[Middleware] Error membaca profiles via Service Role:",
          srvError.message
        );
      }
      role = normalizeRole(srvProfile?.role);
    }

    // Cek metadata JWT jika baris profiles belum tersedia
    if (!role) {
      role =
        normalizeRole(user.app_metadata?.role) ??
        normalizeRole(user.user_metadata?.role);
    }

    // Hanya fallback ke 'klien' jika benar-benar tidak ada role valid di database maupun metadata
    const finalRole: UserRole = role ?? "klien";

    // Redirect otomatis dari halaman /login sesuai role pengguna
    if (isAuthPage) {
      const targetUrl = request.nextUrl.clone();
      targetUrl.search = "";
      targetUrl.pathname = getDashboardPathByRole(finalRole);
      return NextResponse.redirect(targetUrl);
    }

    // Proteksi ketat halaman /admin: hanya role 'admin'
    if (isAdminRoute && finalRole !== "admin") {
      console.warn(
        `[Middleware] Akses /admin ditolak untuk ${user.email} (role terbaca: "${finalRole}")`
      );
      const deniedUrl = request.nextUrl.clone();
      deniedUrl.pathname = finalRole === "konselor" ? "/konselor" : "/";
      deniedUrl.searchParams.set("denied", "admin");
      return NextResponse.redirect(deniedUrl);
    }

    // Proteksi ketat halaman /konselor: hanya role 'konselor' atau 'admin'
    if (isKonselorRoute && finalRole !== "konselor" && finalRole !== "admin") {
      console.warn(
        `[Middleware] Akses /konselor ditolak untuk ${user.email} (role terbaca: "${finalRole}")`
      );
      const deniedUrl = request.nextUrl.clone();
      deniedUrl.pathname = "/";
      deniedUrl.searchParams.set("denied", "konselor");
      return NextResponse.redirect(deniedUrl);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|images/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
