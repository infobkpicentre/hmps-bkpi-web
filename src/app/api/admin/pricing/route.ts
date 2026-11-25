import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function extractAvatarPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

/**
 * POST /api/admin/pricing
 * Menyimpan pengaturan tarif konseling (Dosen & Konselor Sebaya), info rekening/e-wallet,
 * serta unggah gambar QRIS opsional ke bucket `avatars` dan tabel `counseling_settings` (id = 1).
 */
export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase belum dikonfigurasi pada .env.local." },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { error: "Sesi tidak ditemukan. Silakan login kembali." },
      { status: 401 }
    );
  }

  const { data: callerProfile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (callerProfile?.role !== "admin") {
    return NextResponse.json(
      { error: "Akses ditolak. Hanya Admin yang diizinkan." },
      { status: 403 }
    );
  }

  const formData = await request.formData();
  const isDosenPaid = String(formData.get("is_dosen_paid") ?? "false") === "true";
  const tarifDosen = Math.max(0, Number(formData.get("tarif_dosen") ?? 0) || 0);
  const isSebayaPaid = String(formData.get("is_sebaya_paid") ?? "false") === "true";
  const tarifSebaya = Math.max(0, Number(formData.get("tarif_sebaya") ?? 0) || 0);
  const paymentInfo = String(formData.get("payment_info") ?? "").trim();
  const existingQrisUrl = String(formData.get("existing_qris_url") ?? "").trim();
  const removeQris = String(formData.get("remove_qris") ?? "false") === "true";
  const qrisFile = formData.get("qris");

  let finalQrisUrl: string | null = existingQrisUrl || null;

  if (qrisFile instanceof File && qrisFile.size > 0) {
    const ext = qrisFile.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `payment/qris-hmps-bkpi-${Date.now()}.${ext}`;
    const buffer = await qrisFile.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: qrisFile.type || "image/png",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah gambar QRIS: ${uploadError.message}` },
        { status: 400 }
      );
    }

    const oldPath = extractAvatarPath(existingQrisUrl);
    if (oldPath) {
      await supabase.storage.from("avatars").remove([oldPath]);
    }

    const { data: urlData } = supabase.storage
      .from("avatars")
      .getPublicUrl(filePath);
    finalQrisUrl = urlData.publicUrl;
  } else if (removeQris) {
    const oldPath = extractAvatarPath(existingQrisUrl);
    if (oldPath) {
      await supabase.storage.from("avatars").remove([oldPath]);
    }
    finalQrisUrl = null;
  }

  const { data: saved, error: saveError } = await supabase
    .from("counseling_settings")
    .upsert(
      {
        id: 1,
        is_dosen_paid: isDosenPaid,
        tarif_dosen: tarifDosen,
        is_sebaya_paid: isSebayaPaid,
        tarif_sebaya: tarifSebaya,
        payment_info: paymentInfo,
        qris_url: finalQrisUrl,
        updated_by: user.id,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (saveError) {
    return NextResponse.json(
      { error: `Gagal menyimpan pengaturan tarif: ${saveError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ settings: saved });
}
