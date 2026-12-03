import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

function extractAvatarPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
}

async function processBrochureImage(params: {
  auth: Extract<Awaited<ReturnType<typeof requireAdmin>>, { ok: true }>;
  file: FormDataEntryValue | null;
  existingUrl: string;
  removeFlag: boolean;
  suffix: string;
}): Promise<{ url: string | null; error?: string }> {
  let resultUrl: string | null = params.existingUrl || null;

  if (params.removeFlag && params.existingUrl) {
    const oldPath = extractAvatarPath(params.existingUrl);
    if (oldPath) {
      await params.auth.db.storage.from("avatars").remove([oldPath]);
    }
    resultUrl = null;
  }

  if (params.file instanceof File && params.file.size > 0) {
    const ext = params.file.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `brochures/${Date.now()}-${params.suffix}.${ext}`;
    const arrayBuffer = await params.file.arrayBuffer();

    const { error: uploadErr } = await params.auth.db.storage
      .from("avatars")
      .upload(filePath, arrayBuffer, {
        contentType: params.file.type || "image/jpeg",
        upsert: true,
      });

    if (uploadErr) {
      return {
        url: resultUrl,
        error: `Gagal mengunggah gambar brosur: ${uploadErr.message}`,
      };
    }

    const oldPath = extractAvatarPath(params.existingUrl);
    if (oldPath) {
      await params.auth.db.storage.from("avatars").remove([oldPath]);
    }

    const { data: urlData } = params.auth.db.storage
      .from("avatars")
      .getPublicUrl(filePath);
    resultUrl = urlData.publicUrl;
  }

  return { url: resultUrl };
}

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const formData = await request.formData();
  const isActive = String(formData.get("is_active") ?? "false") === "true";
  const judul = String(formData.get("judul") ?? "").trim();
  const deskripsi = String(formData.get("deskripsi") ?? "").trim();
  const buttonText =
    String(formData.get("button_text") ?? "").trim() || "Daftar Sekarang";
  const registrationUrl = String(
    formData.get("registration_url") ?? ""
  ).trim();

  if (!judul) {
    return NextResponse.json(
      { error: "Judul brosur wajib diisi." },
      { status: 400 }
    );
  }

  const frontRes = await processBrochureImage({
    auth,
    file: formData.get("image"),
    existingUrl: String(formData.get("existing_image_url") ?? ""),
    removeFlag: String(formData.get("remove_image") ?? "false") === "true",
    suffix: "brosur-depan",
  });
  if (frontRes.error) {
    return NextResponse.json({ error: frontRes.error }, { status: 400 });
  }

  const backRes = await processBrochureImage({
    auth,
    file: formData.get("image_back"),
    existingUrl: String(formData.get("existing_image_url_back") ?? ""),
    removeFlag: String(formData.get("remove_image_back") ?? "false") === "true",
    suffix: "brosur-belakang",
  });
  if (backRes.error) {
    return NextResponse.json({ error: backRes.error }, { status: 400 });
  }

  const { data: saved, error: saveErr } = await auth.db
    .from("campus_brochure")
    .upsert(
      {
        id: 1,
        is_active: isActive,
        judul,
        deskripsi,
        image_url: frontRes.url,
        image_url_back: backRes.url,
        button_text: buttonText,
        registration_url: registrationUrl,
        updated_by: auth.user.id,
      },
      { onConflict: "id" }
    )
    .select("*")
    .single();

  if (saveErr) {
    return NextResponse.json(
      { error: `Gagal menyimpan pengaturan brosur: ${saveErr.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ brochure: saved });
}
