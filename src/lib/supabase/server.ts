import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseJsClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSupabaseEnv } from "./config";

export async function createServerSupabaseClient() {
  const { url, anonKey, isConfigured } = getSupabaseEnv();

  if (!isConfigured) {
    return null;
  }

  const cookieStore = await cookies();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Dipanggil dari Server Component murni; middleware akan menyegarkan sesi cookie.
        }
      },
    },
  });
}

/**
 * Client khusus Server (Admin API / Service Role) untuk membuat akun Auth Konselor baru
 * tanpa mengeluarkan sesi login Admin yang sedang aktif.
 */
export function createServiceRoleClient() {
  const { url, serviceRoleKey, isConfigured } = getSupabaseEnv();

  if (!isConfigured || !serviceRoleKey || serviceRoleKey === "your-service-role-secret-key") {
    return null;
  }

  return createSupabaseJsClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
