import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getDashboardPathByRole, normalizeRole } from "@/lib/supabase/role";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");

  if (code) {
    const supabase = await createServerSupabaseClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user) {
          const { data: profile, error: profileError } = await supabase
            .from("profiles")
            .select("role")
            .eq("id", user.id)
            .maybeSingle();

          if (profileError) {
            console.error(
              "[Auth Callback] Error membaca role dari profiles:",
              profileError
            );
          }

          const role =
            normalizeRole(profile?.role) ??
            normalizeRole(user.app_metadata?.role) ??
            normalizeRole(user.user_metadata?.role) ??
            "klien";

          if (role === "admin") {
            return NextResponse.redirect(`${origin}/admin`);
          }
          if (role === "konselor") {
            return NextResponse.redirect(`${origin}/konselor`);
          }
          if (next && next.startsWith("/")) {
            return NextResponse.redirect(`${origin}${next}`);
          }
          return NextResponse.redirect(
            `${origin}${getDashboardPathByRole(role)}`
          );
        }

        return NextResponse.redirect(`${origin}/konseling`);
      }
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
