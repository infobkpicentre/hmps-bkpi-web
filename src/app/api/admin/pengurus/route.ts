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
  const nama = String(formData.get("nama") ?? "").trim();
  const jabatan = String(formData.get("jabatan") ?? "").trim();
  const divisi = String(formData.get("divisi") ?? "").trim();
  const rawMotto = String(formData.get("motto") ?? "").trim();
  const urutan = Number(formData.get("urutan") ?? 10) || 10;
  const fotoFile = formData.get("foto");

  if (!nama || !jabatan || !divisi) {
    return NextResponse.json(
      { error: "Nama lengkap, jabatan, dan divisi wajib diisi." },
      { status: 400 }
    );
  }

  let fotoUrl: string | null = null;

  if (fotoFile instanceof File && fotoFile.size > 0) {
    const ext = fotoFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeSlug = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40);
    const filePath = `pengurus/${Date.now()}-${safeSlug || "member"}.${ext}`;

    const buffer = await fotoFile.arrayBuffer();
    const { error: uploadError } = await auth.db.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: fotoFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        {
          error: `Gagal mengunggah foto pengurus ke bucket avatars: ${uploadError.message}`,
        },
        { status: 400 }
      );
    }

    const { data: urlData } = auth.db.storage
      .from("avatars")
      .getPublicUrl(filePath);
    fotoUrl = urlData.publicUrl;
  }

  const { data: inserted, error: insertError } = await auth.db
    .from("pengurus_hmps")
    .insert({
      nama,
      jabatan,
      divisi,
      motto: rawMotto || null,
      urutan,
      foto_url: fotoUrl,
      created_by: auth.user.id,
    })
    .select("*")
    .single();

  if (insertError) {
    return NextResponse.json(
      { error: `Gagal menyimpan pengurus: ${insertError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ pengurus: inserted }, { status: 201 });
}

export async function PATCH(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const formData = await request.formData();
  const id = String(formData.get("id") ?? "").trim();
  const nama = String(formData.get("nama") ?? "").trim();
  const jabatan = String(formData.get("jabatan") ?? "").trim();
  const divisi = String(formData.get("divisi") ?? "").trim();
  const rawMotto = String(formData.get("motto") ?? "").trim();
  const urutan = Number(formData.get("urutan") ?? 10) || 10;
  const existingFotoUrl = String(formData.get("existing_foto_url") ?? "").trim();
  const removeFoto = String(formData.get("remove_foto") ?? "false") === "true";
  const fotoFile = formData.get("foto");

  if (!id || !nama || !jabatan || !divisi) {
    return NextResponse.json(
      { error: "ID, nama lengkap, jabatan, dan divisi wajib diisi." },
      { status: 400 }
    );
  }

  let finalFotoUrl: string | null = existingFotoUrl || null;

  if (fotoFile instanceof File && fotoFile.size > 0) {
    const ext = fotoFile.name.split(".").pop()?.toLowerCase() || "jpg";
    const safeSlug = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 40);
    const filePath = `pengurus/${Date.now()}-${safeSlug || "member"}.${ext}`;

    const buffer = await fotoFile.arrayBuffer();
    const { error: uploadError } = await auth.db.storage
      .from("avatars")
      .upload(filePath, buffer, {
        contentType: fotoFile.type || "image/jpeg",
        upsert: true,
      });

    if (uploadError) {
      return NextResponse.json(
        { error: `Gagal mengunggah foto baru: ${uploadError.message}` },
        { status: 400 }
      );
    }

    const oldPath = extractAvatarPath(existingFotoUrl);
    if (oldPath) {
      await auth.db.storage.from("avatars").remove([oldPath]);
    }

    const { data: urlData } = auth.db.storage
      .from("avatars")
      .getPublicUrl(filePath);
    finalFotoUrl = urlData.publicUrl;
  } else if (removeFoto) {
    const oldPath = extractAvatarPath(existingFotoUrl);
    if (oldPath) {
      await auth.db.storage.from("avatars").remove([oldPath]);
    }
    finalFotoUrl = null;
  }

  const { data: updated, error: updateError } = await auth.db
    .from("pengurus_hmps")
    .update({
      nama,
      jabatan,
      divisi,
      motto: rawMotto || null,
      urutan,
      foto_url: finalFotoUrl,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    return NextResponse.json(
      { error: `Gagal memperbarui data pengurus: ${updateError.message}` },
      { status: 400 }
    );
  }

  return NextResponse.json({ pengurus: updated });
}

export async function DELETE(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Parameter id pengurus wajib disertakan." },
      { status: 400 }
    );
  }

  const { data: target } = await auth.db
    .from("pengurus_hmps")
    .select("foto_url")
    .eq("id", id)
    .maybeSingle();

  const oldPath = extractAvatarPath(target?.foto_url);
  if (oldPath) {
    await auth.db.storage.from("avatars").remove([oldPath]);
  }

  const { error: deleteError } = await auth.db
    .from("pengurus_hmps")
    .delete()
    .eq("id", id);

  if (deleteError) {
    return NextResponse.json({ error: deleteError.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}
