import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/supabase/requireAdmin";

function extractAvatarPath(publicUrl: string | null | undefined): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/avatars/";
  const idx = publicUrl.indexOf(marker);
  if (idx === -1) return null;
  return decodeURIComponent(publicUrl.slice(idx + marker.length));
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
  const existingImageUrl = String(formData.get("existing_image_url") ?? "");
  const removeImage = String(formData.get("remove_image") ?? "false") === "true";
  const imageFile = formData.get("image");

  if (!judul) {
    return NextResponse.json(
      { error: "Judul brosur wajib diisi." },
      { status: 400 }
    );
  }

  let imageUrl: string | null = existingImageUrl || null;

  if (removeImage && existingImageUrl) {
    const oldPath = extractAvatarPath(existingImageUrl);
    if (oldPath) {
      await auth.db.storage.from("avatars").remove([oldPath]);
    }
    imageUrl = null;
  }

  if (imageFile instanceof File && imageFile.size > 0) {
    const ext = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const filePath = `brochures/${Date.now()}-brosur-pmb.${ext}`;
    const arrayBuffer = await imageFile.arrayBuffer();

    const { error: uploadErr } = await auth.db.storage
      .from("avatars")
      .upload(filePath, arrayBuffer, {
        contentType: imageFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadErr) {
      return NextResponse.json(
        { error: `Gagal mengunggah gambar brosur: ${uploadErr.message}` },
        { status: 400 }
      );
    }

    const oldPath = extractAvatarPath(existingImageUrl);
    if (oldPath) {
      await auth.db.storage.from("avatars").remove([oldPath]);
    }

    const { data: urlData } = auth.db.storage
      .from("avatars")
      .getPublicUrl(filePath);
    imageUrl = urlData.publicUrl;
  }

  const { data: saved, error: saveErr } = await auth.db
    .from("campus_brochure")
    .upsert(
      {
        id: 1,
        is_active: isActive,
        judul,
        deskripsi,
        image_url: imageUrl,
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
