import { NextResponse } from "next/server";
import {
  createServerSupabaseClient,
  createServiceRoleClient,
} from "@/lib/supabase/server";
import { normalizeRole } from "@/lib/supabase/role";

function extractAvatarBucketPath(
  publicUrl: string | null | undefined
): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

/**
 * DELETE /api/sessions?id=<session_id>
 * Menghapus data sesi konseling beserta file bukti pembayaran di bucket `avatars`
 * untuk menghemat ruang database & storage Supabase.
 *
 * Aturan otorisasi:
 * - Admin: dapat menghapus sesi apa saja.
 * - Konselor: dapat menghapus sesi miliknya yang sudah berstatus `Selesai`.
 * - Klien: dapat menghapus riwayat miliknya yang berstatus `Selesai` atau `Menunggu`.
 */
export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json(
      { error: "Sesi login tidak ditemukan. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const sessionId = String(searchParams.get("id") ?? "").trim();
  if (!sessionId) {
    return NextResponse.json(
      { error: "ID sesi konseling wajib disertakan." },
      { status: 400 }
    );
  }

  const serviceClient = createServiceRoleClient();
  const db = serviceClient ?? supabase;

  const { data: callerProfile } = await db
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const role =
    normalizeRole(callerProfile?.role) ??
    normalizeRole(user.app_metadata?.role) ??
    normalizeRole(user.user_metadata?.role) ??
    "klien";

  const { data: targetSession, error: fetchError } = await db
    .from("counseling_sessions")
    .select("id, klien_id, konselor_id, status, bukti_bayar_url")
    .eq("id", sessionId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 400 });
  }

  if (!targetSession) {
    return NextResponse.json(
      { error: "Data sesi konseling tidak ditemukan." },
      { status: 404 }
    );
  }

  const isAdmin = role === "admin";
  const isAssignedCounselor = targetSession.konselor_id === user.id;
  const isOwnerClient = targetSession.klien_id === user.id;

  if (!isAdmin) {
    if (role === "konselor" && isAssignedCounselor) {
      if (targetSession.status !== "Selesai") {
        return NextResponse.json(
          {
            error:
              'Konselor hanya dapat menghapus sesi yang sudah berstatus "Selesai".',
          },
          { status: 403 }
        );
      }
    } else if (isOwnerClient) {
      if (
        targetSession.status !== "Selesai" &&
        targetSession.status !== "Menunggu"
      ) {
        return NextResponse.json(
          {
            error:
              'Klien hanya dapat menghapus riwayat dengan status "Selesai" atau "Menunggu".',
          },
          { status: 403 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Anda tidak memiliki izin menghapus sesi konseling ini." },
        { status: 403 }
      );
    }
  }

  // Bersihkan file bukti pembayaran di Supabase Storage jika ada
  const proofPath = extractAvatarBucketPath(targetSession.bukti_bayar_url);
  if (proofPath) {
    await db.storage.from("avatars").remove([proofPath]);
  }

  const { error: deleteError } = await db
    .from("counseling_sessions")
    .delete()
    .eq("id", sessionId);

  if (deleteError) {
    return NextResponse.json(
      { error: `Gagal menghapus sesi konseling: ${deleteError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true });
}
